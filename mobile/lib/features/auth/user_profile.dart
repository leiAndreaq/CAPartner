/// What a user can edit about themselves on the Account tab.
class UserProfile {
  const UserProfile({
    required this.email,
    this.name = '',
    this.contactNumber = '',
    this.assignedCap = '',
  });

  final String email;
  final String name;
  final String contactNumber;

  /// Code of the Smart Cap the admin assigned to this account, e.g.
  /// "CAP-001"; empty when none is assigned yet. Only this cap can be paired.
  final String assignedCap;

  /// Whether [capName] is the assigned cap. "CAP-001", "CAP 001" and
  /// "cap001" are the same cap.
  bool isAssigned(String capName) =>
      assignedCap.isNotEmpty && _capKey(capName) == _capKey(assignedCap);

  static String _capKey(String name) =>
      name.toUpperCase().replaceAll(RegExp(r'[^A-Z0-9]'), '');
}
