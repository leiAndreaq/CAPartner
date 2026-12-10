import 'dart:async';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';

import 'package:capartner/features/auth/auth_api.dart';
import 'package:capartner/features/camera/recorded_clip.dart';
import 'package:capartner/features/live/live_camera.dart';

/// How the live view stands on this phone.
enum LiveStatus {
  off,

  /// The admin asked, and the camera is being opened.
  starting,

  /// The camera is on for the admin.
  live,

  /// Nothing is sent any more; the recording is being saved before the camera
  /// is let go.
  ending,
}

/// The waits and limits of a [LiveView].
class LiveTimings {
  const LiveTimings({
    this.idlePoll = const Duration(seconds: 2),
    this.livePoll = const Duration(seconds: 1),
    this.connect = const Duration(seconds: 30),
    this.serverSilence = const Duration(seconds: 20),
    this.part = const Duration(minutes: 1),
    this.longest = const Duration(minutes: 10),
  });

  /// Between asking the server, while nothing is on.
  final Duration idlePoll;

  /// Between asking the server, during a live view.
  final Duration livePoll;

  /// A live view the admin's browser has not connected to by now ends.
  final Duration connect;

  /// A live view ends after this long without an answer from the server,
  /// which by then counts the phone as gone.
  final Duration serverSilence;

  /// Length of each recorded clip.
  final Duration part;

  /// A live view ends by itself after this long.
  final Duration longest;
}

/// The admin's live view of this phone's camera, for one login.
///
/// While [start]ed it asks the server whether the admin wants to watch. If so
/// it opens the camera, passes the messages that connect it to the admin's
/// browser, and records what is sent as clips of [LiveTimings.part], handed to
/// [saveClip]. The user can [end] it at any time; it also ends when the app
/// leaves the screen ([pause]).
class LiveView {
  LiveView({
    required this._api,
    required this._token,
    required this._camera,
    required this.saveClip,
    this.onError,
    this._recordingsDirectory,
    this.timings = const LiveTimings(),
  });

  final AuthApi _api;
  final String _token;
  final LiveCamera _camera;
  final Directory? _recordingsDirectory;
  final LiveTimings timings;

  /// Stores a finished recording and returns it as stored.
  final Future<RecordedClip> Function(RecordedClip clip) saveClip;

  /// Told when the server turns a request down or cannot be reached.
  final void Function(ApiException error)? onError;

  final ValueNotifier<LiveStatus> status = ValueNotifier(LiveStatus.off);

  /// The latest recording stored.
  final ValueNotifier<RecordedClip?> recorded = ValueNotifier(null);

  /// Whether sound goes with the live view now on.
  bool get hasAudio => _attempt?.link?.hasAudio ?? false;

  /// Frees the camera for the live view; set by whoever else is using it.
  Future<void> Function()? releaseCamera;

  _Attempt? _attempt;

  /// Done once the live view that last ended has let go of the camera.
  Future<void> _closing = Future.value();

  Timer? _poll;
  Timer? _silence;
  bool _polling = false;
  bool _paused = false;
  bool _stopped = false;

  /// The newest live view ended from this phone.
  int? _ended;

  /// Whether the server still has to be told a live view is over.
  bool _untold = false;

  int _parts = 0;

  /// Starts asking the server.
  void start() => _ask();

  /// Ends any live view and stops asking, as on logout.
  Future<void> stop() {
    _stopped = true;
    _poll?.cancel();
    return end();
  }

  /// Ends any live view while the app is off the screen, where the camera
  /// may not be used.
  Future<void> pause() {
    _paused = true;
    _poll?.cancel();
    return end();
  }

  void resume() {
    if (!_paused) return;
    _paused = false;
    _ask();
  }

  /// Ends the live view now on, if any, and tells the server.
  Future<void> end() => _end(tellServer: true);

  Future<void> _ask() async {
    if (_stopped || _paused || _polling) return;
    _poll?.cancel();
    _polling = true;
    try {
      final answer = await _api.pollLive(_token);
      if (!_stopped && !_paused) await _follow(answer);
    } on ApiException catch (e) {
      onError?.call(e);
    } finally {
      _polling = false;
      if (!_stopped && !_paused) {
        _poll?.cancel();
        _poll = Timer(
          _attempt == null ? timings.idlePoll : timings.livePoll,
          _ask,
        );
      }
    }
  }

  /// Does what the server's answer asks.
  Future<void> _follow(LivePoll answer) async {
    // Lower numbers than before mean the server started afresh.
    if (_ended != null && answer.sessionId < _ended!) _ended = null;
    if (_untold) {
      // Only about the same request: saying it now would cancel a newer one.
      if (answer.sessionId == _ended) {
        await _tellStopped();
      } else {
        _untold = false;
      }
    }

    final attempt = _attempt;
    if (attempt == null) {
      if (answer.command == 'stop' ||
          (answer.command == 'start' && answer.sessionId == _ended)) {
        // The server has not heard that it is over.
        await _tellStopped();
      } else if (answer.command == 'start') {
        unawaited(_begin(answer));
      }
      return;
    }

    _expectServer();
    if (answer.command == 'stop') return end();
    if (answer.sessionId < attempt.id) return _end(tellServer: false);
    if (answer.sessionId > attempt.id) {
      // The admin stopped and asked again before this phone heard.
      await _end(tellServer: false);
      unawaited(_begin(answer));
      return;
    }
    for (final signal in answer.messages) {
      if (signal.sessionId == attempt.id) await _receive(attempt, signal);
    }
  }

  void _expectServer() {
    _silence?.cancel();
    _silence = Timer(timings.serverSilence, end);
  }

  /// Opens the camera and offers it to the admin.
  Future<void> _begin(LivePoll request) async {
    final attempt = _attempt = _Attempt(request.sessionId);
    bool over() => !identical(attempt, _attempt);
    status.value = LiveStatus.starting;
    _expectServer();
    try {
      await _closing;
      await releaseCamera?.call();
      if (over()) return;
      final opening = attempt.opening = _camera.open(request.iceServers);
      final link = await opening;
      // Ended meanwhile: [_end] closes it.
      if (over()) return;
      attempt.link = link;

      final offer = await link.createOffer();
      if (over()) return;
      await _api.sendLiveSignal(_token, 'offer', offer);
      if (over()) return;
      // The offer has to arrive first, so these are sent one after another
      // from here on.
      attempt.candidates = link.candidates.listen(
        (candidate) => attempt.outbox = attempt.outbox.then((_) async {
          if (over()) return;
          try {
            await _api.sendLiveSignal(_token, 'ice', candidate);
          } on ApiException catch (e) {
            onError?.call(e);
          }
        }),
      );
      await _api.sendLiveStatus(_token, 'live');
      if (over()) return;
      status.value = LiveStatus.live;
      attempt.longest = Timer(timings.longest, end);
      link.state.addListener(() => _onLinkState(attempt));
      _onLinkState(attempt);
    } catch (error) {
      debugPrint('Live view could not start: $error');
      if (error is ApiException) onError?.call(error);
      if (!over()) await end();
    }
  }

  Future<void> _receive(_Attempt attempt, LiveSignal signal) async {
    final link = attempt.link;
    if (link == null) return;
    try {
      if (signal.type == 'answer') {
        await link.acceptAnswer(signal.data);
        attempt.answered = true;
        for (final candidate in attempt.early) {
          await link.addCandidate(candidate);
        }
        attempt.early.clear();
      } else if (signal.type == 'ice') {
        if (attempt.answered) {
          await link.addCandidate(signal.data);
        } else {
          attempt.early.add(signal.data);
        }
      }
    } catch (error) {
      // One bad candidate does no harm; without the answer nothing connects,
      // and the wait for a connection ends the live view.
      debugPrint('Live message refused: $error');
    }
  }

  /// Records while the admin is connected, and gives up on one who is not.
  void _onLinkState(_Attempt attempt) {
    if (!identical(attempt, _attempt)) return;
    switch (attempt.link!.state.value) {
      case LinkState.connected:
        attempt.connect?.cancel();
        attempt.connect = null;
        if (!attempt.recording) {
          attempt.recording = true;
          attempt.recorder = attempt.recorder.then((_) => _startPart(attempt));
        }
      case LinkState.connecting:
        attempt.connect ??= Timer(timings.connect, end);
      case LinkState.failed:
        end();
    }
  }

  Future<void> _startPart(_Attempt attempt) async {
    if (!identical(attempt, _attempt)) return;
    try {
      final folder = _recordingsDirectory ?? await getTemporaryDirectory();
      final started = DateTime.now();
      final path = p.join(
        folder.path,
        'live_${started.microsecondsSinceEpoch}_${_parts++}.mp4',
      );
      await attempt.link!.startRecording(path);
      attempt.part = (path: path, started: started);
      if (identical(attempt, _attempt)) {
        attempt.partEnd = Timer(timings.part, () {
          attempt.recorder = attempt.recorder.then((_) async {
            await _finishPart(attempt);
            await _startPart(attempt);
          });
        });
      }
    } catch (error) {
      debugPrint('Live recording could not start: $error');
    }
  }

  /// Finishes the clip being recorded, if any, and stores it.
  Future<void> _finishPart(_Attempt attempt) async {
    final part = attempt.part;
    attempt.part = null;
    attempt.partEnd?.cancel();
    if (part == null) return;
    // Measured now: saving the file can take a while.
    final length = DateTime.now().difference(part.started);
    try {
      await attempt.link!.stopRecording();
      final file = File(part.path);
      // Nothing is written when no picture arrived.
      if (!file.existsSync() || file.lengthSync() == 0) return;
      recorded.value = await saveClip(
        RecordedClip(
          path: part.path,
          recordedAt: part.started,
          length: length < timings.part ? length : timings.part,
        ),
      );
    } catch (error) {
      debugPrint('Live recording was not saved: $error');
    }
  }

  Future<void> _end({required bool tellServer}) {
    final attempt = _attempt;
    if (attempt == null) return _closing;
    _attempt = null;
    if (tellServer) _ended = attempt.id;
    _silence?.cancel();
    attempt.connect?.cancel();
    attempt.longest?.cancel();
    attempt.partEnd?.cancel();

    status.value = LiveStatus.ending;
    final told = tellServer ? _tellStopped() : Future<void>.value();
    final previous = _closing;
    return _closing = () async {
      try {
        // A camera still being opened is closed once it is open.
        final link =
            attempt.link ??
            await attempt.opening?.then<LiveLink?>(
              (link) => link,
              onError: (Object _) => null,
            );
        // First, so the admin sees nothing while the recording is saved.
        await link?.disconnect();
        await attempt.recorder;
        await _finishPart(attempt);
        await attempt.candidates?.cancel();
        await link?.close();
      } catch (error) {
        debugPrint('Live view did not close cleanly: $error');
      }
      await previous;
      // A newer live view may already be starting.
      if (_attempt == null) status.value = LiveStatus.off;
      await told;
    }();
  }

  Future<void> _tellStopped() async {
    try {
      await _api.sendLiveStatus(_token, 'stopped');
      _untold = false;
    } on ApiException catch (e) {
      _untold = true;
      onError?.call(e);
    }
  }
}

/// One live view, from the admin asking to it being over.
class _Attempt {
  _Attempt(this.id);

  final int id;
  Future<LiveLink>? opening;
  LiveLink? link;

  StreamSubscription<Map<String, Object?>>? candidates;

  /// Sends of this phone's candidates, one after another.
  Future<void> outbox = Future.value();

  /// The admin's candidates that arrived before their answer.
  final List<Map<String, dynamic>> early = [];
  bool answered = false;

  Timer? connect;
  Timer? longest;
  Timer? partEnd;

  /// Whether recording has begun.
  bool recording = false;

  /// Starting and finishing clips, one after another.
  Future<void> recorder = Future.value();

  /// The clip being recorded.
  ({String path, DateTime started})? part;
}
