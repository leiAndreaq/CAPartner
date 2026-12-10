# CAPartner

A smart cap for traffic enforcers: it reads their vital signs and location, and
raises an SOS to the station admin from the cap or the phone.

```
Smart Cap ──Bluetooth──▶ phone app ──internet──▶ backend ──▶ PostgreSQL
 (ESP32)                  (Android)                 ▲
                              └──── live video ────▶ admin web app
```

| Folder | What | Built with |
|---|---|---|
| [`mobile/`](mobile/) | Enforcer's Android app | Flutter, SQLite |
| [`mobile/firmware/`](mobile/firmware/) | The cap | ESP32 (Arduino) |
| [`CAPARTNER/`](CAPARTNER/) | Admin web app | React, Vite, Leaflet |
| [`backend/`](backend/) | Server | Node.js, Express |
| [`database/`](database/) | Tables and starting data | PostgreSQL |
| [`deploy/`](deploy/) | HTTPS setup | Caddy |

## What it does

- **Enforcer (phone):** pairs the one cap the admin assigned, shows heart rate,
  body temperature, motion and location, sends an SOS, records video clips, and
  shows a banner while the admin watches live. Data taken without signal is kept
  and sent later.
- **Admin (web):** creates enforcer accounts and assigns caps, watches status
  and a map, answers alerts, watches a phone's camera live, plays recordings,
  sets the vital-sign limits and reads the activity log.
- **Security:** hashed passwords, a 6-digit email code at login, account lock
  after wrong passwords, rate limits and an activity log.

## Set it up on one PC

You need Node.js, PostgreSQL 14 or newer, Flutter (stable) with the Android
tools, and a Gmail account with an app password for sending login codes.

### 1. Database

From the project folder:

```
createdb -U postgres cap_system
psql -U postgres -d cap_system -v ON_ERROR_STOP=1 -f database/schema.sql
psql -U postgres -d cap_system -v ON_ERROR_STOP=1 -f database/seed.sql
```

The seed adds one station, three sectors and the caps `CAP-001` to `CAP-003`.
More caps are added to the `caps` table with SQL; there is no screen for it.
The files in `database/migrations/` are only for databases made from an older
`schema.sql`.

### 2. Backend

```
cd backend
npm install
copy .env.example .env      (macOS/Linux: cp .env.example .env)
```

Fill in `.env`, then:

```
node test-email.js you@example.com    # checks that email sending works
node create-admin.js                  # makes the first admin
node index.js                         # starts on port 3000
```

`node unlock-admin.js` unlocks an admin locked out by wrong passwords.

### 3. Admin web app

```
cd CAPARTNER
npm install
npm run dev
```

Open the address it prints (usually http://localhost:5173). More in
[its README](CAPARTNER/README.md).

### 4. Phone app

Plug in an Android phone with USB debugging on:

```
cd mobile
flutter pub get
adb reverse tcp:3000 tcp:3000
flutter run
```

For the live camera view, also have the phone and the PC on the same Wi-Fi. More
in [its README](mobile/README.md).

### 5. First use

1. In the web app, add an enforcer and assign a cap. A temporary password is
   emailed to them.
2. In the phone app, log in with it, enter the emailed code and set a new
   password.
3. Pair the cap. An enforcer's login ends every Sunday at 11:59 PM Philippine
   time.

## Putting it online

See [docs/deployment.md](docs/deployment.md).

## Tests

| Part | Command | Covers |
|---|---|---|
| Phone | `cd mobile && flutter test` | Screens, offline storage and sending, SOS, login, live view (with stand-ins for the server, Bluetooth and camera) |
| Backend | `cd backend && npm test` | Password rules, login passes, rate limit; no database needed |
| Backend security | `cd backend && npm run security` | Attacks a copy of the backend. **Reads your real database**, so read the notes at the top of the script first |
| Web | `cd CAPARTNER && npm run lint && npm run build` | Code checks only; there are no web tests |

## Known limits

- **LoRa is future work.** The cap sends only through the phone. The database
  has room for a `lora` connection that nothing uses.
- **Nothing runs in the background.** The phone app has to be open to receive
  the cap's readings and SOS reliably, and to offer a live view.
- **SOS needs a paired cap** the first time: the button is on the screen shown
  after pairing.
- **The cap drops an SOS** pressed while the phone is disconnected.
- A cap that is not being worn can report a low temperature and raise a false
  health alert.
- The SOS screen's **Cancel Alarm** only closes it; the SOS still goes out.
- **Admin logins do not expire** until Log out.
- The phone app does not insist on HTTPS: it uses whatever address it was built
  with.
- Release builds use the development signing key, Android backup is not turned
  off, and common passwords are not blocked.
- The app's privacy policy is draft wording.
