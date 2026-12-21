# Scores

A minimal, dark ESPN alternative for **NFL**, **college football (FBS)**, and **NBA**: live scores, game detail (box score, play-by-play, win probability, odds), standings, teams, players, and news.

Live at **https://scores.blasingame.dev**.

- Web: Vite + React + TypeScript + Tailwind v4, TanStack Query, React Router
- iOS: a native [Expo](https://expo.dev) / React Native app (`mobile/`) with an iOS 26 Liquid Glass tab bar and native menus, plus a Fantasy tab for Sleeper fantasy football.
- Data: ESPN's public, unofficial JSON endpoints. On the web, `site.api.espn.com` goes through an edge-caching Worker (`worker/index.ts`, `/api/espn/site/*`); athletes and search, plus everything in the iOS app, call ESPN directly. Both clients share the ESPN client and score feed in `shared/`. Reference: [pseudo-r/Public-ESPN-API](https://github.com/pseudo-r/Public-ESPN-API). Not affiliated with ESPN.

The website's top bar has one menu per sport (NFL, CFB, NBA), each with Scores, Schedule, Standings, Stats and Teams at `/:league/:section`. The Scores logo goes home: today's games for the leagues you follow. Fantasy, Picks and News are iOS-only. UI work follows [DESIGN.md](DESIGN.md).

## Develop

```sh
pnpm install
pnpm dev          # http://localhost:5173
pnpm build        # outputs .cloudflare/output
node tests/scoresFeed.cjs && node tests/playerOverview.cjs && node tests/picks.cjs   # need mobile/node_modules
```

Release checklist for website-only, iOS-only, or combined work: [Releases](docs/guides/releases.md). iOS changes ship through proj's SideStore source: bump the version, merge, run `mobile/scripts/publish-ipa.sh`, then tap Update in SideStore.

## Deploy (Cloudflare Workers static assets)

```sh
pnpm run deploy   # tsc + `cf deploy` → Worker "scores" on scores.blasingame.dev
```

Config lives in `cloudflare.config.ts`: the ESPN cache Worker runs only for `/api/*`; everything else is static assets with SPA fallback on the custom domain.

## iOS app: Expo (`mobile/`)

Expo SDK 58, Expo Router native tabs (Scores, Fantasy, Picks, Search, Settings), SwiftUI controls from `@expo/ui`. Scores is one page of today's and upcoming games for the leagues you follow. Section titles sit inside the cards; each card starts with three games and expands with See more / See less. All five labeled tabs share one native Liquid Glass bar, and Picks shows Tim’s active tickets and settled history; the first launch shows onboarding (leagues, teams to follow, Sleeper username). `mobile/ios/` is generated (Continuous Native Generation) and ignored by Git; configure native settings in `mobile/app.json`.

```sh
cd mobile
npm install
npx expo prebuild -p ios      # only when mobile/ios is missing or app.json/plugins changed
npx tsc --noEmit && npx expo lint
npx expo run:ios              # dev build on the simulator
```

### API keys (Fantasy data)

The Fantasy tab's sportsbook lines (PropLine) and full player pages (RosterAudit) need free API keys. Copy `mobile/.env.example` to `mobile/.env.local` (ignored by Git) and fill in `EXPO_PUBLIC_PROPLINE_KEY` and `EXPO_PUBLIC_ROSTERAUDIT_KEY`. Expo inlines them into the JS bundle at build time, so rebuild after changing them. Without a key, the features that need it are hidden; values, league history and power rankings work keyless. Details in [docs/FANTASY_DATA_APIS.md](docs/FANTASY_DATA_APIS.md).

### Testing in the simulator

Agents boot a simulator only with the owner's approval (see `AGENTS.md`); the owner normally tests on the phone with the IPA below.

Match the owner's phone: an iPhone 16 Pro on the newest iOS (currently the iOS 27.2 release candidate).

- **Preferred:** "iPhone 16 Pro" on **iOS 27.0**, UDID `0C0222EF-2E18-4D96-A500-32050E170333`. Xcode 27.1's iOS 27.1 runtime only supports the iPhone Duo, so 27.0 is the newest runtime for an iPhone 16 Pro. When Xcode ships a newer runtime that supports it (`xcodebuild -downloadPlatform iOS`), create a fresh one with `xcrun simctl create "iPhone 16 Pro" com.apple.CoreSimulator.SimDeviceType.iPhone-16-Pro <runtime id>` and update this UDID.
- **T3 Code's Device panel** lists one simulator per model and didn't show this one in the session it was created; it listed the stock iPhone 16 Pro on iOS 18.3 instead. Leave that one alone: it holds another of the owner's apps, and iOS 18 lacks Liquid Glass. If the panel still doesn't offer the iOS 27 iPhone 16 Pro, use the **iPhone 18 Pro (iOS 27.0)** (`87CE0F80-982E-4EC3-B15A-5977E04D8450`), which has the same 402 pt width, or the iPhone 17 Pro (iOS 26.2).

A Release build runs the embedded JS bundle, so Metro isn't needed:

```sh
cd mobile/ios
xcodebuild -workspace Scores.xcworkspace -scheme Scores -configuration Release -sdk iphonesimulator \
  -destination 'id=0C0222EF-2E18-4D96-A500-32050E170333' -derivedDataPath ../build/sim build -quiet
# app: mobile/build/sim/Build/Products/Release-iphonesimulator/Scores.app (bundle ID dev.blasingame.scores)
```

In T3 Code, use the built-in **Device panel** so the owner can watch and interact: call `device_list`, then `device_open` with the chosen `hostId` and `deviceId`. Use the returned device-bound `agent-device` command to launch and interact, and `device_screenshot` to inspect the screen. Builds and installs may use CLI tools; do not launch, tap or capture through `simctl`/`idb`. See `mobile/AGENTS.md` for agent-device gotchas.

Ship to the phone through proj's SideStore source, which the phone already has in **SideStore → Sources**:

```sh
mobile/scripts/publish-ipa.sh
```

It builds the unsigned IPA (`mobile/ios/build/Scores.ipa`) and publishes it with proj's `ios/scripts/publish-to-source.sh` (proj checked out at `~/DEV/github/proj`, or set `PROJ_REPO`; needs the `cf` CLI signed in). Then **SideStore → My Apps → Update**. Details: [Releases](docs/guides/releases.md).

See [iOS sideloading options](docs/IOS_SIDELOADING.md) for the current SideStore setup, ArcticSign paid certificates, LiveContainer, and the trade-offs for Scores.

## SideStore first-time setup

For first-time SideStore setup, follow the [official guide](https://docs.sidestore.io/docs/installation/install): install [iloader](https://iloader.app/) on the Mac, sign in, select the phone's **USB** connection, and install **SideStore (Stable)**. Trust the developer profile on the phone and enable Developer Mode if required. Install [LocalDevVPN](https://apps.apple.com/app/localdevvpn/id6755608044), connect it, then sign into SideStore with the same Apple Account. Under **My Apps**, tap SideStore's remaining-days counter to complete its first refresh. Then add the TimBlazing source in **SideStore → Sources** and install Scores from it.

### Setup troubleshooting (verified 2026-10-27)

- **iloader: `Failed to fetch DeviceName: this request was prohibited`**: this occurred during discovery, but the phone remained selectable over USB and installation succeeded. Dismiss the error, keep the phone unlocked, verify Finder sees it, and select the USB entry. The specific failing connection was not identified; do not assume the Apple Account is at fault.
- **iloader: Apple Account locked (`-20209`)**: unlock through [Apple](https://iforgot.apple.com/), verify the current password works at Apple's account site, restart iloader, re-enter the current password, and retry once. This resolved our login. Stop repeated attempts if the lock returns.
- **SideStore phone login: `-80045`, while iloader login works**: the successful sequence was **Settings → User Customizations → On-Device Anisette off**, then **Anisette Servers → Jkcoxson (Mac)** (`https://mac-ani.jkcoxson.com/`) with automatic rotation off. Force-quit and reopen SideStore, keep LocalDevVPN connected, and retry login. This is a [community workaround](https://github.com/SideStore/SideStore/issues/1652), not a guaranteed fix for every build. No pairing-file reset or reinstall was needed.

Web changes and native Expo changes ship independently. Follow the [release checklist](docs/guides/releases.md) for the platforms affected; Expo releases use `mobile/`. CI (`.github/workflows/ci.yml`) runs the website build, native typecheck and lint, and `tests/*.cjs` on every PR.
