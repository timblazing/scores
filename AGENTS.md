# Agent instructions

Read `README.md` for the website and its build commands, and `docs/guides/ios.md` for the Expo app in `mobile/` (develop, simulator, shipping). Before releasing website-only, iOS-only, or combined changes, follow `docs/guides/releases.md`. Any iOS change ships by bumping the version and, after merge, running `mobile/scripts/publish-ipa.sh` on the owner's Mac (GitHub is the backup), which publishes to proj's SideStore source; the owner taps Update in SideStore. For work in `mobile/`, also read `mobile/AGENTS.md`. UI work follows `DESIGN.md`, the Sky system. It isn't built yet (issue #62): until it is, a small fix to a live screen matches the code around it. Design system canvas: https://doop.design/c/DSaFvbemQ0 (the previous one, https://doop.design/c/QxslUxzSDu, is an archive); mockups: `docs/mockups/sky/`. Change the system on the canvas and in `docs/mockups/sky/` first, then sync `DESIGN.md`, `src/index.css`, `src/components/ui.tsx` and `mobile/src/theme.ts` to match.

When the owner asks where things left off or what's on the slate, answer from the **Slate** section at the top of `docs/WORKLOG.md`. Update that section at the end of every session.

## Simulators

Don't boot or open an iOS Simulator (T3 Device panel, `simctl`, `expo run:ios`, simulator `xcodebuild`) unless the owner approves it in the current conversation; it uses too much CPU and memory. Verify with typecheck and lint, and leave device checks to the owner, who tests on the phone with an IPA (`docs/guides/ios.md`). When a simulator is approved, use T3's Device panel as described in `mobile/AGENTS.md`, and shut it down when done.
