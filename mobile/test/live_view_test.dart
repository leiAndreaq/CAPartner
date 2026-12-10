// The phone's side of the admin's live view.
import 'dart:async';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

import 'package:capartner/features/camera/recorded_clip.dart';
import 'package:capartner/features/live/live_camera.dart';
import 'package:capartner/features/live/live_view.dart';

import 'fake_backend.dart';
import 'fake_live_camera.dart';

const _fast = LiveTimings(
  idlePoll: Duration(milliseconds: 10),
  livePoll: Duration(milliseconds: 10),
  connect: Duration(seconds: 5),
  serverSilence: Duration(seconds: 5),
  part: Duration(seconds: 5),
  longest: Duration(seconds: 20),
);

Future<void> _until(bool Function() done) async {
  for (var i = 0; i < 300 && !done(); i++) {
    await Future<void>.delayed(const Duration(milliseconds: 10));
  }
  expect(done(), isTrue);
}

Future<void> _wait([int milliseconds = 100]) =>
    Future<void>.delayed(Duration(milliseconds: milliseconds));

void main() {
  late FakeBackend backend;
  late FakeLiveCamera camera;
  late Directory folder;
  late List<RecordedClip> saved;
  late LiveView live;

  LiveView view([LiveTimings timings = _fast]) => LiveView(
    api: backend.api(),
    token: 'token-1',
    camera: camera,
    saveClip: (clip) async {
      saved.add(clip);
      return clip;
    },
    recordingsDirectory: folder,
    timings: timings,
  );

  setUp(() {
    backend = FakeBackend();
    camera = FakeLiveCamera();
    folder = Directory.systemTemp.createTempSync('capartner_live');
    saved = [];
    live = view()..start();
  });

  tearDown(() => live.stop());

  /// The admin starts a live view and the phone gets as far as live.
  Future<FakeLiveLink> goLive() async {
    backend.adminStartsLive();
    await _until(() => live.status.value == LiveStatus.live);
    return camera.links.last;
  }

  test('Nothing opens the camera until the admin asks', () async {
    await _wait();
    expect(camera.links, isEmpty);
    expect(live.status.value, LiveStatus.off);
  });

  test('The offer goes first, then the answer and candidates', () async {
    final link = await goLive();
    await _until(() => backend.liveSignals.length == 2);

    expect(camera.iceServers.single['urls'], 'stun:stun.test:3478');
    expect(backend.liveSignals[0]['type'], 'offer');
    expect(backend.liveSignals[0]['data']['sdp'], 'phone-offer');
    expect(backend.liveSignals[1]['type'], 'ice');
    expect(backend.liveStatuses, ['live']);

    // The admin's candidate can overtake the answer.
    backend.adminSends('ice', {'candidate': 'admin-1'});
    backend.adminSends('answer', {'type': 'answer', 'sdp': 'admin-answer'});
    backend.adminSends('ice', {'candidate': 'admin-2'});
    await _until(() => link.added.length == 2);
    expect(link.answer!['sdp'], 'admin-answer');
    expect(link.added.map((c) => c['candidate']), ['admin-1', 'admin-2']);
  });

  test('It records while connected and saves when the admin stops', () async {
    final link = await goLive();
    expect(link.recordings, isEmpty);

    link.state.value = LinkState.connected;
    await _until(() => link.recording);

    backend.adminStopsLive();
    await _until(() => live.status.value == LiveStatus.off);
    await _until(() => backend.liveStatuses.last == 'stopped');
    expect(link.closed, isTrue);
    expect(saved.single.path, link.recordings.single);
    expect(live.recorded.value, saved.single);
  });

  test('A long live view is recorded in parts', () async {
    await live.stop();
    live = view(
      const LiveTimings(
        idlePoll: Duration(milliseconds: 10),
        livePoll: Duration(milliseconds: 10),
        part: Duration(milliseconds: 60),
      ),
    )..start();
    final link = await goLive();
    link.state.value = LinkState.connected;
    await _until(() => saved.length >= 2);
    await live.end();

    expect(saved, hasLength(link.recordings.length));
    expect(saved.map((c) => c.path).toSet(), hasLength(saved.length));
  });

  test('Ending cuts the admin off before the recording is saved', () async {
    final link = await goLive();
    link.state.value = LinkState.connected;
    await _until(() => link.recording);
    final saving = link.holdSaving = Completer<void>();

    final ended = live.end();
    await _until(() => link.disconnected && backend.liveStatuses.length == 2);
    expect(backend.liveStatuses.last, 'stopped');
    expect(live.status.value, LiveStatus.ending);
    expect(link.closed, isFalse);
    expect(saved, isEmpty);

    saving.complete();
    await ended;
    expect(link.closed, isTrue);
    expect(saved, hasLength(1));
    expect(live.status.value, LiveStatus.off);
  });

  test(
    'A request made while the last one saves waits for the camera',
    () async {
      final first = await goLive();
      first.state.value = LinkState.connected;
      await _until(() => first.recording);
      final saving = first.holdSaving = Completer<void>();
      final ended = live.end();
      await _until(() => backend.liveStatuses.length == 2);

      backend.adminStartsLive();
      await _until(() => live.status.value == LiveStatus.starting);
      await _wait();
      expect(camera.links, hasLength(1));

      saving.complete();
      await ended;
      await _until(() => live.status.value == LiveStatus.live);
      expect(first.closed, isTrue);
      expect(camera.links, hasLength(2));
    },
  );

  test('Ending on the phone tells the server and stays ended', () async {
    final link = await goLive();
    await live.end();
    await _wait();

    expect(link.closed, isTrue);
    expect(backend.liveStatuses, ['live', 'stopped']);
    expect(backend.wantLive, isFalse);
    expect(camera.links, hasLength(1));

    // The admin can ask again.
    await goLive();
    expect(camera.links, hasLength(2));
  });

  test('An end the server missed is repeated, not undone', () async {
    backend.adminStartsLive();
    await _until(() => live.status.value == LiveStatus.live);
    backend.online = false;
    await live.end();
    expect(backend.isLive, isTrue);

    backend.online = true;
    await _until(() => !backend.isLive);
    await _wait();
    expect(camera.links, hasLength(1));
    expect(live.status.value, LiveStatus.off);
  });

  test('Stop then start before the phone hears opens a new one', () async {
    final first = await goLive();
    backend
      ..adminStopsLive()
      ..adminStartsLive();

    await _until(() => camera.links.length == 2);
    await _until(() => live.status.value == LiveStatus.live);
    expect(first.closed, isTrue);
    expect(camera.links.last.closed, isFalse);
    expect(backend.wantLive, isTrue);
  });

  test('The camera is freed before it is opened', () async {
    final freed = Completer<void>();
    live.releaseCamera = () => freed.future;
    backend.adminStartsLive();
    await _until(() => live.status.value == LiveStatus.starting);
    await _wait();
    expect(camera.links, isEmpty);

    freed.complete();
    await _until(() => live.status.value == LiveStatus.live);
  });

  test('Ending while the camera opens closes it once open', () async {
    camera.hold = Completer<void>();
    backend.adminStartsLive();
    await _until(() => live.status.value == LiveStatus.starting);

    final ended = live.end();
    camera.hold!.complete();
    await ended;
    await _wait();

    expect(camera.links.single.closed, isTrue);
    expect(live.status.value, LiveStatus.off);
    expect(backend.isLive, isFalse);
    expect(backend.liveStatuses, isNot(contains('live')));
  });

  test('A camera that cannot open ends the request', () async {
    camera.broken = true;
    backend.adminStartsLive();
    await _until(() => backend.liveStatuses.contains('stopped'));
    await _wait();

    expect(live.status.value, LiveStatus.off);
    expect(backend.liveStatuses, ['stopped']);
  });

  test('It gives up on an admin who never connects', () async {
    await live.stop();
    live = view(
      const LiveTimings(
        idlePoll: Duration(milliseconds: 10),
        livePoll: Duration(milliseconds: 10),
        connect: Duration(milliseconds: 80),
      ),
    )..start();
    final link = await goLive();

    await _until(() => live.status.value == LiveStatus.off);
    expect(link.closed, isTrue);
    expect(saved, isEmpty);
  });

  test('A failed connection or a lost server ends it', () async {
    final link = await goLive();
    link.state.value = LinkState.failed;
    await _until(() => live.status.value == LiveStatus.off);
    expect(link.closed, isTrue);

    await live.stop();
    live = view(
      const LiveTimings(
        idlePoll: Duration(milliseconds: 10),
        livePoll: Duration(milliseconds: 10),
        serverSilence: Duration(milliseconds: 80),
      ),
    )..start();
    final second = await goLive();
    backend.online = false;
    await _until(() => live.status.value == LiveStatus.off);
    expect(second.closed, isTrue);
  });

  test('It ends off the screen, and asks again on return', () async {
    final link = await goLive();
    await live.pause();
    expect(link.closed, isTrue);
    expect(backend.liveStatuses.last, 'stopped');

    backend.adminStartsLive();
    await _wait();
    expect(camera.links, hasLength(1));

    live.resume();
    await _until(() => camera.links.length == 2);
  });
}
