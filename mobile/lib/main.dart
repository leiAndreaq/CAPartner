import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';

import 'package:capartner/data/cap_data.dart';
import 'package:capartner/data/local_database.dart';
import 'package:capartner/features/account/edit_profile_screen.dart';
import 'package:capartner/features/auth/account_store.dart';
import 'package:capartner/features/auth/auth_api.dart';
import 'package:capartner/features/auth/email_screen.dart';
import 'package:capartner/features/auth/login_otp_screen.dart';
import 'package:capartner/features/auth/login_screen.dart';
import 'package:capartner/features/auth/otp_screen.dart';
import 'package:capartner/features/auth/password_screen.dart';
import 'package:capartner/features/auth/user_profile.dart';
import 'package:capartner/features/home/home_screen.dart';
import 'package:capartner/features/live/live_banner.dart';
import 'package:capartner/features/live/live_camera.dart';
import 'package:capartner/features/live/live_view.dart';
import 'package:capartner/features/live/webrtc_camera.dart';
import 'package:capartner/features/map/live_location.dart';
import 'package:capartner/features/pairing/ble_cap_radio.dart';
import 'package:capartner/features/pairing/cap_radio.dart';
import 'package:capartner/features/pairing/pairing_screen.dart';
import 'package:capartner/features/sos/sos_screen.dart';
import 'package:capartner/features/splash/splash_screen.dart';
import 'package:capartner/features/welcome/welcome_screen.dart';
import 'package:capartner/theme/app_colors.dart';

void main() {
  runApp(CAPartnerApp());
}

class CAPartnerApp extends StatefulWidget {
  CAPartnerApp({
    super.key,
    AuthApi? api,
    this.database,
    this.clipsDirectory,
    this.followLocation = true,
    CapRadio? capRadio,
    this.liveCamera = const WebRtcCamera(),
  }) : api = api ?? AuthApi(),
       capRadio = capRadio ?? BleCapRadio();

  final AuthApi api;

  /// The camera shown to the admin during a live view.
  final LiveCamera liveCamera;

  /// The Bluetooth link to the Smart Cap.
  final CapRadio capRadio;

  /// The phone's database; the app's own file when not given.
  final LocalDatabase? database;

  /// Where camera clips are kept; the app's documents folder when not given.
  final Directory? clipsDirectory;

  /// Whether the home screen follows the phone's GPS. Off in tests, which
  /// have no GPS.
  final bool followLocation;

  @override
  State<CAPartnerApp> createState() => _CAPartnerAppState();
}

class _CAPartnerAppState extends State<CAPartnerApp> {
  final GlobalKey<NavigatorState> _navigatorKey = GlobalKey<NavigatorState>();
  final GlobalKey<ScaffoldMessengerState> _messengerKey =
      GlobalKey<ScaffoldMessengerState>();
  final AccountStore _accounts = AccountStore();

  AuthApi get _api => widget.api;
  NavigatorState get _navigator => _navigatorKey.currentState!;

  /// Login token of the signed-in enforcer.
  String? _token;

  /// Whether the login is kept for the next launch, and when it ends.
  bool _remember = false;
  DateTime? _expiresAt;

  /// How long the splash screen waits for the server before going on with the
  /// account saved on the phone.
  static const Duration _launchWait = Duration(seconds: 8);

  /// The signed-in enforcer's readings, alerts and clips.
  CapData? _capData;

  LocalDatabase? _openedDatabase;

  Future<LocalDatabase> _database() async =>
      widget.database ?? (_openedDatabase ??= await LocalDatabase.open());

  /// Set on the first tap of the splash screen, so a second does nothing.
  bool _leftSplash = false;

  StreamSubscription<String>? _packets;

  /// The admin's live view, for the login now open.
  final ValueNotifier<LiveView?> _live = ValueNotifier(null);

  late final AppLifecycleListener _lifecycle;

  @override
  void initState() {
    super.initState();
    _packets = widget.capRadio.packets.listen(_receivePacket);
    // The camera may only be used while the app is on the screen.
    _lifecycle = AppLifecycleListener(
      onPause: () => _live.value?.pause(),
      onResume: () => _live.value?.resume(),
    );
  }

  /// Hands a packet from the connected cap to the logged-in enforcer's data.
  Future<void> _receivePacket(String packet) async {
    try {
      await _capData?.receiveJson(packet);
    } on FormatException catch (e) {
      // Not stored; the cap's next packet carries on.
      debugPrint('Cap packet refused: ${e.message}');
    }
  }

  void _push(Widget screen) {
    _navigator.push(MaterialPageRoute<void>(builder: (_) => screen));
  }

  /// Shows [screen] with nothing behind it to go back to.
  void _replaceAll(Widget screen) {
    _navigator.pushAndRemoveUntil(
      MaterialPageRoute<void>(builder: (_) => screen),
      (route) => false,
    );
  }

  /// Runs [request], turning a failure into the message to show.
  Future<String?> _attempt(Future<void> Function() request) async {
    try {
      await request();
      return null;
    } on ApiException catch (e) {
      return e.message;
    }
  }

  /// Picks up a login kept by "Remember me", or else asks for one. When the
  /// server cannot be reached, the kept login opens the app with the account
  /// saved on the phone, so the cap and SOS work without signal.
  Future<void> _continueFromSplash() async {
    if (_leftSplash) return;
    _leftSplash = true;
    final token = await _api.savedToken();
    if (token != null) {
      final saved = await _api.savedLogin();
      try {
        final profile = saved == null
            ? await _api.me(token)
            : await _api.me(token, timeout: _launchWait);
        await _openSession(
          token,
          profile,
          remember: true,
          expiresAt: saved?.expiresAt,
        );
        return;
      } on ApiException catch (e) {
        if (e.statusCode == 401) {
          // Expired or ended by the admin: log in again.
          await _api.forgetLogin();
        } else if (saved != null && !saved.expired) {
          await _openSession(
            token,
            saved.profile,
            remember: true,
            expiresAt: saved.expiresAt,
            fromPhone: true,
          );
          return;
        }
      }
    }
    _showLogin();
  }

  /// Forgot Password: email, the emailed code, then a new password, which
  /// also logs in.
  void _startPasswordReset() {
    _push(
      EmailScreen(
        onContinue: (email) => _attempt(() async {
          var pendingToken = await _api.startPasswordReset(email);
          _push(
            OtpScreen(
              email: email,
              onVerify: (code) => _attempt(() async {
                final resetToken = await _api.verifyPasswordReset(
                  pendingToken,
                  code,
                );
                _push(
                  PasswordScreen.forgotPassword(
                    onSubmit: (password) => _attempt(() async {
                      final session = await _api.finishPasswordReset(
                        resetToken,
                        password,
                      );
                      await _startSession(session, remember: false);
                    }),
                  ),
                );
              }),
              onResend: () => _attempt(() async {
                pendingToken = await _api.startPasswordReset(email);
              }),
            ),
          );
        }),
      ),
    );
  }

  void _showLogin() {
    _replaceAll(
      LoginScreen(onLogin: _logIn, onForgotPassword: _startPasswordReset),
    );
  }

  /// Opens the tabs for the account under [email], which must have a cap.
  Future<void> _showHome(String email) async {
    final capData = _capData!;
    // Read now: the server can take the cap away while the clips load.
    final cap = _accounts.pairedCap(email)!;
    final clips = await capData.clips();
    final location = widget.followLocation ? LiveLocation() : null;
    _replaceAll(
      HomeScreen(
        capName: cap.name,
        profile: _accounts.profile(email),
        vitals: capData.vitals,
        alerts: capData.alerts,
        loginEnded: capData.loginEnded,
        onLogIn: _showLogin,
        live: _live.value,
        liveLocation: location,
        onSosSent: () => capData.sendSos(
          holdSeconds: SosScreen.holdDuration.inSeconds,
          phonePosition: location?.fix.value?.position,
        ),
        initialClips: clips,
        onSaveClip: capData.saveClip,
        onSaveProfile: (profile, passwordChange) => _attempt(() async {
          final token = _token!;
          final saved = _accounts.profile(email);
          if (profile.name != saved.name ||
              profile.contactNumber != saved.contactNumber) {
            final updated = await _api.updateProfile(token, profile);
            _accounts.saveProfile(updated);
            await _keepLogin(token, updated);
          }
          if (passwordChange != null) {
            await _changePassword(token, email, passwordChange);
          }
        }),
        onChangePairing: () => _push(_buildPairing(email)),
        onLogout: _logOut,
      ),
    );
  }

  /// Change Password from Edit Profile: the server checks the current
  /// password and emails a code, which confirms the change.
  Future<void> _changePassword(
    String token,
    String email,
    PasswordChange change,
  ) async {
    var pendingToken = await _api.startPasswordChange(
      token,
      change.current,
      change.next,
    );
    final changed = await _navigator.push<bool>(
      MaterialPageRoute(
        builder: (context) => OtpScreen(
          title: 'Change Password',
          step: null,
          email: email,
          onVerify: (code) => _attempt(() async {
            await _api.confirmPasswordChange(
              token,
              pendingToken,
              code,
              change.next,
            );
            if (context.mounted) Navigator.of(context).pop(true);
          }),
          onResend: () => _attempt(() async {
            pendingToken = await _api.startPasswordChange(
              token,
              change.current,
              change.next,
            );
          }),
        ),
      ),
    );
    if (changed != true) {
      throw const ApiException('Your password was not changed.');
    }
  }

  /// Pairing that saves the chosen cap to the account and opens the tabs.
  Widget _buildPairing(String email) {
    return PairingScreen(
      radio: widget.capRadio,
      assignedCap: _accounts.profile(email).assignedCap,
      onUnauthorized: (attemptedCap) => _capData?.reportUnauthorizedPairing(
        attemptedCap: attemptedCap,
        assignedCap: _accounts.profile(email).assignedCap,
      ),
      onDone: (cap) async {
        // The assigned cap can change while this screen is open.
        if (!_accounts.profile(email).isAssigned(cap.name)) {
          unawaited(widget.capRadio.disconnect());
          _replaceAll(_buildPairing(email));
          return;
        }
        await _accounts.pairCap(email, cap);
        await _showHome(email);
      },
    );
  }

  /// Where a logged-in user lands: a short loading screen, then pairing
  /// until a cap is paired, then the tabs.
  void _enterApp(String email) {
    _replaceAll(
      WelcomeScreen(
        name: _accounts.profile(email).name,
        onDone: () {
          if (_accounts.pairedCap(email) != null) {
            _showHome(email);
          } else {
            _replaceAll(_buildPairing(email));
          }
        },
      ),
    );
  }

  /// Loads the enforcer behind a just-made login from the server and lets them
  /// in. With [remember], the login is kept so the next launch skips it.
  Future<void> _startSession(Session session, {required bool remember}) async {
    await _openSession(
      session.token,
      await _api.me(session.token),
      remember: remember,
      expiresAt: session.expiresAt,
    );
  }

  /// Lets the enforcer in as [profile] with the login [token], and gets their
  /// paired cap back. [fromPhone] says [profile] is the copy saved on the
  /// phone, to be replaced by the server's once it is in reach.
  Future<void> _openSession(
    String token,
    UserProfile profile, {
    required bool remember,
    DateTime? expiresAt,
    bool fromPhone = false,
  }) async {
    _token = token;
    _remember = remember;
    _expiresAt = expiresAt;
    if (remember) {
      await _keepLogin(token, profile);
    } else {
      await _api.forgetLogin();
    }
    await _accounts.signIn(profile);
    final database = await _database();
    _capData?.stop();
    late final CapData capData;
    capData = _capData = CapData(
      database: database,
      api: _api,
      owner: profile.email,
      token: token,
      clipsDirectory: widget.clipsDirectory,
      onLoginEnded: () => _askToLogInAgain(capData),
      onProfile: fromPhone
          ? (fresh) => _useServerProfile(capData, fresh)
          : null,
    );
    final cap = _accounts.pairedCap(profile.email);
    if (cap == null) {
      unawaited(widget.capRadio.disconnect());
    } else {
      widget.capRadio.keepConnected(cap);
    }
    unawaited(_live.value?.stop());
    final live = LiveView(
      api: _api,
      token: token,
      camera: widget.liveCamera,
      saveClip: capData.saveClip,
      onError: capData.checkLogin,
      recordingsDirectory: widget.clipsDirectory,
    );
    live.status.addListener(
      () => capData.holdClips = live.status.value != LiveStatus.off,
    );
    _live.value = live;
    await capData.start();
    live.start();
    _enterApp(profile.email);
  }

  /// Saves the login for the next launch, when "Remember me" asked for that.
  Future<void> _keepLogin(String token, UserProfile profile) async {
    if (!_remember) return;
    await _api.saveLogin(
      token,
      SavedLogin(profile: profile, expiresAt: _expiresAt),
    );
  }

  /// Takes the server's [profile] in place of the saved copy the app opened
  /// with. A cap the admin has since taken away is let go.
  Future<void> _useServerProfile(CapData capData, UserProfile profile) async {
    if (!identical(capData, _capData)) return;
    final before = _accounts.pairedCap(profile.email);
    await _accounts.signIn(profile);
    // Logged out meanwhile: nothing of this login is to be saved again.
    if (!identical(capData, _capData)) return;
    await _keepLogin(_token!, profile);
    if (before != null && _accounts.pairedCap(profile.email) == null) {
      await widget.capRadio.disconnect();
      _messengerKey.currentState?.showSnackBar(
        SnackBar(
          duration: const Duration(seconds: 10),
          content: Text(
            '${before.name} is no longer assigned to you, so it was '
            'disconnected. Pair your cap from Account.',
          ),
        ),
      );
    }
  }

  /// Tells the user the server has ended the login. The cap's data keeps being
  /// stored, whether they log in again now or later.
  Future<void> _askToLogInAgain(CapData capData) async {
    if (!identical(capData, _capData)) return;
    unawaited(_live.value?.stop());
    await _api.forgetLogin();
    final context = _navigator.overlay?.context;
    if (context == null || !context.mounted) return;
    final logIn = await showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (context) => AlertDialog(
        title: const Text('Your login has ended'),
        content: const Text(
          'SOS alerts and readings are saved on this phone but are not being '
          'sent. Log in again to send them.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: const Text('Not now'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(context).pop(true),
            child: const Text('Log in'),
          ),
        ],
      ),
    );
    if (logIn == true && identical(capData, _capData)) _showLogin();
  }

  Future<String?> _logIn(String email, String password, bool rememberMe) {
    return _attempt(() async {
      final step = await _api.login(email, password);
      switch (step) {
        case LoggedIn(:final session):
          await _startSession(session, remember: rememberMe);
        case CodeSent(:final pendingToken):
          _askForLoginCode(email, password, pendingToken, rememberMe);
        case MustChangePassword():
          throw StateError('The server skipped the login code.');
      }
    });
  }

  /// A new phone: the code emailed by [_logIn], then on the first login a
  /// new password in place of the admin's temporary one.
  void _askForLoginCode(
    String email,
    String password,
    String pendingToken,
    bool rememberMe,
  ) {
    _push(
      LoginOtpScreen(
        email: email,
        onVerify: (code) => _attempt(() async {
          final step = await _api.verifyCode(pendingToken, code);
          switch (step) {
            case LoggedIn(:final session):
              await _startSession(session, remember: rememberMe);
            case MustChangePassword(:final setupToken):
              _push(
                PasswordScreen.firstLogin(
                  onSubmit: (newPassword) => _attempt(() async {
                    final session = await _api.setFirstPassword(
                      setupToken,
                      newPassword,
                    );
                    await _startSession(session, remember: rememberMe);
                  }),
                ),
              );
            case CodeSent():
              throw StateError('The server asked for a second code.');
          }
        }),
        // Logging in again is how the server sends a fresh code.
        onResend: () => _attempt(() async {
          final step = await _api.login(email, password);
          if (step is CodeSent) pendingToken = step.pendingToken;
        }),
      ),
    );
  }

  Future<void> _logOut() async {
    final token = _token;
    _token = null;
    unawaited(_live.value?.stop());
    _live.value = null;
    _capData?.stop();
    _capData = null;
    unawaited(widget.capRadio.disconnect());
    _showLogin();
    await _api.forgetLogin();
    if (token != null) {
      // Already logged out on this phone; the server only forgets it.
      await _attempt(() => _api.logout(token));
    }
  }

  @override
  void dispose() {
    _packets?.cancel();
    _lifecycle.dispose();
    _live.value?.stop();
    widget.capRadio.disconnect();
    _capData?.stop();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'CAPartner',
      debugShowCheckedModeBanner: false,
      navigatorKey: _navigatorKey,
      scaffoldMessengerKey: _messengerKey,
      theme: ThemeData(
        fontFamily: 'Inter',
        colorScheme: .fromSeed(seedColor: AppColors.darkGreen),
      ),
      builder: (context, child) => LiveBanner(live: _live, child: child!),
      home: SplashScreen(onContinue: _continueFromSplash),
    );
  }
}
