# Scores

A minimal, dark ESPN alternative for **NFL**, **college football (FBS)**, and **NBA**: live scores, game detail (box score, play-by-play, win probability, odds), standings, teams, players, and news.

Live at **https://scores.blasingame.dev**.

- Web: Vite + React + TypeScript + Tailwind v4, TanStack Query, React Router
- iOS: a native [Expo](https://expo.dev) / React Native app (`mobile/`) with an iOS 26 Liquid Glass tab bar and native menus, plus a Fantasy tab for Sleeper fantasy football. The older Capacitor wrapper of the web build (`ios/`) is superseded.
- Data: ESPN's public, unofficial JSON endpoints. On the web, `site.api.espn.com` goes through an edge-caching Worker (`worker/index.ts`, `/api/espn/site/*`); athletes and search, plus everything in the iOS app, call ESPN directly. Reference: [pseudo-r/Public-ESPN-API](https://github.com/pseudo-r/Public-ESPN-API). Not affiliated with ESPN.

Website navigation now matches the native app: Scores, Fantasy, Picks, Search and Settings. [Picks and website guide](docs/guides/picks.md) covers Following, browser preferences, Sleeper and the read-only Tim feed.

## Develop

```sh
pnpm install
pnpm dev          # http://localhost:5173
pnpm build        # outputs dist/
```

Release checklist for website-only, iOS-only, or combined work: [Releases](docs/guides/releases.md). iOS changes require a new versioned and dated IPA in iCloud Drive → Dev/ios.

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

Unsigned IPA for SideStore (same bundle ID as the Capacitor build, so it replaces it):

```sh
cd mobile/ios
xcodebuild -workspace Scores.xcworkspace -scheme Scores -configuration Release -sdk iphoneos \
  -destination 'generic/platform=iOS' -archivePath build/Scores.xcarchive archive CODE_SIGNING_ALLOWED=NO
rm -rf build/Payload build/Scores.ipa
mkdir -p build/Payload && cp -R build/Scores.xcarchive/Products/Applications/Scores.app build/Payload/
(cd build && COPYFILE_DISABLE=1 zip -qr Scores.ipa Payload -x '*/._*' '*/.DS_Store')
```

Then install `mobile/ios/build/Scores.ipa` through SideStore as described below.

See [iOS sideloading options](docs/IOS_SIDELOADING.md) for the current SideStore setup, ArcticSign paid certificates, LiveContainer, and the trade-offs for Scores.

## iOS app: Capacitor (legacy; free Apple account, no $99 program)

1. `pnpm ios` builds the web app (`--mode capacitor`, without the Cloudflare plugin), syncs it into `ios/`, and opens Xcode.
2. In Xcode → **App** target → **Signing & Capabilities**, choose your Personal Team. If the bundle ID `dev.blasingame.scores` is taken, change it to something unique.
3. Plug in your iPhone, select it as the run destination, and press Run. On the phone, trust the developer profile in **Settings → General → VPN & Device Management**.

Free provisioning expires after 7 days. To avoid re-plugging every week, use **SideStore**:

1. Archive an unsigned `.ipa`:
   ```sh
   pnpm exec tsc -b
   pnpm sync
   cd ios/App && xcodebuild -project App.xcodeproj -scheme App -configuration Release \
     -sdk iphoneos -archivePath build/Scores.xcarchive archive CODE_SIGNING_ALLOWED=NO
   rm -rf build/Payload
   rm -f build/Scores.ipa
   mkdir -p build/Payload && cp -R build/Scores.xcarchive/Products/Applications/App.app build/Payload/
   (cd build && COPYFILE_DISABLE=1 zip -qr Scores.ipa Payload -x '*/._*' '*/.DS_Store')
   unzip -t build/Scores.ipa
   ```
   Use plain `zip`, not `ditto -c -k --keepParent`: the latter added AppleDouble metadata, including `Payload/._App.app`, to our first IPA. SideStore rejected that package with **"The app is in an invalid format."** Repacking without those entries installed successfully. Start with a fresh ZIP each time so old entries cannot survive an update.
2. For first-time SideStore setup, follow the [official guide](https://docs.sidestore.io/docs/installation/install): install [iloader](https://iloader.app/) on the Mac, sign in, select the phone's **USB** connection, and install **SideStore (Stable)**. Trust the developer profile on the phone and enable Developer Mode if required. Install [LocalDevVPN](https://apps.apple.com/app/localdevvpn/id6755608044), connect it, then sign into SideStore with the same Apple Account. Under **My Apps**, tap SideStore's remaining-days counter to complete its first refresh.
3. AirDrop or Files-share `ios/App/build/Scores.ipa` to the phone. In **SideStore → My Apps → +**, select the IPA. SideStore signs it with your Apple Account. Keep LocalDevVPN connected during installs and refreshes; refresh before the 7-day expiry. Free accounts get 3 active sideloaded apps, including SideStore.

   With a paired USB device, the Mac can also copy the IPA directly into SideStore's Documents folder. Discover the actual SideStore bundle identifier (signing adds a team suffix), then substitute it and the device identifier below:
   ```sh
   xcrun devicectl list devices
   xcrun devicectl device info apps --device '<device-id>' --include-all-apps --search SideStore
   xcrun devicectl device copy to --device '<device-id>' \
     --source ios/App/build/Scores.ipa --destination Documents/Scores.ipa \
     --domain-type appDataContainer --domain-identifier '<installed-sidestore-bundle-id>'
   ```
   Select **On My iPhone → SideStore → Scores.ipa** in SideStore's file picker.

### Setup troubleshooting (verified 2026-10-27)

- **iloader: `Failed to fetch DeviceName: this request was prohibited`**: this occurred during discovery, but the phone remained selectable over USB and installation succeeded. Dismiss the error, keep the phone unlocked, verify Finder sees it, and select the USB entry. The specific failing connection was not identified; do not assume the Apple Account is at fault.
- **iloader: Apple Account locked (`-20209`)**: unlock through [Apple](https://iforgot.apple.com/), verify the current password works at Apple's account site, restart iloader, re-enter the current password, and retry once. This resolved our login. Stop repeated attempts if the lock returns.
- **SideStore phone login: `-80045`, while iloader login works**: the successful sequence was **Settings → User Customizations → On-Device Anisette off**, then **Anisette Servers → Jkcoxson (Mac)** (`https://mac-ani.jkcoxson.com/`) with automatic rotation off. Force-quit and reopen SideStore, keep LocalDevVPN connected, and retry login. This is a [community workaround](https://github.com/SideStore/SideStore/issues/1652), not a guaranteed fix for every build. No pairing-file reset or reinstall was needed.

Web changes and native Expo changes ship independently. Follow the [release checklist](docs/guides/releases.md) for the platforms affected; Expo releases use `mobile/`, not the legacy Capacitor sync command.
