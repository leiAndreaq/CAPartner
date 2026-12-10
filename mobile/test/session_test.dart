// Getting in without signal, keeping the pairing, and an ended login.
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:capartner/data/local_database.dart';
import 'package:capartner/features/auth/login_screen.dart';
import 'package:capartner/features/home/home_screen.dart';
import 'package:capartner/features/live/live_camera.dart';
import 'package:capartner/features/pairing/pairing_screen.dart';
import 'package:capartner/features/sos/sos_screen.dart';
import 'package:capartner/features/splash/splash_screen.dart';
import 'package:capartner/main.dart';

import 'fake_backend.dart';
import 'fake_cap_radio.dart';
import 'fake_live_camera.dart';
import 'widget_test.dart' show fakePhoneBluetooth, openLoginForm;

const _banner = 'Login ended. SOS and readings are not being sent.';

/// What the phone has kept from an earlier launch: a remembered login that
/// ends in [expiresIn], and CAP-001 paired.
Map<String, String> _kept({Duration expiresIn = const Duration(days: 3)}) => {
  'device_key': 'this-phone',
  'session_token': 'token-1',
  'session_account': jsonEncode({
    'email': 'user@gmail.com',
    'fullName': 'Juan Dela Cruz',
    'contactNo': '',
    'capCode': 'CAP-001',
    'expiresAt': DateTime.now().toUtc().add(expiresIn).toIso8601String(),
  }),
  'paired_cap:user@gmail.com': jsonEncode({
    'id': 'AA:00:00:00:00:01',
    'name': 'CAP-001',
  }),
};

FakeBackend _backend() => FakeBackend()
  ..mustChangePassword = false
  ..knownDevice = 'this-phone';

/// Pumps, letting the database and the fake server answer, until [done].
Future<void> _until(WidgetTester tester, bool Function() done) async {
  for (var i = 0; i < 100 && !done(); i++) {
    await tester.runAsync(
      () => Future<void>.delayed(const Duration(milliseconds: 20)),
    );
    await tester.pump(const Duration(milliseconds: 100));
  }
  expect(done(), isTrue);
}

Future<void> _untilShown(WidgetTester tester, Finder finder) =>
    _until(tester, () => finder.evaluate().isNotEmpty);

/// Opens the app, as after it was closed, and taps past the splash screen.
Future<void> _launch(
  WidgetTester tester,
  FakeBackend backend,
  FakeCapRadio radio, {
  LocalDatabase? database,
  FakeLiveCamera? camera,
  Directory? clips,
}) async {
  await tester.binding.setSurfaceSize(const Size(390, 844));
  addTearDown(() => tester.binding.setSurfaceSize(null));
  final db = database ?? (await tester.runAsync(testDatabase))!;
  await tester.pumpWidget(
    CAPartnerApp(
      key: UniqueKey(),
      followLocation: false,
      capRadio: radio,
      liveCamera: camera ?? FakeLiveCamera(),
      clipsDirectory: clips,
      api: backend.api(),
      database: db,
    ),
  );
  await tester.tap(find.byType(SplashScreen));
  await tester.pump();
}

Future<void> _holdSos(WidgetTester tester) async {
  await tester.tap(find.bySemanticsLabel('SOS'));
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 400));
  final gesture = await tester.startGesture(
    tester.getCenter(find.text('Press & hold')),
  );
  for (var i = 0; i < 25; i++) {
    await tester.pump(const Duration(milliseconds: 100));
  }
  await gesture.up();
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 400));
}

void main() {
  setUp(() {
    fakePhoneBluetooth();
    FlutterSecureStorage.setMockInitialValues({});
  });

  testWidgets('Without signal, a kept login opens the app with its cap', (
    tester,
  ) async {
    FlutterSecureStorage.setMockInitialValues(_kept());
    final backend = _backend()..online = false;
    final radio = FakeCapRadio();

    await _launch(tester, backend, radio);
    await _untilShown(tester, find.byType(HomeScreen));
    expect(radio.connected?.name, 'CAP-001');

    await _holdSos(tester);
    expect(find.text('SOS Not Sent Yet'), findsOneWidget);
    expect(backend.alerts, isEmpty);

    // Signal returns: the next sync takes it up.
    backend.online = true;
    await tester.pump(const Duration(minutes: 1));
    await _untilShown(tester, find.text('SOS Sent'));
    expect(backend.alerts.single['type'], 'sos');
    expect(find.text(_banner), findsNothing);
  });

  testWidgets('Without signal, an expired login still asks to log in', (
    tester,
  ) async {
    FlutterSecureStorage.setMockInitialValues(
      _kept(expiresIn: const Duration(minutes: -1)),
    );

    await _launch(tester, _backend()..online = false, FakeCapRadio());
    await _untilShown(tester, find.byType(LoginScreen));
    expect(find.byType(HomeScreen), findsNothing);
  });

  testWidgets('A kept login with no saved account is kept for later', (
    tester,
  ) async {
    // As left by the app before it saved the account.
    FlutterSecureStorage.setMockInitialValues({'session_token': 'token-1'});
    final backend = _backend()..online = false;

    await _launch(tester, backend, FakeCapRadio());
    await _untilShown(tester, find.byType(LoginScreen));

    expect(await tester.runAsync(backend.api().savedToken), 'token-1');
  });

  testWidgets('The paired cap is still paired on the next launch', (
    tester,
  ) async {
    FlutterSecureStorage.setMockInitialValues({'session_token': 'token-1'});
    final backend = _backend();

    await _launch(tester, backend, FakeCapRadio());
    await tester.pumpAndSettle();
    await tester.tap(find.text('Start Scanning'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Turn on Bluetooth'));
    await tester.pump(const Duration(seconds: 3));
    await tester.tap(find.text('CAP-001'));
    await tester.pump();
    await tester.tap(find.text('Pair Device'));
    await tester.pump(const Duration(seconds: 2));
    await tester.tap(find.text('Go To Dashboard'));
    await _untilShown(tester, find.byType(HomeScreen));

    final radio = FakeCapRadio();
    await _launch(tester, backend, radio);
    await _untilShown(tester, find.byType(HomeScreen));
    expect(find.byType(PairingScreen), findsNothing);
    expect(radio.connected?.id, 'AA:00:00:00:00:01');
  });

  testWidgets('A kept pairing is dropped once another cap is assigned', (
    tester,
  ) async {
    FlutterSecureStorage.setMockInitialValues(_kept());
    final radio = FakeCapRadio();

    await _launch(tester, _backend()..capCode = 'CAP-014', radio);
    await _untilShown(tester, find.byType(PairingScreen));
    expect(radio.connected, isNull);
  });

  testWidgets('A cap reassigned while out of signal is let go once back', (
    tester,
  ) async {
    FlutterSecureStorage.setMockInitialValues(_kept());
    final backend = _backend()
      ..capCode = 'CAP-014'
      ..online = false;
    final radio = FakeCapRadio();

    await _launch(tester, backend, radio);
    await _untilShown(tester, find.byType(HomeScreen));
    expect(radio.connected?.name, 'CAP-001');

    backend.online = true;
    await tester.pump(const Duration(minutes: 1));
    await _untilShown(
      tester,
      find.textContaining('CAP-001 is no longer assigned to you'),
    );
    expect(radio.connected, isNull);
  });

  testWidgets('An ended login is reported, and SOS says how to send it', (
    tester,
  ) async {
    FlutterSecureStorage.setMockInitialValues(_kept());
    final backend = _backend();
    final radio = FakeCapRadio();
    final database = (await tester.runAsync(testDatabase))!;

    await _launch(tester, backend, radio, database: database);
    await _untilShown(tester, find.byType(HomeScreen));

    // The admin ends the login; the next send finds out.
    backend.loginEnded = true;
    radio.send('{"heartRateBpm":90}');
    await _untilShown(tester, find.text('Your login has ended'));
    expect(await tester.runAsync(backend.api().savedToken), isNull);
    expect(backend.readings, isEmpty);

    await tester.tap(find.text('Not now'));
    await tester.pumpAndSettle();
    expect(find.text(_banner), findsOneWidget);

    await _holdSos(tester);
    expect(find.text('Waiting for you to log in'), findsOneWidget);
    expect(find.text('Waiting for signal to send'), findsNothing);

    await tester.tap(find.text('Log in to send it'));
    // The login screen animates forever, so settle is not usable there.
    await tester.pump();
    await tester.pump(const Duration(seconds: 1));
    expect(find.byType(LoginScreen), findsOneWidget);
    expect(find.byType(SosScreen), findsNothing);
    // The cap stays connected, and what it sends is stored.
    expect(radio.connected?.name, 'CAP-001');

    await openLoginForm(tester);
    await tester.enterText(find.byType(TextField).first, 'user@gmail.com');
    await tester.enterText(find.byType(TextField).last, backend.password);
    await tester.pump();
    await tester.tap(find.text('Log In'));
    await _untilShown(tester, find.byType(HomeScreen));
    await _until(
      tester,
      () => backend.alerts.isNotEmpty && backend.readings.isNotEmpty,
    );
    expect(backend.alerts.single['type'], 'sos');
    expect(backend.readings.single['heartRateBpm'], 90);
    expect(find.text(_banner), findsNothing);
  });

  testWidgets('A live view is announced everywhere and can be ended', (
    tester,
  ) async {
    FlutterSecureStorage.setMockInitialValues(_kept());
    final backend = _backend();
    final camera = FakeLiveCamera();
    final folder = Directory.systemTemp.createTempSync('capartner_live');
    const banner = 'LIVE: your admin can see and hear you. This is recorded.';

    await _launch(
      tester,
      backend,
      FakeCapRadio(),
      camera: camera,
      clips: folder,
    );
    await _untilShown(tester, find.byType(HomeScreen));
    expect(find.text(banner), findsNothing);

    backend.adminStartsLive();
    await tester.pump(const Duration(seconds: 2));
    await _untilShown(tester, find.text(banner));

    await tester.tap(find.text('Camera'));
    await _untilShown(
      tester,
      find.text('Your camera is being shown live to your admin.'),
    );
    camera.links.single.state.value = LinkState.connected;
    await _until(tester, () => camera.links.single.recording);

    // Still announced on another screen.
    await tester.tap(find.text('Dashboard'));
    await tester.pump();
    await tester.tap(find.bySemanticsLabel('SOS'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));
    expect(find.byType(SosScreen), findsOneWidget);
    expect(find.text(banner), findsOneWidget);

    await tester.tap(find.text('End'));
    await _until(
      tester,
      () => find.text(banner).evaluate().isEmpty && backend.clips.isNotEmpty,
    );
    expect(camera.links.single.closed, isTrue);
    expect(backend.liveStatuses.last, 'stopped');
    // The screen under the banner stayed where it was.
    expect(find.byType(SosScreen), findsOneWidget);
  });

  testWidgets('Logging out ends a live view', (tester) async {
    FlutterSecureStorage.setMockInitialValues(_kept());
    final backend = _backend();
    final camera = FakeLiveCamera();

    await _launch(tester, backend, FakeCapRadio(), camera: camera);
    await _untilShown(tester, find.byType(HomeScreen));
    backend.adminStartsLive();
    await tester.pump(const Duration(seconds: 2));
    await _until(tester, () => backend.liveStatuses.contains('live'));

    await tester.tap(find.text('Account'));
    await tester.pump();
    await tester.ensureVisible(find.text('Log out'));
    await tester.tap(find.text('Log out'));
    await tester.pump(const Duration(milliseconds: 500));
    await tester.tap(find.text('Log out').last);
    await _untilShown(tester, find.byType(LoginScreen));
    await _until(tester, () => camera.links.single.closed);
    expect(backend.liveStatuses.last, 'stopped');
  });

  testWidgets('The ended-login prompt leads to the login screen', (
    tester,
  ) async {
    FlutterSecureStorage.setMockInitialValues(_kept());
    final backend = _backend();
    final radio = FakeCapRadio();

    await _launch(tester, backend, radio);
    await _untilShown(tester, find.byType(HomeScreen));
    backend.loginEnded = true;
    await tester.pump(const Duration(minutes: 1));
    await _untilShown(tester, find.text('Your login has ended'));

    await tester.tap(find.widgetWithText(FilledButton, 'Log in'));
    await tester.pump();
    await tester.pump(const Duration(seconds: 1));
    expect(find.byType(LoginScreen), findsOneWidget);
    expect(find.byType(HomeScreen), findsNothing);
  });
}
