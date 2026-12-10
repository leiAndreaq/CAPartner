import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter_webrtc/flutter_webrtc.dart';

import 'package:capartner/features/live/live_camera.dart';

/// [LiveCamera] over WebRTC, using the back camera.
class WebRtcCamera implements LiveCamera {
  const WebRtcCamera();

  /// A modest picture, so it gets through on mobile data.
  static const Map<String, Object> _video = {
    'facingMode': 'environment',
    'width': {'ideal': 640},
    'height': {'ideal': 480},
    'frameRate': {'ideal': 24},
  };

  @override
  Future<LiveLink> open(List<Map<String, dynamic>> iceServers) async {
    MediaStream stream;
    var audio = true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        'audio': true,
        'video': _video,
      });
    } catch (_) {
      // Without the microphone the camera still works.
      audio = false;
      stream = await navigator.mediaDevices.getUserMedia({
        'audio': false,
        'video': _video,
      });
    }
    RTCPeerConnection? peer;
    try {
      peer = await createPeerConnection({
        'iceServers': iceServers,
        'sdpSemantics': 'unified-plan',
      });
      final link = _WebRtcLink(peer, stream, hasAudio: audio);
      for (final track in stream.getTracks()) {
        await peer.addTrack(track, stream);
      }
      return link;
    } catch (_) {
      await peer?.dispose();
      await _release(stream);
      rethrow;
    }
  }

  static Future<void> _release(MediaStream stream) async {
    for (final track in stream.getTracks()) {
      await track.stop();
    }
    await stream.dispose();
  }
}

class _WebRtcLink implements LiveLink {
  _WebRtcLink(this._peer, this._stream, {required this.hasAudio}) {
    _peer.onIceCandidate = (candidate) {
      if (candidate.candidate != null && !_candidates.isClosed) {
        _candidates.add({
          'candidate': candidate.candidate,
          'sdpMid': candidate.sdpMid,
          'sdpMLineIndex': candidate.sdpMLineIndex,
        });
      }
    };
    _peer.onConnectionState = (state) {
      _state.value = switch (state) {
        RTCPeerConnectionState.RTCPeerConnectionStateConnected =>
          LinkState.connected,
        RTCPeerConnectionState.RTCPeerConnectionStateFailed ||
        RTCPeerConnectionState.RTCPeerConnectionStateClosed => LinkState.failed,
        _ => LinkState.connecting,
      };
    };
  }

  final RTCPeerConnection _peer;
  final MediaStream _stream;

  @override
  final bool hasAudio;

  final StreamController<Map<String, Object?>> _candidates = StreamController();
  final ValueNotifier<LinkState> _state = ValueNotifier(LinkState.connecting);
  MediaRecorder? _recorder;
  Future<void>? _disconnected;

  @override
  Stream<Map<String, Object?>> get candidates => _candidates.stream;

  @override
  ValueListenable<LinkState> get state => _state;

  @override
  Future<Map<String, Object?>> createOffer() async {
    final offer = await _peer.createOffer();
    await _peer.setLocalDescription(offer);
    return {'type': offer.type, 'sdp': offer.sdp};
  }

  @override
  Future<void> acceptAnswer(Map<String, dynamic> answer) =>
      _peer.setRemoteDescription(
        RTCSessionDescription(
          answer['sdp'] as String?,
          answer['type'] as String?,
        ),
      );

  @override
  Future<void> addCandidate(Map<String, dynamic> candidate) =>
      _peer.addCandidate(
        RTCIceCandidate(
          candidate['candidate'] as String?,
          candidate['sdpMid'] as String?,
          (candidate['sdpMLineIndex'] as num?)?.toInt(),
        ),
      );

  @override
  Future<void> startRecording(String path) async {
    final recorder = MediaRecorder();
    await recorder.start(
      path,
      videoTrack: _stream.getVideoTracks().first,
      // The file is only written once both picture and sound arrive, so
      // sound is asked for only when the microphone is on.
      audioChannel: hasAudio ? RecorderAudioChannel.INPUT : null,
    );
    _recorder = recorder;
  }

  @override
  Future<void> stopRecording() async {
    final recorder = _recorder;
    _recorder = null;
    await recorder?.stop();
  }

  @override
  Future<void> disconnect() => _disconnected ??= _closePeer();

  Future<void> _closePeer() async {
    _peer.onIceCandidate = null;
    _peer.onConnectionState = null;
    // Not awaited: with nothing listening, it would never finish.
    unawaited(_candidates.close());
    await _peer.close();
  }

  @override
  Future<void> close() async {
    await disconnect();
    await _peer.dispose();
    await WebRtcCamera._release(_stream);
  }
}
