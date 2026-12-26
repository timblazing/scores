# Scores for iOS

Expo/React Native app, iPhone only. Expo Router; routes live in `src/app/`, everything else outside it.

## Shared code

`src/lib/espn.ts`, `football.ts`, `format.ts` and `scoresFeed.ts` re-export `../shared/` at the repo root, which the website uses too (`metro.config.js` adds it to Metro's watch folders). Change ESPN parsing and the score feed there, keep it free of React Native and browser imports, and check both clients: `pnpm build` at the root plus the native typecheck.

## Expo docs

Expo and React Native rename and remove APIs between SDK releases. Before using an API this app doesn't already use, read the docs for the SDK version in `package.json`: `https://docs.expo.dev/versions/v<major>.0.0/` (index of everything else: https://docs.expo.dev/llms.txt).

## Commands

```bash
npm run lint                # lint
npx tsc --noEmit            # typecheck
npx expo install <package>  # add a package at the version this SDK supports
npx expo-doctor             # diagnose dependency and config problems
```

Run lint and typecheck before calling a task done. `ios/` is generated: configure native behaviour in `app.json` and config plugins, never by hand.

`<Link asChild>` drops a child `Pressable`'s function `style` (`style={({ pressed }) => ...}`). Put the layout on a plain `View` inside the `Pressable`.

## Checking layout without a simulator

Look at a screen this way first; it needs no approval. From `mobile/`, `npm run preview` bundles the app's real screens for the browser once, then serves them at http://localhost:8099 (`npm run preview 8100` for another port). Run it again after a change, and stop it when done. Take screenshots with `ui-check` at 393×852 (ESPN refuses headless Chrome, so set `AGENT_BROWSER_USER_AGENT` to a normal Chrome one); screens have the same paths as in `src/app/` (`/game/nfl/<id>`, `/settings`).

It opens on the first-run screen. To skip that and follow a team, run this in the page and reload:

```js
localStorage.setItem('scores.settings.v1', JSON.stringify({ onboarded: true }))
localStorage.setItem('scores.favorites.v1', JSON.stringify([{ league: 'nfl', id: '8', abbr: 'DET', name: 'Lions' }]))
```

- Good for layout, wrapping, colours and live data. Not for the glass tab bar (a plain one sits at the top), the league menu (it doesn't open), SF Symbols (outlined squares), safe areas, haptics, scrolling feel or iOS text rendering: those need the phone.
- Picks shows its error screen, because its server doesn't accept requests from a browser.
- The browser stand-ins for iOS-only modules are in `preview/stand-ins/`. If a new one breaks the preview, add it to `preview/metro.config.js`. The iOS build never uses that folder.

## Testing on the simulator

Only with the owner's approval in the current conversation (root `AGENTS.md` → "Simulators"). By default, verify with typecheck and lint and let the owner test on the phone.

- Build and device setup: `docs/guides/ios.md` → "Testing in the simulator". Use the iPhone 16 Pro on iOS 27 (or that guide's fallback if the Device panel doesn't list it); the owner's phone is an iPhone 16 Pro on the latest iOS 27 release.
- In T3 Code, use the Device panel: `device_list`, `device_open` with host/device IDs, the returned `agent-device` command for launch/input/capture, and `device_screenshot` for inspection. CLI builds and installs are allowed; launch/input/capture must stay in the panel so the owner can watch and interact.
- `agent-device snapshot -i` can lag after typing into the native search bar: it showed the previous query's results while the screen had the new ones. Confirm results with `device_screenshot` before calling something a bug.
- `@eN` refs go stale when the screen changes. Re-snapshot before each `press`/`fill`; a stale ref once tapped a search result and navigated away.
- Coordinates are in points (402×874). `device_screenshot` images are 3× pixels, so divide by 3, or by about 2.29 for the 920 px-wide preview.
- Swipe-back: `agent-device swipe 2 400 330 400 --pause-ms 300`. The native league menu opens with a plain `press` on the header popup button.
- The simulator can't show how scrolling feels, the Dynamic Island area, push or live-game timing; ask the owner to check those on the phone. Changes reach the phone when `scripts/publish-ipa.sh` publishes a new version to proj's SideStore source and the owner taps Update (`docs/guides/releases.md`).

## Design work with the owner

When the owner asks to compare design options as simulator screenshots (ask before booting a simulator):

1. Build each option (a branch, or a temporary toggle in code), install it on the simulator as `docs/guides/ios.md` describes, and take the same screen in each with `agent-device screenshot <abs path> --pixel-density 3`.
2. Show them side by side in chat (`html_preview` + `html_render` in T3 Code), labeled A / B / C, with a line per option on what differs.
3. Let the owner pick, then build only the chosen option properly and remove the rest. Keep the screenshots out of Git unless they're for a PR (`ui-evidence`).

Keep it to a few options per question, and cover both the Home scores list and one detail page when a change affects both.
