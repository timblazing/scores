#!/usr/bin/env bash
# Usage: publish-ipa.sh [build|publish]   (no argument: both)
# Releases normally run on GitHub (.github/workflows/ios-release.yml), which calls the two steps separately so the
# build never sees the publishing secrets. Running it on the Mac is the fallback.
# Builds the unsigned Scores IPA and publishes it to proj's SideStore source, where SideStore offers it as an update.
# The source and its deploy belong to proj (ios/scripts/publish-to-source.sh, proj ADR 0102); set PROJ_REPO if proj
# isn't checked out at ~/DEV/github/proj. Needs Xcode, CocoaPods, mobile/node_modules and the cf CLI signed in.
# SideStore offers an update only when expo.version (major.minor.patch) goes up, so bump it in app.json first.
# Publishes only a clean checkout of the latest origin/main; set SCORES_PUBLISH_ANY=1 to publish something else.
# On the Mac it runs through mac-throttle (timblazing/skills, linked by its install.sh): background priority, one build
# at a time. MAC_THROTTLE_OFF=1 runs it at full speed; XCODE_JOBS changes the number of parallel build jobs (4).
set -euo pipefail
if [[ -z "${MAC_THROTTLED:-}${MAC_THROTTLE_OFF:-}${CI:-}" ]]; then
  throttle="$HOME/.local/bin/mac-throttle"
  [[ -x "$throttle" ]] || { echo "No $throttle. Pull timblazing/skills and run its install.sh, or set MAC_THROTTLE_OFF=1." >&2; exit 1; }
  exec "$throttle" "$0" "$@"
fi
step="${1:-all}"
[[ "$step" =~ ^(all|build|publish)$ ]] || { echo "Usage: $0 [build|publish]" >&2; exit 2; }
mobile="$(cd "$(dirname "$0")/.." && pwd)"
build="$mobile/ios/build"
proj="${PROJ_REPO:-$HOME/DEV/github/proj}"
publish="$proj/ios/scripts/publish-to-source.sh"
[[ "$step" == build || -x "$publish" ]] || { echo "No $publish. Check out proj or set PROJ_REPO." >&2; exit 1; }

if [[ "${SCORES_PUBLISH_ANY:-}" != 1 ]]; then
  git -C "$mobile" fetch --quiet origin main
  if [[ "$(git -C "$mobile" rev-parse HEAD)" != "$(git -C "$mobile" rev-parse origin/main)" ]]; then
    echo "HEAD isn't origin/main. Publish from an up-to-date main after merging, or set SCORES_PUBLISH_ANY=1." >&2
    exit 1
  fi
  if [[ -n "$(git -C "$mobile" status --porcelain --untracked-files=all -- "$mobile" ':!ios')" ]]; then
    echo "mobile/ has uncommitted changes. Commit them, or set SCORES_PUBLISH_ANY=1." >&2
    exit 1
  fi
fi

if [[ "$step" != publish ]]; then
  cd "$mobile"
  npx expo prebuild -p ios
  rm -rf "$build/Scores.xcarchive" "$build/Payload" "$build/Scores.ipa"
  (cd ios && xcodebuild -workspace Scores.xcworkspace -scheme Scores -configuration Release -sdk iphoneos -jobs "${XCODE_JOBS:-4}" \
    -destination 'generic/platform=iOS' -archivePath "$build/Scores.xcarchive" archive CODE_SIGNING_ALLOWED=NO -quiet)

  mkdir -p "$build/Payload"
  cp -R "$build/Scores.xcarchive/Products/Applications/Scores.app" "$build/Payload/"
  # Plain zip, never ditto: AppleDouble entries (._Scores.app) make SideStore reject the IPA as "an invalid format".
  (cd "$build" && COPYFILE_DISABLE=1 zip -qr Scores.ipa Payload -x '*/._*' '*/.DS_Store')
  unzip -tq "$build/Scores.ipa"
fi
[[ "$step" == build ]] && exit 0

"$publish" "$build/Scores.ipa" "$mobile/assets/icon.png" \
  Scores "NFL, college and NBA scores" "Live scores, Gamecast and fantasy from ESPN and Sleeper."
