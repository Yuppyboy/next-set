# Next Set

**What would earn a medal at the weight already on the bar?**

Next Set turns Hevy workout history into two numbers. The first is the minimum rep count that beats a record. The second is a stretch target for this point in the workout. Moving bench from first to third for chest changes the second number while the first stays put.

## Try it in one minute

Open `public/index.html` in a browser. The synthetic demo needs no account, internet access, API key or package install. Hevy CSV imports stay in the tab. OAuth requires the configured server described below.

1. Select **Bench Press** with **135 lb** and warm-ups off. Fresh, the demo estimates 11 reps and sets a stretch of 12. Both the set volume and estimated 1RM records take 13.
2. Select **3rd** for chest. The stretch falls to 10. The records still take 13. Open **Why this target** for a breakdown and the number of matching sessions.
3. Return to **Fresh**. Tap the **140 lb** row. Eleven reps now beat the estimated 1RM. Set volume still takes 12.
4. Go back to **135 lb** and add a completed 135 × 10 set. The session record now takes another 22 reps across sets.
5. Open **Find a PR**. Choose any attempt to load that lift. The ranking assumes it will be the first exercise for its primary muscle.

The figures above use generated workouts. They are reproducible examples, not training prescriptions.

![Thresholds and nearby loads](docs/01-Medal-targets.jpg)

[See the order breakdown](docs/02-Exercise-order.jpg) · [See ranked attempts](docs/03-Find-a-PR.jpg)

## Hosted edition

The competition edition runs on [Next Set](https://next-set-hevy-labs.workspace-743264.chatgpt.site/). The demo and CSV import work without credentials. Account connection requires Hevy registration. See [privacy](https://next-set-hevy-labs.workspace-743264.chatgpt.site/privacy.html).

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
