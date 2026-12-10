import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter_blue_plus/flutter_blue_plus.dart';

import 'package:capartner/features/pairing/cap_radio.dart';
import 'package:capartner/features/pairing/pairing_widgets.dart';

/// [CapRadio] over Bluetooth Low Energy.
///
/// The cap advertises [service] under a name starting with [namePrefix] and
/// sends each packet as a notification on [readings]. See
/// docs/cap-data-format.md.
class BleCapRadio implements CapRadio {
  static final Guid service = Guid('8f3a1c20-5b7e-4d2a-9c61-0e4b7f2a1d00');
  static final Guid readings = Guid('8f3a1c21-5b7e-4d2a-9c61-0e4b7f2a1d00');

  /// Dropped from the advertised name, so "CAPartner-CAP-001" shows as
  /// "CAP-001".
  static const String namePrefix = 'CAPartner-';

  static const Duration scanTime = Duration(seconds: 15);
  static const Duration connectTimeout = Duration(seconds: 15);

  /// Wait between attempts to get a dropped cap back.
  static const Duration retryDelay = Duration(seconds: 3);

  final StreamController<String> _packets = StreamController.broadcast();

  /// The cap to keep connected, if any.
  BluetoothDevice? _device;
  StreamSubscription<BluetoothConnectionState>? _state;
  StreamSubscription<List<int>>? _values;

  /// Goes up each time [_device] is let go, so that work still under way for
  /// an earlier link stops.
  int _link = 0;

  /// The link being reconnected, if any.
  int? _reconnecting;

  @override
  Stream<String> get packets => _packets.stream;

  @override
  Stream<PairingDevice> scan() {
    final seen = <String>{};
    StreamSubscription<List<ScanResult>>? results;
    late final StreamController<PairingDevice> found;

    void add(String id, String name, int rssi) {
      if (seen.add(id)) {
        found.add(
          PairingDevice(
            id: id,
            name: _shortName(name, id),
            description: 'CAPartner Smart Cap',
            signalBars: _signalBars(rssi),
          ),
        );
      }
    }

    Future<void> start() async {
      // A connected cap stops advertising, so it is listed from here.
      final current = _device;
      if (current != null && current.isConnected) {
        add(current.remoteId.str, current.platformName, -50);
      }
      results = FlutterBluePlus.onScanResults.listen((list) {
        for (final result in list) {
          final advertised = result.advertisementData.advName;
          add(
            result.device.remoteId.str,
            advertised.isNotEmpty ? advertised : result.device.platformName,
            result.rssi,
          );
        }
      });
      try {
        await FlutterBluePlus.startScan(
          withServices: [service],
          timeout: scanTime,
        );
      } catch (e) {
        debugPrint('Cap scan failed: $e');
        found.addError(
          CapRadioException(
            '$e'.contains('Permission')
                ? "Couldn't scan for caps. Allow Nearby devices for "
                      'CAPartner and try again.'
                : "Couldn't scan for caps. Make sure Bluetooth is on and "
                      'try again.',
          ),
        );
        await found.close();
        return;
      }
      await FlutterBluePlus.isScanning.firstWhere((scanning) => !scanning);
      await found.close();
    }

    found = StreamController(
      onListen: start,
      onCancel: () async {
        await results?.cancel();
        await FlutterBluePlus.stopScan();
      },
    );
    return found.stream;
  }

  @override
  Future<void> connect(PairingDevice device) async {
    final next = BluetoothDevice.fromId(device.id);
    if (_device == next && next.isConnected) return;
    await disconnect();
    _device = next;
    final link = _link;
    try {
      await _open(next, link);
    } catch (_) {
      if (link == _link) await disconnect();
      throw CapRadioException(
        "Couldn't connect to ${device.name}. Keep it close and try again.",
      );
    }
    if (link == _link) _watch(next);
  }

  @override
  void keepConnected(PairingDevice device) {
    final next = BluetoothDevice.fromId(device.id);
    if (_device == next) return;
    // Lets go of the old link at once; its clean-up finishes on its own.
    unawaited(disconnect());
    _device = next;
    _watch(next);
    unawaited(_reconnect(next, now: true));
  }

  @override
  Future<void> disconnect() async {
    final device = _device;
    final state = _state;
    final values = _values;
    _device = null;
    _state = null;
    _values = null;
    _link++;
    await state?.cancel();
    await values?.cancel();
    await device?.disconnect();
  }

  /// Reconnects to [device] whenever it drops.
  void _watch(BluetoothDevice device) {
    _state = device.connectionState.listen((state) {
      if (state == BluetoothConnectionState.disconnected) _reconnect(device);
    });
  }

  /// Connects to [device] and subscribes to its readings, giving up if [link]
  /// is let go meanwhile.
  Future<void> _open(BluetoothDevice device, int link) async {
    // Whether this attempt must leave the connection to a newer one.
    bool replaced() => link != _link && _device == device;

    // A larger MTU is asked for on connecting, so a packet fits in one
    // notification.
    await device.connect(license: License.nonprofit, timeout: connectTimeout);
    try {
      final services = await device.discoverServices();
      final characteristic = services
          .where((s) => s.uuid == service)
          .expand((s) => s.characteristics)
          .firstWhere(
            (c) => c.uuid == readings,
            orElse: () => throw const CapRadioException('Not a Smart Cap.'),
          );
      if (link != _link) {
        if (!replaced()) await device.disconnect();
        return;
      }
      final before = _values;
      _values = characteristic.onValueReceived.listen(
        (value) => _packets.add(utf8.decode(value, allowMalformed: true)),
      );
      await before?.cancel();
      await characteristic.setNotifyValue(true);
    } catch (_) {
      // Connected but not listening is no use: drop it, to start over.
      if (!replaced()) await device.disconnect();
      rethrow;
    }
  }

  /// Tries to get [device] back until it is connected again, or another cap
  /// (or none) is wanted. The first try waits [retryDelay] unless [now].
  Future<void> _reconnect(BluetoothDevice device, {bool now = false}) async {
    final link = _link;
    if (_reconnecting == link) return;
    _reconnecting = link;
    var wait = !now;
    try {
      while (link == _link && !device.isConnected) {
        if (wait) await Future<void>.delayed(retryDelay);
        wait = true;
        if (link != _link) return;
        try {
          await _open(device, link);
        } catch (_) {
          // Out of range or switched off: try again.
        }
      }
    } finally {
      if (_reconnecting == link) _reconnecting = null;
    }
  }

  static String _shortName(String name, String id) {
    if (name.isEmpty) return id;
    return name.startsWith(namePrefix)
        ? name.substring(namePrefix.length)
        : name;
  }

  /// Signal strength from 1 to 4 bars.
  static int _signalBars(int rssi) {
    if (rssi >= -60) return 4;
    if (rssi >= -70) return 3;
    if (rssi >= -80) return 2;
    return 1;
  }
}
