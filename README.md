# Next Set

**What would earn a medal at the weight already on the bar?**

Next Set turns Hevy workout history into two numbers. The first is the minimum rep count that beats a record. The second is a stretch target for this point in the workout. Moving bench from first to third for chest changes the second number while the first stays put.

## Version 2

[Live calculator](https://next-set-hevy-labs.workspace-743264.chatgpt.site/) · [Original Hevy Labs entry](https://next-set-hevy-labs.workspace-743264.chatgpt.site/submitted/) · [Submitted source](https://github.com/Yuppyboy/next-set/tree/1b7adfb332635710a13adeb64fbcf5d3f6339488)

Version 2 was developed after submission. Choose **First set** for your opening work set or **Top set** for the most reps at your heaviest working weight. Add each completed working set in order. The forecast adapts to actual reps and load changes. Undo removes the last set for this exercise. The temporary tally never writes to Hevy.

## Try it in one minute

Open `public/index.html` in a browser. The synthetic demo needs no account, internet access, API key or package install. Hevy CSV imports stay in the tab. OAuth requires the configured server described below.

1. Select **Bench Press** with **135 lb** and warm-ups off. Fresh, the demo estimates 11 reps and sets a stretch of 12. Both the set volume and estimated 1RM records take 13.
2. Select **3rd** for chest. The stretch falls to 10. The records still take 13. Open **Why this target** for a breakdown and the number of matching sessions.
3. Return to **Fresh**. Tap the **140 lb** row. Eleven reps now beat the estimated 1RM. Set volume still takes 12.
4. Go back to **135 lb** and add a completed 135 × 10 set. Expect 8 reps on set two with a stretch of 9. The session record takes another 22 reps across sets. Tap **Undo** to return to the original forecast.
5. Open **Find a PR**. Choose any attempt to load that lift. The ranking uses each lift’s selected position and completed sets. Unvisited lifts start fresh.

The figures above use generated workouts. They are reproducible examples, not training prescriptions.

### Original submission screenshots

![Thresholds and nearby loads](docs/01-Medal-targets.jpg)

[See the order breakdown](docs/02-Exercise-order.jpg) · [See ranked attempts](docs/03-Find-a-PR.jpg)

## Hosted edition

The hosted calculator and the archived entry share a read-only session. OAuth returns to the latest version. Open **Labs entry (v1)** after connecting to test the original calculator with that session. The demo and CSV import work without credentials. Account connection requires Hevy registration. See [privacy](https://next-set-hevy-labs.workspace-743264.chatgpt.site/privacy.html).

To include the archived calculator when building from GitHub, run the following from the repository root before the build.

```sh
mkdir -p archive/v1
git archive 1b7adfb332635710a13adeb64fbcf5d3f6339488 public | tar -x -C archive/v1 --strip-components=1
```

The Worker implementation in `cloud/worker.mjs` uses the same browser files and read-only OAuth flow. Run `node cloud/build.mjs` to create `dist/server/index.js`. Configure the exact HTTPS `APP_ORIGIN`, the Hevy client ID and secret, and a separate `SESSION_KEY` containing a base64-encoded random 32-byte key in the host's secret manager. The Worker seals the short-lived session in a Secure, HttpOnly, SameSite=Lax cookie using Web Crypto. Disconnect deletes that browser cookie. Revocation in Hevy stops upstream access. No workout data goes into the cookie. Restarting a Worker does not invalidate encrypted cookies. Rotating the session key does.

## Run the Node server

Use Node.js 22.13 or later. No third-party packages, database or build step are required.

```sh
npm test
npm start
```

Open [localhost:3000](http://localhost:3000). An unconfigured server offers the same demo and CSV mode. **Connect Hevy** explains what is needed for OAuth before a user leaves the page.

## Configure Hevy for judging

The operator configures the service once. Judges should receive a working HTTPS link and sign in with their own Hevy accounts. No judge should receive application credentials.

1. Provision one HTTPS Node or Docker service. Use the included Dockerfile or Render blueprint. Configure a single running instance, preserve the public Host header and disable caching. Do not log query strings on the callback route, request bodies, cookies, authorization headers or upstream responses. Restrict source and log access.
2. Register Next Set at [Hevy Developers](https://developers.hevy.com/). Request only `read-workout`. The redirect is the exact public origin followed by `/oauth/callback`. Do not include a trailing slash. Use `/privacy.html` for the privacy notice. Provide the operator's support contact and actual hosting provider in the registration. No webhook is required.
3. Set `APP_ORIGIN` to the full public HTTPS origin without a path. Put `HEVY_CLIENT_ID` and `HEVY_CLIENT_SECRET` in the host's secret configuration. Set `HOST=0.0.0.0` for a hosted process. The container already sets HOST. The server uses the platform's PORT or 3000.
4. For local testing only, copy `.env.example` to `.env`. Register the exact local callback if Hevy permits it. Otherwise use the HTTPS deployment. Never commit the local file or put secrets in public assets.
5. Restart and perform the checks in [Release checks](docs/RELEASE.md). Apply for Hevy review as required before wider access.

## Implementation

- `server.mjs` handles OAuth, server-side sessions, an allowlist of static files and the workout read endpoint. Each browser receives its own opaque HttpOnly cookie. OAuth state is random, bound to that browser and expires after ten minutes. Session expiry tracks the access token and never exceeds an hour. Refresh tokens are discarded. Restarts clear sessions.
- `public/data.js` loads all workout pages with read-only requests or parses an exported CSV. The client rejects duplicate workout IDs or a changing page count. It replaces the displayed dataset only after a complete sync.
- `public/model.js` calculates strict record thresholds, estimates the exercise-order effect and ranks nearby attempts. See [Method and limits](docs/METHOD.md).
- `public/app.js` and `public/actions.js` implement lift selection, unit conversion, input validation, local session tally, order comparison and explanations.
- [Privacy notice](public/privacy.html) covers retention, recipients and user controls. No analytics, AI inference, background polling of workout history or writes to Hevy.

This is an independent companion. Hevy determines the medals awarded in its app.

[Hevy OAuth documentation](https://developers.hevy.com/authentication) · [Hevy PR definitions](https://help.hevyapp.com/hc/en-us/articles/35649367857175) · [Hevy 1RM percentages](https://help.hevyapp.com/hc/en-us/articles/36954464726167)
