# CAPartner phone app

Android app for the traffic enforcer wearing the CAPartner smart cap: vital
signs, location, SOS, video clips and the admin's live view.

The server, web app and database live beside this app in the project's `main`
branch (`backend/`, `CAPARTNER/`, `database/`), where this app is the `mobile/`
folder.

- [App summary](APP_SUMMARY.md): screens, data and behaviour.
- [Cap data format](docs/cap-data-format.md): for the cap's firmware.

## Run it

You need Flutter (stable), the Android tools, a running backend, and an account
made by the admin in the web app.

Phone plugged in over USB, backend on the same PC:

```
flutter pub get
adb reverse tcp:3000 tcp:3000
flutter run
```

To reach the backend over Wi-Fi instead (for development only):

```
flutter run --dart-define=API_URL=http://<the PC's address>:3000
```

The live camera view sends video straight to the admin's browser, so the phone
and that computer must be able to reach each other, for example on the same
Wi-Fi.

For a release build, use the backend's online HTTPS address. The app does not
insist on it, so check the address: over plain `http://`, passwords and health
data travel unprotected.

```
flutter build apk --release --dart-define=API_URL=https://your-address/api
```

## Test it

```
flutter analyze
flutter test
```

The tests use stand-ins for the server, Bluetooth and camera. Check those on a
real phone and cap.

## The cap

`firmware/capartner_cap/capartner_cap.ino` is for an ESP32 DevKit. Its top
comment lists the wiring and the Arduino libraries. Set `CAP_CODE` to the code
the admin knows the cap by, for each cap. `firmware/i2c_scanner` helps when a
sensor is not found.

## Where things are

| Folder in `lib/` | What |
|---|---|
| `data/` | Local database and sending to the server |
| `features/auth/` | Login, codes, passwords, server calls |
| `features/pairing/` | Bluetooth and pairing |
| `features/dashboard/`, `map/`, `camera/`, `alerts/`, `account/` | The tabs |
| `features/sos/` | The SOS screen |
| `features/live/` | The admin's live view |
