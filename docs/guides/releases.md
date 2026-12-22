# Releases

Choose the affected platforms from the changed code and the owner's request. Changes in `src/` affect the website; `mobile/` affects the native app; shared behavior fixes may require both. State the choice in the PR.

| Scope | Required delivery |
| --- | --- |
| Website only | Merge to `main`: CI's `deploy` job runs `pnpm run deploy` after the checks pass (needs the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repo secrets). Check the affected production route. To deploy by hand, run `pnpm run deploy` from an up-to-date `main`. `cloudflare.config.ts` runs the ESPN cache Worker only for `/api/*`; everything else is static assets with SPA fallback on scores.blasingame.dev. |
| iOS only | Native checks, bump the version, merge, publish to the SideStore source below. |
| Both | Complete both deliveries. A website deployment does not update the installed Expo app. |

## iOS delivery

Builds reach the phone through proj's SideStore source, which the owner has added in SideStore; it lists only Scores since proj was taken out on 2026-12-20 ([proj ADR 0102](https://github.com/timblazing/proj/blob/main/docs/decisions/0102-sidestore-source-many-apps.md)). Running proj's own `ios/scripts/publish-ipa.sh` would add proj back. GitHub's Mac builds and publishes it, so the owner's Mac stays free. Do not boot a simulator.

1. In the PR, bump `expo.version` in `mobile/app.json` and increment `expo.ios.buildNumber`. SideStore offers an update only when the version (major.minor.patch) goes up; a build number alone doesn't show.
2. Install with `npm ci` in `mobile/`; run `npm run typecheck` and `npm run lint`, and from the root `pnpm test` (it uses mobile's TypeScript). CI runs the same checks on every PR.
3. After merging, start the release on GitHub and follow the run it lists:

   ```sh
   gh workflow run ios-release.yml -R timblazing/scores      # add -f dry_run=true to build without publishing
   gh run list -R timblazing/scores --workflow ios-release.yml --limit 1
   ```

   The **iOS release** workflow (`.github/workflows/ios-release.yml`, runner `xcode-27`) builds with `mobile/scripts/publish-ipa.sh build`, then publishes with `publish-ipa.sh publish`, which hands the IPA to proj's `ios/scripts/publish-to-source.sh`. That keeps any other app's entry, swaps in Scores and deploys. The build takes about 16 minutes, plus the wait for a machine.

   Its secrets are in the `ios-release` environment, which only `main` can use: `SIDESTORE_SOURCE_KEY` (the Mac's `~/.config/proj/sidestore-source-key`), `EXPO_PUBLIC_PROPLINE_KEY`, `EXPO_PUBLIC_ROSTERAUDIT_KEY`, and `PROJ_DEPLOY_KEY` (a read-only deploy key on proj). The Cloudflare token and account ID are the website deploy's repo secrets.

   **Fallback, only when GitHub has no Mac free** (the run is still queued after 15 minutes, or GitHub cancelled it with "not acquired by Runner"): cancel the run so it can't publish too, then on the Mac, from an up-to-date `main` with `npm ci` done, run `mobile/scripts/publish-ipa.sh`. It runs itself through `mac-throttle` (from `timblazing/skills`): background priority, four build jobs, one build at a time across the Mac. A second build waits for the first; let it wait. It needs proj at `~/DEV/github/proj` (or `PROJ_REPO`) and the `cf` CLI signed in, and refuses anything but a clean, latest `origin/main` (`SCORES_PUBLISH_ANY=1` overrides). Run it unsandboxed: `xcodebuild` needs CoreSimulator services even for device builds. `MAC_THROTTLE_OFF=1` runs at full speed, only when the owner asks. If a GitHub run fails for any other reason, fix that instead.
4. Report the version/build the publish step printed. The owner taps **SideStore → My Apps → Update** and checks the change on the phone. Update the Slate in `docs/WORKLOG.md` with what still needs a phone check.

If Scores isn't offered as an update (it was first installed from a file), install it once from the source: **SideStore → Browse → Scores → Free**. It has the same bundle ID, so it replaces the file-installed copy.

## Player overview data

Both ESPN clients omit season splits with absent or empty stats arrays before returning athlete overviews. This keeps seasons with no recorded stats out of the overview tables and headline selection. The Rocky Beers fixture in `tests/fixtures/` locks down the missing-2022-stats case on both platforms.
