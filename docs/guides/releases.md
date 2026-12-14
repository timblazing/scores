# Releases

Choose the affected platforms from the changed code and the owner's request. Changes in `src/` affect the website; `mobile/` affects the native app; shared behavior fixes may require both. State the choice in the PR.

| Scope | Required delivery |
| --- | --- |
| Website only | `pnpm install --frozen-lockfile`, `pnpm build`, then `pnpm run deploy` when deployment is authorized. Check the affected production route. |
| iOS only | Native checks, bump the version, merge, publish to the SideStore source below. |
| Both | Complete both deliveries. A website deployment does not update the installed Expo app. |

## iOS delivery

Builds reach the phone through proj's SideStore source, which the owner has added in SideStore; it lists proj and Scores ([proj ADR 0102](https://github.com/timblazing/proj/blob/main/docs/decisions/0102-sidestore-source-many-apps.md)). Run on the Mac with Xcode. Do not boot a simulator.

1. In the PR, bump `expo.version` in `mobile/app.json` and increment `expo.ios.buildNumber`. SideStore offers an update only when the version (major.minor.patch) goes up; a build number alone doesn't show.
2. Install with `npm ci` in `mobile/`; run `npm run typecheck`, `npm run lint`, `node tests/scoresFeed.cjs`, and from the root `node tests/playerOverview.cjs` (uses mobile's TypeScript).
3. After merging, from an up-to-date `main`:

   ```sh
   mobile/scripts/publish-ipa.sh
   ```

   It runs `expo prebuild`, archives a Release build (`CODE_SIGNING_ALLOWED=NO`), zips a single-app Payload without AppleDouble entries, and hands it to proj's `ios/scripts/publish-to-source.sh`. That keeps proj's entry, swaps in Scores and deploys. It needs proj checked out at `~/DEV/github/proj` (or `PROJ_REPO`) and the `cf` CLI signed in. It refuses to run unless HEAD is the latest `origin/main` with a clean `mobile/`; `SCORES_PUBLISH_ANY=1` overrides that. Agents in the Claude Code sandbox must run it unsandboxed: `xcodebuild` needs CoreSimulator services even for device builds.
4. Report the version/build the script printed. The owner taps **SideStore → My Apps → Update** and checks the change on the phone. Update the Slate in `docs/WORKLOG.md` with what still needs a phone check.

If Scores isn't offered as an update (it was first installed from a file), install it once from the source: **SideStore → Browse → Scores → Free**. It has the same bundle ID, so it replaces the file-installed copy.

## Player overview data

Both ESPN clients omit season splits with absent or empty stats arrays before returning athlete overviews. This keeps seasons with no recorded stats out of the overview tables and headline selection. The Rocky Beers fixture in `tests/fixtures/` locks down the missing-2022-stats case on both platforms.
