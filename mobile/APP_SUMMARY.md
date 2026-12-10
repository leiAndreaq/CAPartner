# CAPartner app summary

What the Android app does today. For setup see the [README](README.md).

## Stack

Flutter (Dart), Android only. SQLite (`sqflite`) and secure storage on the
phone, `http` to the backend, `flutter_blue_plus` for the cap, `camera` for
clips, `flutter_webrtc` for the live view, `geolocator` and `flutter_map` for
location.

## Who uses it

One role: the **enforcer** wearing the cap. The admin creates the account in the
web app; the app has no sign-up.

## Logging in

1. Email and password. A new account starts with an emailed temporary password.
2. A 6-digit emailed code on a phone the server does not know.
3. On the first login, a new password.
4. **Remember me** keeps the login. The app then opens even without signal,
   using the account saved on the phone.

A login ends every Sunday at 11:59 PM Philippine time, or when the admin forces
a logout. The app then asks the user to log in again; what was not sent stays on
the phone and goes up after that login. **Forgot password** uses an emailed
code.

## Pairing

The app pairs only the cap the admin assigned. An attempt to pair another is
refused and reported to the admin. The pairing is kept, and the app reconnects
the cap by itself. If the admin assigns a different cap, the old one is let go.

## Screens

| Screen | Shows | Actions |
|---|---|---|
| Dashboard | Overall status, heart rate, body temperature, motion, location; charts per reading | SOS |
| Map | The enforcer's own position | Open location settings when needed |
| Camera | Camera view and saved clips | Record clips up to 1 minute, switch camera, play |
| Alerts | This phone's alerts and whether each was sent and acknowledged | Filter |
| Account | Profile, cap, battery and connection | Edit name and contact number, change password, change pairing, privacy policy, log out |

## SOS

Hold the button for 2 seconds (or the cap's button for 3). The alert carries the
position and latest readings. The screen says where it stands: **not sent yet**,
**not accepted**, **sent**, or **acknowledged** with help on the way.

## Health alerts

Raised when a reading goes above the admin's limits (by default 120 BPM or
38.0 °C), or below 40 BPM or 30.0 °C, which are fixed.

## Live view

While the app is open, the admin can watch the phone's camera and hear its
microphone. A red banner shows on every screen, with **End**. The video is
recorded in parts of up to a minute and uploaded afterwards. It ends when the
app leaves the screen, when the admin does not connect within 30 seconds, when
the server is silent for 20 seconds, or after 10 minutes.

## Data

Readings, alerts and clips are stored on the phone first, then sent. Alerts go
first, and a new one does not wait for a video upload. Sent readings are removed
from the phone after 7 days. Details: [cap data format](docs/cap-data-format.md).

## Limits

- The app must be open to receive from the cap reliably.
- The SOS button is reachable only after a cap has been paired.
- **Cancel Alarm** closes the SOS screen; it does not withdraw the SOS.
- LoRa is future work.
- The privacy policy is draft wording.
