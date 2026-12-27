#!/usr/bin/env bash
# Usage: publish-ipa.sh [build|publish]   (no argument: both)
# Releases run this on the owner's Mac. The backup, .github/workflows/ios-release.yml, calls the two steps separately
# so the build never sees the publishing secrets.
# Builds the unsigned Scores IPA and publishes it to proj's SideStore source, where SideStore offers it as an update.
# The source and its deploy belong to proj (ios/scripts/publish-to-source.sh, proj ADR 0102); set PROJ_REPO if proj
# isn't checked out at ~/DEV/github/proj. Needs Xcode, CocoaPods, mobile/node_modules and the cf CLI signed in.
# SideStore offers an update only when expo.version (major.minor.patch) goes up, so bump it in app.json first.
# Publishes only a clean checkout of the latest origin/main; set SCORES_PUBLISH_ANY=1 to publish something else.
# On the Mac it runs through mac-throttle (timblazing/skills, linked by its install.sh): half the cores, one build at
# a time. MAC_THROTTLE_OFF=1 runs it at full speed; XCODE_JOBS changes the number of parallel build jobs.
# Repeat JS-only releases skip expo prebuild and reuse ios/build/DerivedData when native inputs haven't changed;
# set SCORES_CLEAN_BUILD=1 to force a clean prebuild and full compile.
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

native_fingerprint() {
  node -e '
    const crypto = require("crypto");
    const fs = require("fs");
    const path = require("path");
    const mobile = process.argv[1];
    const xcodeVer = process.argv[2];
    const hash = crypto.createHash("sha256");
    const add = (label, data) => { hash.update(label + "\0"); hash.update(data); hash.update("\0"); };
    const addFile = (rel) => {
      const full = path.join(mobile, rel);
      if (fs.existsSync(full)) add("file:" + rel, fs.readFileSync(full));
    };
    const addDir = (rel) => {
      const root = path.join(mobile, rel);
      if (!fs.existsSync(root)) return;
      const walk = (dir) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) walk(full);
          else if (entry.isFile()) add("file:" + path.relative(mobile, full), fs.readFileSync(full));
        }
      };
      walk(root);
    };

    add("xcode", xcodeVer);
    const app = JSON.parse(fs.readFileSync(path.join(mobile, "app.json"), "utf8"));
    if (app.expo) {
      delete app.expo.version;
      if (app.expo.ios) delete app.expo.ios.buildNumber;
    }
    add("app.json", JSON.stringify(app));
    addFile("package.json");
    addFile("package-lock.json");
    for (const name of fs.readdirSync(mobile).sort()) {
      if (/^app\.config\./.test(name)) addFile(name);
    }
    addDir("assets");
    addDir("plugins");
    console.log(hash.digest("hex"));
  ' "$mobile" "$(xcodebuild -version)"
}

if [[ "$step" != publish ]]; then
  cd "$mobile"
  read -r version build_number < <(node -e '
    const app = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
    const v = app.expo?.version ?? "";
    const b = app.expo?.ios?.buildNumber ?? "";
    if (!v || !b) { console.error("Missing expo.version or expo.ios.buildNumber in app.json"); process.exit(1); }
    console.log(v, b);
  ' "$mobile/app.json")

  fingerprint="$(native_fingerprint)"
  fingerprint_file="$mobile/ios/.native-fingerprint"
  info_plist="$mobile/ios/Scores/Info.plist"
  derived="$build/DerivedData"

  if [[ "${SCORES_CLEAN_BUILD:-}" != 1 && -d "$mobile/ios/Scores.xcworkspace" && -f "$info_plist" && -f "$fingerprint_file" && "$(cat "$fingerprint_file")" == "$fingerprint" ]]; then
    echo "Skipping expo prebuild (native inputs unchanged); updating Info.plist to $version ($build_number)."
    /usr/libexec/PlistBuddy \
      -c "Set :CFBundleShortVersionString $version" \
      -c "Set :CFBundleVersion $build_number" \
      "$info_plist"
  else
    echo "Running expo prebuild (native inputs changed or clean build requested)..."
    rm -rf "$mobile/ios"
    npx expo prebuild -p ios
    printf '%s\n' "$fingerprint" > "$fingerprint_file"
  fi

  rm -rf "$build/Payload" "$build/Scores.ipa"
  (cd ios && xcodebuild -workspace Scores.xcworkspace -scheme Scores -configuration Release -sdk iphoneos -jobs "${XCODE_JOBS:-4}" \
    -destination 'generic/platform=iOS' -derivedDataPath "$derived" \
    DEPLOYMENT_POSTPROCESSING=YES STRIP_INSTALLED_PRODUCT=YES CODE_SIGNING_ALLOWED=NO build -quiet)

  app="$derived/Build/Products/Release-iphoneos/Scores.app"
  built_version="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' "$app/Info.plist")"
  built_build="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleVersion' "$app/Info.plist")"
  if [[ "$built_version" != "$version" || "$built_build" != "$build_number" ]]; then
    echo "Built app version ($built_version/$built_build) doesn't match app.json ($version/$build_number)." >&2
    exit 1
  fi
  if [[ -f "$app/EXConstants.bundle/app.config" ]]; then
    node -e '
      const cfg = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
      if (cfg.version !== process.argv[2] || String(cfg.ios?.buildNumber ?? "") !== process.argv[3]) {
        console.error(`EXConstants app.config (${cfg.version}/${cfg.ios?.buildNumber}) does not match app.json (${process.argv[2]}/${process.argv[3]}).`);
        process.exit(1);
      }
    ' "$app/EXConstants.bundle/app.config" "$version" "$build_number"
  fi

  mkdir -p "$build/Payload"
  cp -R "$app" "$build/Payload/"
  # Plain zip, never ditto: AppleDouble entries (._Scores.app) make SideStore reject the IPA as "an invalid format".
  (cd "$build" && COPYFILE_DISABLE=1 zip -qr Scores.ipa Payload -x '*/._*' '*/.DS_Store')
  unzip -tq "$build/Scores.ipa"
fi
[[ "$step" == build ]] && exit 0

"$publish" "$build/Scores.ipa" "$mobile/assets/icon.png" \
  Scores "NFL, college and NBA scores" "Live scores, Gamecast and fantasy from ESPN and Sleeper."
