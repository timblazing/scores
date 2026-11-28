# Releases

Choose the affected platforms from the changed code and the owner's request. Changes in `src/` affect the website; `mobile/` affects the native app; shared behavior fixes may require both. State the choice in the PR.

| Scope | Required delivery |
| --- | --- |
| Website only | `pnpm install --frozen-lockfile`, `pnpm build`, then `pnpm run deploy` when deployment is authorized. Check the affected production route. |
| iOS only | Native checks, fresh Release archive, validate IPA, copy to iCloud below. |
| Both | Complete both deliveries. A website deployment does not update the installed Expo app. |

## iOS delivery

Run on the Mac with Xcode. Do not boot a simulator. Before building, update `expo.version` for the release and increment `expo.ios.buildNumber` in `mobile/app.json`. Install with `npm ci` in `mobile/`; run `npm run typecheck`, `npm run lint`, `node tests/scoresFeed.cjs`, and from the root `node tests/playerOverview.cjs` (uses mobile's TypeScript).

From `mobile/`, generate/synchronize native configuration and pods with `npx expo prebuild -p ios`. Build the current checkout, including its JS bundle:

```sh
cd ios
xcodebuild -workspace Scores.xcworkspace -scheme Scores -configuration Release -sdk iphoneos \
  -destination 'generic/platform=iOS' -archivePath build/Scores.xcarchive archive CODE_SIGNING_ALLOWED=NO
```

Continue only after `ARCHIVE SUCCEEDED`. From `mobile/ios/`, package a fresh single-app Payload and copy to **iCloud Drive → Dev/ios**:

```sh
set -eu
release_version=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' build/Scores.xcarchive/Products/Applications/Scores.app/Info.plist)
release_build=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleVersion' build/Scores.xcarchive/Products/Applications/Scores.app/Info.plist)
release_date=$(date +%Y-%m-%d)
release_name="Scores-${release_version}-build${release_build}-${release_date}.ipa"
release_dest="$HOME/Library/Mobile Documents/com~apple~CloudDocs/Dev/ios"
release_stage=$(mktemp -d)
mkdir -p "$release_stage/Payload"
cp -R build/Scores.xcarchive/Products/Applications/Scores.app "$release_stage/Payload/"
(cd "$release_stage" && COPYFILE_DISABLE=1 zip -qr "$release_name" Payload -x '*/._*' '*/.DS_Store')
unzip -t "$release_stage/$release_name"
# Verify bundle ID dev.blasingame.scores, version/build above, and no AppleDouble entries.
unzip -Z1 "$release_stage/$release_name" | rg '(^|/)(\._|__MACOSX|\.DS_Store)' && exit 1
mkdir -p "$release_dest"
test ! -e "$release_dest/$release_name"
cp "$release_stage/$release_name" "$release_dest/$release_name"
cmp "$release_stage/$release_name" "$release_dest/$release_name"
shasum -a 256 "$release_dest/$release_name"
rm -rf "$release_stage"
```

Keep older releases. Use a new build number if the same filename already exists. Report the full destination, version/build and SHA-256. A local copy confirms handoff to the iCloud Drive folder; it does not prove remote iCloud synchronization or phone installation. The owner installs via SideStore and checks tapping the affected player on the phone. Update the Slate in `docs/WORKLOG.md` with delivery and remaining phone checks.

## Player overview data

Both ESPN clients omit season splits with absent or empty stats arrays before returning athlete overviews. This keeps seasons with no recorded stats out of the overview tables and headline selection. The Rocky Beers fixture in `tests/fixtures/` locks down the missing-2022-stats case on both platforms.
