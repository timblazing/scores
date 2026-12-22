# Releases

Choose the affected platforms from the changed code and the owner's request. Changes in `src/` affect the website; `mobile/` affects the native app; shared behavior fixes may require both. State the choice in the PR.

| Scope | Required delivery |
| --- | --- |
| Website only | Merge to `main`: CI's `deploy` job runs `pnpm run deploy` after the checks pass (needs the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repo secrets). Check the affected production route. To deploy by hand, run `pnpm run deploy` from an up-to-date `main`. `cloudflare.config.ts` runs the ESPN cache Worker only for `/api/*`; everything else is static assets with SPA fallback on scores.blasingame.dev. |
| iOS only | Native checks, bump the version, merge, publish to the SideStore source below. |
| Both | Complete both deliveries. A website deployment does not update the installed Expo app. |

## iOS delivery

Builds reach the phone through proj's SideStore source, which the owner has added in SideStore; it lists only Scores since proj was taken out on 2026-12-20 ([proj ADR 0102](https://github.com/timblazing/proj/blob/main/docs/decisions/0102-sidestore-source-many-apps.md)). Running proj's own `ios/scripts/publish-ipa.sh` would add proj back. Run on the Mac with Xcode. Do not boot a simulator.

1. In the PR, bump `expo.version` in `mobile/app.json` and increment `expo.ios.buildNumber`. SideStore offers an update only when the version (major.minor.patch) goes up; a build number alone doesn't show.
2. Install with `npm ci` in `mobile/`; run `npm run typecheck` and `npm run lint`, and from the root `node tests/scoresFeed.cjs`, `node tests/playerOverview.cjs` and `node tests/picks.cjs` (they use mobile's TypeScript). CI runs the same checks on every PR.
3. After merging, from an up-to-date `main`:

   ```sh
   mobile/scripts/publish-ipa.sh
   ```

   It runs `expo prebuild`, archives a Release build (`CODE_SIGNING_ALLOWED=NO`), zips a single-app Payload without AppleDouble entries, and hands it to proj's `ios/scripts/publish-to-source.sh`. That keeps any other app's entry, swaps in Scores and deploys. It needs proj checked out at `~/DEV/github/proj` (or `PROJ_REPO`) and the `cf` CLI signed in. It refuses to run unless HEAD is the latest `origin/main` with a clean `mobile/`; `SCORES_PUBLISH_ANY=1` overrides that. Agents in the Claude Code sandbox must run it unsandboxed: `xcodebuild` needs CoreSimulator services even for device builds.
   The script runs itself through `mac-throttle` (from `timblazing/skills`, linked into `~/.local/bin` by its `install.sh`): background priority, four build jobs, and one build at a time across the Mac. It takes longer than a full-speed build, and a second build waits for the first; let it wait. `MAC_THROTTLE_OFF=1` runs at full speed, only when the owner asks.
4. Report the version/build the script printed. The owner taps **SideStore → My Apps → Update** and checks the change on the phone. Update the Slate in `docs/WORKLOG.md` with what still needs a phone check.

If Scores isn't offered as an update (it was first installed from a file), install it once from the source: **SideStore → Browse → Scores → Free**. It has the same bundle ID, so it replaces the file-installed copy.

## Player overview data

Both ESPN clients omit season splits with absent or empty stats arrays before returning athlete overviews. This keeps seasons with no recorded stats out of the overview tables and headline selection. The Rocky Beers fixture in `tests/fixtures/` locks down the missing-2022-stats case on both platforms.
