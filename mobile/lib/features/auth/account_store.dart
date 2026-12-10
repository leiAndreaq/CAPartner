import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import 'package:capartner/features/auth/user_profile.dart';
import 'package:capartner/features/pairing/pairing_widgets.dart';

class _Account {
  _Account(this.profile);

  UserProfile profile;

  /// The paired Smart Cap, if any.
  PairingDevice? pairedCap;
}

/// What the app keeps about accounts that have logged in on this device.
///
/// The profile is a copy of what the server has. The paired cap is kept on the
/// phone, until the server takes it, so it is still paired the next time the
/// app is opened. It is forgotten once the admin assigns the account another
/// cap, or none.
class AccountStore {
  AccountStore({FlutterSecureStorage? storage})
    : _storage = storage ?? const FlutterSecureStorage();

  final FlutterSecureStorage _storage;
  final Map<String, _Account> _accounts = {};

  String _key(String email) => email.trim().toLowerCase();

  String _capEntry(String email) => 'paired_cap:${_key(email)}';

  /// Adds the account behind [profile], as the server has it, or updates the
  /// one already here, with the cap it paired before when that is still its
  /// assigned one.
  Future<void> signIn(UserProfile profile) async {
    final account = _accounts.putIfAbsent(
      _key(profile.email),
      () => _Account(profile),
    );
    account.profile = profile;
    final cap = account.pairedCap ?? await _storedCap(profile.email);
    if (cap != null && !profile.isAssigned(cap.name)) {
      account.pairedCap = null;
      await _storage.delete(key: _capEntry(profile.email));
    } else {
      account.pairedCap = cap;
    }
  }

  /// The Smart Cap paired to [email]'s account, if any.
  PairingDevice? pairedCap(String email) => _accounts[_key(email)]?.pairedCap;

  Future<void> pairCap(String email, PairingDevice cap) async {
    _accounts[_key(email)]?.pairedCap = cap;
    await _storage.write(
      key: _capEntry(email),
      value: jsonEncode({'id': cap.id, 'name': cap.name}),
    );
  }

  Future<PairingDevice?> _storedCap(String email) async {
    final stored = await _storage.read(key: _capEntry(email));
    if (stored == null) return null;
    try {
      final json = jsonDecode(stored) as Map<String, dynamic>;
      return PairingDevice(
        id: json['id'] as String,
        name: json['name'] as String,
        description: 'CAPartner Smart Cap',
        signalBars: 1,
      );
    } on Object {
      return null; // Unreadable: pair again.
    }
  }

  UserProfile profile(String email) =>
      _accounts[_key(email)]?.profile ?? UserProfile(email: email.trim());

  /// Keeps [profile], as saved on the server, for the account under its
  /// email.
  void saveProfile(UserProfile profile) {
    _accounts[_key(profile.email)]?.profile = profile;
  }
}
