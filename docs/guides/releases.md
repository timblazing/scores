# Releases

Choose the affected platforms from the changed code and the owner's request. Changes in `src/` affect the website; `mobile/` affects the native app; shared behavior fixes may require both. State the choice in the PR.

| Scope | Required delivery |
| --- | --- |
| Website only | Merge to `main`: CI's `deploy` job runs `pnpm run deploy` after the checks pass (needs the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repo secrets). Check the affected production route. A merge that can't change the website (documents, tests or `mobile/` only) skips the deploy, as long as the last one succeeded; `.github/scripts/ci-scope.sh` decides, by comparing with the live commit. To deploy by hand, run `pnpm run deploy` from an up-to-date `main`. `cloudflare.config.ts` runs the ESPN cache Worker only for `/api/*`; everything else is static assets with SPA fallback on scores.blasingame.dev. |
| iOS only | Native checks, bump the version, merge, publish to the SideStore source below. |
| Both | Complete both deliveries. A website deployment does not update the installed Expo app. |

## iOS delivery

Builds reach the phone through proj's SideStore source, which the owner has added in SideStore; it lists only Scores since proj was taken out on 2026-12-20 ([proj ADR 0102](https://github.com/timblazing/proj/blob/main/docs/decisions/0102-sidestore-source-many-apps.md)). Running proj's own `ios/scripts/publish-ipa.sh` would add proj back. The owner's Mac builds and publishes it. Do not boot a simulator.

1. In the PR, bump `expo.version` in `mobile/app.json` and increment `expo.ios.buildNumber`. SideStore offers an update only when the version (major.minor.patch) goes up; a build number alone doesn't show.
2. Install with `npm ci` in `mobile/`; run `npm run typecheck` and `npm run lint`, and from the root `pnpm test`. CI runs the same checks on every PR.
3. After merging, publish once on the owner's Mac. From another machine, delegate this step to the Mac:

   ```sh
   cd ~/DEV/github/scores-publish-1.4.3            # the release worktree, for every version
   git fetch origin && git checkout --detach origin/main
   (cd mobile && npm ci)                           # only when package-lock.json changed
   PROJ_REPO=~/DEV/github/proj-publish-scores mobile/scripts/publish-ipa.sh
   ```

   Always build in that worktree: for JS-only releases, `publish-ipa.sh` skips `expo prebuild`, updates `Info.plist` directly, and reuses `mobile/ios/build/DerivedData` via a stripped `xcodebuild build` (0 C/Swift compiles; 37 s vs ~18 min cold on GitHub's Macs). Any change to `package.json`, `package-lock.json`, native parts of `app.json`, `assets/`, `plugins/`, or the Xcode version automatically runs a clean `expo prebuild` and full compile (~5 min on the owner's Mac; `SCORES_CLEAN_BUILD=1` forces one). The script builds an unsigned Release IPA and hands it to proj's `ios/scripts/publish-to-source.sh`, which keeps any other app's entry, swaps in Scores and deploys. It loads the two `EXPO_PUBLIC_` keys from Infisical (`infisical login` once) and needs `~/.config/proj/sidestore-source-key`, proj's latest `main` at `PROJ_REPO` and the `cf` CLI signed in. It refuses anything but a clean, latest `origin/main` (`SCORES_PUBLISH_ANY=1` overrides). Run it unsandboxed: `xcodebuild` needs CoreSimulator services even for device builds.

   It runs itself through `mac-throttle` (from `timblazing/skills`): half the Mac's cores, one build at a time. A second build waits for the first; let it wait. `MAC_THROTTLE_OFF=1` removes the limit, only when the owner asks.

   **Backup, when the Mac isn't available:** `gh workflow run ios-release.yml -R timblazing/scores` (add `-f dry_run=true` to build without publishing). It takes about 16 minutes plus the wait for a machine, and GitHub sometimes has none free. Never run both. Its secrets are in the `ios-release` environment, which only `main` can use: `SIDESTORE_SOURCE_KEY`, `EXPO_PUBLIC_PROPLINE_KEY`, `EXPO_PUBLIC_ROSTERAUDIT_KEY`, and `PROJ_DEPLOY_KEY` (a read-only deploy key on proj). The Cloudflare token and account ID are the website deploy's repo secrets.
4. Report the version/build the script printed. The owner taps **SideStore → My Apps → Update** and checks the change on the phone. Update the Slate in `docs/WORKLOG.md` with what still needs a phone check.

If Scores isn't offered as an update (it was first installed from a file), install it once from the source: **SideStore → Browse → Scores → Free**. It has the same bundle ID, so it replaces the file-installed copy.

## Player overview data

Both ESPN clients omit season splits with absent or empty stats arrays before returning athlete overviews. This keeps seasons with no recorded stats out of the overview tables and headline selection. The Rocky Beers fixture in `tests/fixtures/` locks down the missing-2022-stats case on both platforms.
