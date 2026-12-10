import 'package:flutter/foundation.dart';

/// The phone's camera and microphone, sent straight to the admin's browser.
///
/// [WebRtcCamera] is the real one.
abstract class LiveCamera {
  /// Opens the camera, with the microphone when allowed, and readies a
  /// connection helped by [iceServers]. Throws when the camera cannot be used.
  Future<LiveLink> open(List<Map<String, dynamic>> iceServers);
}

/// How the connection to the admin's browser stands.
enum LinkState { connecting, connected, failed }

/// One open camera and its connection to the admin's browser.
abstract class LiveLink {
  /// Whether sound goes with the picture.
  bool get hasAudio;

  /// This phone's offer, `{type, sdp}`, to send to the admin.
  Future<Map<String, Object?>> createOffer();

  /// Takes the admin's answer, `{type, sdp}`, to the offer.
  Future<void> acceptAnswer(Map<String, dynamic> answer);

  /// Takes a way to reach the admin's browser; only after [acceptAnswer].
  Future<void> addCandidate(Map<String, dynamic> candidate);

  /// Ways to reach this phone, to send to the admin; kept until listened to.
  Stream<Map<String, Object?>> get candidates;

  ValueListenable<LinkState> get state;

  /// Records what the camera sees to the MP4 file at [path].
  Future<void> startRecording(String path);

  /// Finishes the recording's file; this can take a while.
  Future<void> stopRecording();

  /// Stops sending to the admin at once. The camera stays open, so that a
  /// recording can still be finished.
  Future<void> disconnect();

  /// Ends the connection and lets go of the camera and microphone.
  Future<void> close();
}
