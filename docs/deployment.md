# Putting CAPartner online with HTTPS

On a development PC everything talks over plain HTTP. Anything used outside it
needs the backend at an `https://` address, or passwords, health data and
locations travel unprotected. **Nothing enforces this:** a build of the app
given an `http://` address uses it without a warning.

```
phone app ──┐
            ├──▶ https://your-address ──▶ web server ──┬─ /api/* ──▶ backend :3000 ──▶ PostgreSQL
admin web ──┘                                          └─ the rest ─▶ built web app
```

Two ways are below. For a demo the web server in the middle is Vite's preview
server; for a server that stays on it is Caddy, set up by
[`deploy/Caddyfile`](../deploy/Caddyfile). **Neither has been tried over a real
public address yet**; test with made-up accounts first.

## Before going online

- Set up the database, `backend/.env` and the first admin as in the
  [README](../README.md).
- Use a new `JWT_SECRET` and database password for the online copy.
- Know what is still open (see [Known limits](../README.md#known-limits)). In
  particular, an admin stays logged in until they press Log out.

## Option A: your own PC and a tunnel (for a demo)

A tunnel gives your PC an HTTPS address without opening ports on the router.
This uses [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/)
(`cloudflared`).

1. Install the tunnel tool, then open a new terminal:

   ```
   winget install --id Cloudflare.cloudflared --exact
   ```

2. In `backend/.env` add `HOST=127.0.0.1` and `TRUST_PROXY=loopback`.
3. Start the backend, and in a second terminal build and serve the web app:

   ```
   cd backend    ; node index.js
   cd CAPARTNER  ; npm run build ; npm run preview
   ```

   The preview server should say it is on port 4173. If it picked another,
   something else holds 4173: close it, or use that number below.

4. In a third terminal start the tunnel, and note the
   `https://….trycloudflare.com` address it prints:

   ```
   cloudflared tunnel --url http://localhost:4173 --http-host-header localhost:4173
   ```

   Without `--http-host-header` the web server refuses the tunnel's requests.

5. The admin web app is at http://localhost:4173 on this PC, or at the tunnel's
   address from anywhere.
6. Build the phone app for the tunnel's address followed by `/api` (see
   [The phone app](#the-phone-app)).

Keep in mind:

- **Anyone who learns the address can reach the login page.** Stop the tunnel
  when the demo is over.
- The address from this quick form changes every time, and the phone app has it
  built in. For one that stays, make a named tunnel on a domain of your own.
- Cloudflare's free plan limits one upload to 100 MB. Check that your phone's
  one-minute clips are smaller than that.
- The PC has to stay on and awake.

## Option B: a server with a domain name

For something that stays online.

1. Get a Linux server and point a domain name (an `A` record) at its address.
2. Install Node.js, PostgreSQL and Caddy. Copy the project there.
3. Open only ports 22 (SSH), 80 and 443 in the firewall. Never expose 3000
   (backend) or 5432 (database).
4. In `backend/.env` set `HOST=127.0.0.1` and `TRUST_PROXY=loopback`.
5. In `backend/` run `npm install --omit=dev`, then keep `node index.js`
   running as a service (for example with `systemd`), started again after a
   reboot or a crash.
6. In `CAPARTNER/` run `npm install` and `npm run build`.
7. Start Caddy with your domain; it gets and renews the certificate itself:

   ```
   cd deploy
   CAPARTNER_SITE=capartner.example.com caddy run
   ```

   When Caddy runs as a service, set `CAPARTNER_SITE` and the full path of
   `CAPARTNER_WEB` in the service's environment.
8. Back up regularly, and try restoring once: the database (`pg_dump`) and
   `backend/uploads/` (the video files are not in the database).

## The phone app

Build it with the online address followed by `/api`:

```
cd mobile
flutter build apk --release --dart-define=API_URL=https://capartner.example.com/api
```

The file is `build/app/outputs/flutter-apk/app-release.apk`. It is still signed
with a development key. Make your own signing key before handing it out beyond
the team (see [Flutter's guide](https://docs.flutter.dev/deployment/android#sign-the-app)),
and keep that key safe: updates must be signed with the same one.

## Live camera view

The video goes straight from the phone to the admin's browser, not through the
server. On the same Wi-Fi that usually works as it is. On mobile data, or behind
strict networks, it needs a relay (TURN) server: run one (for example `coturn`)
or rent one, and set `LIVE_ICE_SERVERS` in `backend/.env`. A tunnel or Caddy
does not carry the video.

## Check it

1. `https://your-address/api/health` answers `{"status":"ok",...}`.
2. The admin can log in on the web and receives the email code.
3. The phone logs in, pairs, and its readings show on the web.
4. An SOS from the phone appears on the web, and acknowledging it shows on the
   phone.
5. A live view connects, on Wi-Fi and on mobile data, and its recording plays.

## Maps

Both apps load map pictures from OpenStreetMap's public servers, which have
[usage rules](https://operations.osmfoundation.org/policies/tiles/). Fine for a
project demo; a lasting service should use a tile provider.
