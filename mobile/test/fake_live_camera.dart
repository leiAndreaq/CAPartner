import 'dart:async';
import 'dart:io';

import 'package:flutter/foundation.dart';

import 'package:capartner/features/live/live_camera.dart';

/// Stands in for the camera and WebRTC. Tests connect the "admin" with
/// [FakeLiveLink.state].
class FakeLiveCamera implements LiveCamera {
  /// Set to make [open] fail, as with the camera refused.
  bool broken = false;

  /// Holds [open] back until it completes, when set.
  Completer<void>? hold;

  final List<FakeLiveLink> links = [];

  /// The ICE servers of the last [open].
  List<Map<String, dynamic>> iceServers = const [];

  @override
  Future<LiveLink> open(List<Map<String, dynamic>> iceServers) async {
    this.iceServers = iceServers;
    await hold?.future;
    if (broken) throw StateError('No camera.');
    final link = FakeLiveLink();
    links.add(link);
    return link;
  }
}

class FakeLiveLink implements LiveLink {
  @override
  bool get hasAudio => true;

  @override
  final ValueNotifier<LinkState> state = ValueNotifier(LinkState.connecting);

  final StreamController<Map<String, Object?>> _candidates = StreamController();

  Map<String, dynamic>? answer;
  final List<Map<String, dynamic>> added = [];
  final List<String> recordings = [];
  bool recording = false;
  bool disconnected = false;
  bool closed = false;

  /// Holds a recording's saving back until it completes, when set.
  Completer<void>? holdSaving;

  @override
  Stream<Map<String, Object?>> get candidates => _candidates.stream;

  @override
  Future<Map<String, Object?>> createOffer() async {
    // As in WebRTC, candidates start coming with the offer.
    _candidates.add({'candidate': 'phone-1'});
    return {'type': 'offer', 'sdp': 'phone-offer'};
  }

  @override
  Future<void> acceptAnswer(Map<String, dynamic> answer) async =>
      this.answer = answer;

  @override
  Future<void> addCandidate(Map<String, dynamic> candidate) async {
    if (answer == null) throw StateError('No answer yet.');
    added.add(candidate);
  }

  @override
  Future<void> startRecording(String path) async {
    recordings.add(path);
    recording = true;
  }

  @override
  Future<void> stopRecording() async {
    recording = false;
    final path = recordings.last;
    await holdSaving?.future;
    File(path).writeAsBytesSync([1, 2, 3, 4]);
  }

  @override
  Future<void> disconnect() async {
    if (disconnected) return;
    disconnected = true;
    unawaited(_candidates.close());
  }

  @override
  Future<void> close() async {
    await disconnect();
    closed = true;
  }
}
