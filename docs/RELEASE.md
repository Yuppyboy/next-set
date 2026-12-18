# Release checks

## Automated checks

Run `npm test` on the exact build to be deployed. Tests use generated workouts, a local HTTP server and a simulated Hevy endpoint. They do not establish live approval or connectivity.

## Live acceptance

Use accounts allowed by Hevy for testing. Never send the client secret, a personal API key, tokens, screenshots of authorization URLs or exported user data to judges.

- [ ] Confirm HTTPS, one server instance, a public privacy page, accurate operator contact and host disclosures, and redaction of callback queries, cookies and headers in infrastructure logs.
- [ ] In a new browser, verify the synthetic demo, then decline consent. Confirm that the demo remains available.
- [ ] Connect a test account. Check the app name, callback origin and read-workout permission. Confirm the browser returns to the clean root URL and the Demo label changes to Hevy.
- [ ] Compare a known weighted lift and session total against Hevy with matching warm-up and unit settings. Verify a tie earns no new record.
- [ ] Check a long history, a sparse history and a second authorized account in a separate browser. Confirm the accounts never see one another’s sets. Test an empty account without promoting sample data to real history.
- [ ] Revoke the connection in Hevy, then sync. Confirm connected data is cleared. Reconnect, disconnect locally, reload and confirm the synthetic demo returns.
- [ ] Test on a phone. Enter a decimal weight, switch units, change exercise order and add mixed-load sets. Confirm Hevy workouts remain unchanged.
- [ ] Confirm the repository and deployed version match, the repository is accessible to reviewers, and the app has completed the review steps Hevy requires.
- [ ] Check the competition form and submit only after the release is frozen.
