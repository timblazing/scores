# Scores — work log

Running notes on what's built, why, and what's next. Read this before starting a new session.

## Slate — what's next

Keep this list current at the end of every session; session notes below are history. Last updated: Session 42, 2026-12-29.

**Session 42, Scores retired and archived (#100, 2026-12-29):** With day/week browsing, followed teams and game info shipped in Picks (`timblazing/picks#470`), Scores is retired. Removed Scores from `homelab-watch` on `anton` and updated `timblazing/home` docs, deleted the `scores` and `sidestore-source` Cloudflare Workers along with the `scores.blasingame.dev` custom domain and DNS record, removed `PROJ_DEPLOY_KEY` from `timblazing/proj`, cleared the `scores` Infisical secrets and repo/environment GitHub secrets, added the archived notice to `README.md`, and archived `timblazing/scores`. Remaining owner cleanup: uninstall Scores and remove the retired SideStore source on the iPhone, and remove `~/DEV/github/scores-publish-1.4.3` and `~/DEV/github/proj-publish-scores` on the Mac once it is back online.

**Session 41, one design system, and the website and app agree (2026-12-28):** The old Framer canvas is deleted. The Sky canvas now holds every view of the website (desktop and phone) and the app, rebuilt from the real screens with its components and tokens, plus the full type scale. Comparing them turned up differences, now fixed on both: tab names in sentence case, "4th 0:55" instead of "4Q", the page's own team first in a result ("L 35–39"), roster groups and positions in words, short column heads (LNG, IN20), one 50% dim level, row spacing and one-off sizes moved to tokens, plain point differences and clinch marks in the standings, and two columns at 1.5 to 1 before a game too. Shared wording lives in `shared/players.ts`. Pictures in `docs/mockups/sky/shots/` are not refreshed; the canvas is newer. **1.6.5 (build 20) is published to SideStore** (PR #101), from the Mac in 53 s.

**Still open:** a started game shows live odds with the closing line, injuries, last five games and division standings in the app, but only closing odds on the website. Proposed: live odds on both, the other three only before a game.

**Owner checks on the phone (1.6.5):**

- [ ] A game's four tabs read "Game, Box score, Play-by-play, Team stats" and fit.
- [ ] A player's game log shows a loss with their own team first ("L 35–39").
- [ ] The tab bar's labels are slightly smaller and still easy to read.

**Session 40, no line under the last row, everywhere (2026-12-27):** #87 did this for games, schedules and plays; now every other list on the website and in the app follows it: leaders, injuries, roster, news, facts, team stats, odds, search, Settings, and in the app fantasy lineups, history, picks and first run. The app's lists share one `Rows` component; the website's share `rowLine`. The rule in `DESIGN.md`, the mockups and the canvas now covers every list. **1.6.4 (build 19) is published to SideStore** (PR #97), from GitHub because the Mac was offline (20 min).

**Owner checks on the phone (1.6.4):**

- [ ] Fantasy matchup, standings and history, and Picks: lines only between rows. These need your accounts, so they weren't seen before shipping.
- [ ] Settings, Add teams: no line under the last row of logos. The list didn't load in the browser preview.

**Session 39, five things from ESPN's Gamecast (#76, 2026-12-26):** On the website too, except the last two, which are the app's own.

- **Leaders** show the position and the rest of the stat line under each name (#92).
- **A bowl's name** shows as Event in Game info (#91).
- **"First down" stays** in a play's short text when a declined penalty follows it (#91).
- **Tables that nearly fit** are tightened until they do, so Passing shows interceptions without scrolling sideways.
- **The pinned score** also shows the down and spot in live football, where there's room.
- **1.6.3 (build 18) carries all five to the phone and is published to SideStore** (PR #93), from GitHub because the Mac was offline. It was the backup's first real upload: it failed once on an old cf version, fixed in #94, and works now (17 min).

**Owner checks on the phone (1.6.3):** all passed on 2026-12-27. #76 is closed.

- [x] Scroll down in a live football game: the down and spot sit under the clock, clear of the back button and Share.
- [x] Box Score's Passing table fits, interceptions included.
- [x] Tapping a leader's number on either side opens the player.

**Session 38, Scores weak spots (#76, 2026-12-26):**

- **Timeouts show on live football game pages.** ESPN's game summary has none, so `getSummary` also asks for that one game's scoreboard (about 10 KB) and takes only the timeouts. If that fails or takes over a second, the page goes on without them. On the website when merged; the app gets it with the next iOS version.
- **The shot map's sides are right, nothing to flip.** ESPN's x above 25 is the shooter's right, facing the hoop. Four corner shots agree: Fred VanVleet and Jerami Grant (right) and Saddiq Bey (left) from this season's recaps, and Kawhi Leonard's Game 7 winner on 2019-05-12 (right). Compared with written accounts, not video.
- **No line under the last row** of a team's schedule, the last five games, the season series and the play lists (#87).
- **Long college names** turn into ESPN's abbreviation where they don't fit ("Mississippi St" → "MSST") in game lists, a team's schedule and the standings, instead of being cut off. The one-line schedule at tablet and small desktop widths cut the most. NFL and NBA names are as before; a few are still cut on a 320-wide phone's team schedule.
- **1.6.2 (build 17) carries all three to the phone and is published to SideStore** (PR #88). Only JavaScript changed, and the Mac skipped the full build as planned: 57 s, publishing included.

**Owner checks on the phone (1.6.2):** all passed on 2026-12-27. #76 is closed.

- [x] A live football game's page shows the timeout marks.
- [x] No line under the last row of a team's schedule or a game's lists.
- [x] A college name that doesn't fit shows as its abbreviation, without flickering. The iPhone may be too wide to need it.

**Session 37, iOS 1.6.1 (build 16, 2026-12-26):** 1.6.0 turned out to be published already, from b1bfdf6 (#74), before #75, #80 and #81 merged. 1.6.1 carries those three to the phone and is the first release through the new publish script, which did one full build (5 min 28 s on the Mac, publishing included). **1.6.1 is published to SideStore** (PR #83); the next JS-only release should skip the full build, which hasn't been seen on the Mac yet.

**Owner checks on the phone (1.6.1):** all passed on 2026-12-26, with the 1.6.0 and 1.5.0 ones below. #62 and #77 are closed.

- [x] Leave Picks or Fantasy for another tab for a minute, come back, and it catches up (#77).
- [x] Home lists NFL, NBA, then CFB, with lines only between stacked games.

**Session 36, faster repeat iOS builds (#77, 2026-12-26):** Tested skipping `expo prebuild` on GitHub's Macs (`test/ios-incremental`, now deleted): `xcodebuild archive` still recompiled all 588 C/Swift files (494 s), while a stripped `xcodebuild build` with persistent `DerivedData` and direct `Info.plist` version updates finished in **37 s** (down from 141 s prebuild + 929 s cold build) with 0 C/Swift compiles, identical stripped binary size, and updated `Info.plist` and `app.config` versions. Updated `mobile/scripts/publish-ipa.sh` to fingerprint native inputs (forcing a clean prebuild whenever dependencies, native `app.json` fields, assets, plugins, or Xcode change, and asserting the built version/build number before zipping) and updated `docs/guides/releases.md`. Still left in #77: checking Picks/Fantasy catch-up on the phone after the next iOS release (and confirming a website change deploys after #72, which #80/#81 already exercised on `main`).

**Session 35, game and matchup dividers (2026-12-26):** Hairlines in game and matchup sections now sit only between stacked rows — never after the last game in a section, and never under a single-row desktop Following strip. Updated the Sky Doop canvas (`GameRow`, `Home · desktop`, guidelines), `DESIGN.md`, `docs/mockups/sky/` (and refreshed the affected mockup shots), website lists and schedule, and iPhone app `GameRow` and Fantasy `MatchupRow` (ships with the next iOS release).

**Session 34, Home's section order and titles (2026-12-26):** Home lists NFL, NBA, then CFB, whatever is live. "College football" is "CFB" there. Section titles have no line under them, and a game's line stays the same on hover. On the website; the app has the same code changes, which go out in 1.6.1. Pictures in `docs/mockups/sky/shots/` other than Home still show the old line.

**Session 33, compute & CI follow-ups (2026-12-26):** Merged the five compute-savings PRs (#70, #71, #72, #73, #75) and the CI follow-up (#78). CI now skips npm's audit, skips checks and deploys a change can't affect, and skips installing the iPhone app's packages when app checks aren't needed. `pnpm test` runs without `mobile/node_modules`, `mobile/` has `npm run preview` for checking app screens in a browser, and Picks and Fantasy stop refreshing while another tab is open (ships with the next iOS version bump). Still left in #77: testing faster repeat iOS builds on `test/ios-incremental`, confirming a website change still deploys after #72, and checking Picks/Fantasy catch-up on the phone after the next iOS release.

**Session 32, Scores redesign, part 2 (2026-12-26):** The Game tab on both the website and the app, version 1.6.0 (build 15), which also carries part 1 to the phone. Tabs are Game, Box Score, Play-by-Play and Team Stats. Live football opens with the drive on a field, down and spot, and the plays in a few plain words; between drives it says "Last drive". Live basketball opens with a shot map. The win chance chart is a solid fill as wide as the whole game. Fixed: repeated and empty leaders, "concussion, concussion", a "current drive" at halftime, long scoring text cut off, and the near-empty strip under the phone scoreboard. The old field's pass arc and its list of the last play's players are gone. It was compared with the mockups in a browser and watched through a Bengals drive at Colts; nothing has run on an iPhone.

**Owner checks on the phone (1.6.0):**

- [x] In a live football game the ball slides to its new spot after a play, and scrolling stays smooth.
- [x] Dragging a finger along the win chance chart shows each play, and the page still scrolls.
- [x] All four game tabs fit, and "All plays" in an NBA game jumps to Play-by-Play.
- [x] Home and sport pages show the big scoreboard only while your team plays, with Following under it.

**Session 31, Scores redesign, part 1 (2026-12-26):** On the website and in the app's code. Home and the sport pages show the big scoreboard and the sky only while a followed team is playing: blowouts step aside, then the game ending soonest. A Following list comes next, one game per team, and nothing is repeated below it. Live games carry a white block with quarter and clock, section titles are small and grey, and the scoreboard is shorter on phones and shows timeouts. The rules are in `DESIGN.md`. Part 2 ships it to the phone.

**Session 29, the Sky design is built (issue #62):** The website is live with it (PR #65). The iPhone app has it in version 1.5.0 (build 14): every screen is redrawn, with the same saved teams, leagues and settings. The app's sky stands still and is drawn again only when the game or its win chance changes. **1.5.0 is published to SideStore** (PR #66; 5 min 14 s on the Mac), and the owner still has to tap Update.

It was compared with the mockups in a browser only. Nothing has run on an iPhone.

**Owner checks on the phone (1.5.0):**

- [x] Scrolling stays smooth with a live game at the top, and the phone doesn't get warm.
- [x] The time and battery are readable over light skies.
- [x] Your team really is at the top on a game day.
- [x] Saved teams, leagues, recent searches and settings are still there after the update.
- [x] Parts a browser can't show: the glass tab bar, back and swipe back, Share and Following in the bar, the Fantasy league menu, switches, pull to refresh, long press on a team, and the keyboard in Search.
- [x] Fantasy with your own leagues: Power, All time and a player page. The browser check used made-up numbers for these.

**Session 30, live NFL win chance confirmed (2026-12-24):** Checked during Texans at Eagles, second quarter. ESPN's score feed had the home team's win chance in all 23 samples over 11 minutes, through a touchdown, an official timeout, a kickoff and a fumble. It matched the game summary, which was sometimes one play behind. The website's NFL and game pages put the seam in the right place, on the right side, at 1280 and 393 wide. No code changed. Halftime wasn't seen.

**Simulators need the owner's approval** (`AGENTS.md` → "Simulators"). Verify with typecheck and lint; the owner tests on the phone.

**Up next, in order:**

1. **Native features still open:** widgets, not yet (owner).
2. **Parked.** The app's old pass arc and the list of the last play's players stay gone (owner, 2026-12-26).
   - **Live Activities for followed teams' live games.** The owner wants them but won't pay the $99/yr Apple program, and updates while the app is closed need ActivityKit push from your own team. Free alternatives (score alerts through ntfy/Bark or Web Push, in-app-only Live Activity) are in `docs/IOS_SIDELOADING.md` → "Live scores without the $99 program". Pitch one if the owner asks again.
   - Fantasy's empty-state "Open Settings" button is unverified; the owner says it isn't a priority.
   - Sharing Scores with a friend without SideStore: options researched in `docs/IOS_SIDELOADING.md` → "Sharing Scores with a friend". Future idea, nothing to build yet.

## Sessions 14 to 27, from earlier slates

**Session 27, website polish (iOS unchanged):** Geist and Geist Mono replace Outfit, Inter and JetBrains Mono. The app bar is a flat full-width strip with a centred sport switcher. Home is today only, with no title or day stepper. Dates read "Sun, Dec 27" everywhere except dense tables. Card scores are 20px. Live dots are gone; live games get a blue, softly glowing outline. The game page opens straight on a matchup card that fills its width (no back, league link or share). `DESIGN.md` and the Doop canvas match.

**Session 26, code cleanup:** Went through the website, Worker, shared code and iOS app to remove duplicated, dead and overcomplicated code. Website and shared code: PR #57, live. iOS: 1.4.3 (build 13). On the phone it should look the same except: live marks sit on soft blue instead of red, the Game and Fantasy tabs share one style, Picks uses the native Active / History switch, and some greys moved to the design tokens. Fixed: Team pages no longer download the same data twice or keep extra copies after a refresh, and Picks no longer redraws the whole screen every second. Live marks are confirmed blue on the phone. **Owner checks left:** Team pull-to-refresh, Picks (switch, "Tracking delayed"), all three Fantasy tabs plus a matchup and a player page, and saved teams, leagues and settings still there after updating. The website's live football field fix was checked with a finished game replayed as live, not during a real one.

**Session 26, publishing:** iOS 1.4.3 (build 13) is live in SideStore. Releases build on the owner's Mac through `mac-throttle` (`timblazing/skills` PR #29), which now uses half the cores instead of background priority: 4 min 56 s for the 1.4.3 release. An earlier from-scratch build at the same limit took 5 min 14 s and averaged 70% CPU, with spikes to about 90%. The GitHub workflow (PR #59) is the backup: slower, and often without a free machine ([Releases](guides/releases.md)).

**Session 25:** Design system on the Doop canvas "Scores · Framer system" (since deleted), then the repo synced to it (PR from `t3/design-system-landing-v1`). Canvas: real ESPN team logos (no backing circles), live = blue accent, scores = Outfit 28px, AppBar with the real scoreboard mark, DayStepper, Landing v1 and v2 frames. Decided: no team shading on the game header, pills for small switches and underline tabs for page sections, the iOS app follows the colours only, only Outfit / Inter / JetBrains Mono (Mona Sans ExtraLight is still in the canvas font library; only the owner can remove it in Doop). **Repo sync:** `src/index.css` tokens use the canvas names (ground, panel, raised, control, selected, ink…ink-faint, accent, live, good, warn, bad; radii chip/control/card/frame/pill; `max-w-page` 1200); self-hosted Outfit, Inter (cv05/cv11/ss03/ss07) and JetBrains Mono replace Mona Sans and Geist Mono; no card shadows or hover transitions; losses/injuries use `bad` red. iOS: `mobile/src/theme.ts` colours only. `DESIGN.md` rewritten from the system; `AGENTS.md` links the canvas. **Owner review round (same PR):** page titles 24px and section headings 20px; no "13 games, 1 live" lead, no game counts, no "NBA scores →" / "Edit" links; every section on its own row (Live, each sport, each football day); live cards hide records and don't dim the trailing team (only the loser after the final); possession triangle points back at the team; game hero packs logo, name, star and score toward the middle; week stepper is arrows plus "Week 15" (dropdown removed); Schedule is per-day 20px headings over compact matchup cards two across; app bar mark smaller and search is an icon only (opens the dialog; "/" and ⌘K still work). Checked: website `tsc -b` and build, mobile typecheck and lint, `DESIGN.md` lint (0 errors), headless screenshots of Home, NFL Scores, NFL Schedule and a live CFB game at 1440×900 and 393×852. **Canvas synced to the review round:** `--text-title` 24px and new `--text-section` 20px tokens; SectionHeader (title only, `live` dot, phone "See all N"), PageHeader (no lead), AppBar (small mark, search and settings icons), TeamLine (`possession` prop, empty record while live, `leader=false` only for the final's loser) and DayStepper description updated; Landing v2 frames renamed **Landing v3** and redrawn (one section per row, no counts or links, live card undimmed); the Design system frame's type scale gained title 24 and section 20 rows. iOS 1.4.2 (build 12) carries the colour change. Next: after merge, CI deploys the website and `mobile/scripts/publish-ipa.sh` publishes 1.4.2; the owner taps SideStore → Update and checks live blue, red losses/injuries and errors on the phone.

**Session 24:** Website navigation & layout polish on branch `t3/league-tabs-header-redesign` (iOS unchanged). Top bar is now a content-width Floating Island (`rounded-card`, aligned to `max-w-5xl` / mobile card gutters) with a borderless/backgroundless scoreboard icon. Removed Overview and Teams tabs (`src/routes/Overview.tsx`, `src/routes/Teams.tsx`); Scores is now the default tab at `/:league` (`/:league/scores` redirects preserving query params, `/:league/teams` and `/teams` redirect to Standings, Settings empty link points to `/nfl/standings`). Replaced the scrolling 15-day `DateStrip`, `WeekStrip`, and Schedule's `"Week N · ..."` `SectionBar` description with a compact `PeriodStepper` (`< Label >`, plus week picker popover and `Today` / `This week` reset when navigated away). Schedule redesigned to **3C** (external date heading, no counts/badges/column headers, quiet card of stacked 2-line matchup rows with scores/records, status/time, TV and venue). Standings moved to open hairline tables directly on `bg` (no card wrappers, division headings outside over a `line-strong` rule). Stats leader cards updated so ranks 2–5 show player headshots (`Headshot` with initials fallback) alongside team logo, abbr, and position. Verified with `tsc -b`, Vite build (`CF_SKIP_TYPES=1`), and headless screenshots at 1440×900 and 393×852. Next: review PR and merge (GitHub Actions deploys the website on merge to `main`).

**Session 23:** Website layout redesign from the owner's notes (PR from `t3/website-layout-redesign`). Each sport link (no dropdown) opens one page at `/:league` with in-page underline tabs: Overview (default: up to six games, top of each conference or each college conference's leader, six stat leaders), Scores, Schedule, Standings, Stats, Teams; the second sport bar is gone. Scores and Standings lost their sidebars: Scores is a card grid (1/2/3 columns) whose cards open the game page; Standings uses segmented controls for conference and Divisions/Playoff seeds. Header search and settings are ghost icons. Settings is centered; Following shows team logos. Game page: a hero card tinted in team colours, tabs only after kickoff, a Matchup card joining win chance and lines, tighter type on phones. New logo on web and iOS: a white scoreboard reading 0:0 (Material Symbols "scoreboard", Apache 2.0) on black. README rewritten as a public-repo README with screenshots (`docs/screenshots/`); iOS dev, simulator, shipping and SideStore notes moved to [docs/guides/ios.md](guides/ios.md). iOS 1.4.1/build 11 carries only the new icon. Typecheck and build pass; checked by headless screenshots at 1440×900 and 393×852 (not a live game). Owner checks: the site on the phone and desktop, and the new app icon after SideStore → Update.

**Session 22:** Website nav by sport (branch `t3/polish-design-sport-nav`, uncommitted; iOS unchanged). The top bar is now the Scores logo (home) plus NFL / CFB / NBA menus, each with Scores, Schedule, Standings, Stats and Teams at `/:league/:section`, and a sport bar of section tabs under it. Phones use the same top bar; the bottom tab bar is gone. New pages: Schedule (football by week, NBA by calendar week), Stats (season leaders via new `getLeaders` in `shared/espn.ts` and a worker route), and per-sport Teams grouped by division or conference. Fantasy, Picks and News were removed from the website; old `/standings`, `/teams`, `/news`, `/fantasy` and `/picks` links redirect. `DESIGN.md` now records the website's tokens, type, nav and components. Typecheck and build pass; checked by headless screenshots at 1440×900 and 393×852. The worker's `/api/picks` proxy is deleted; `tests/picks.cjs` now covers only the native client. Next: owner reviews on localhost, then commit, PR and deploy per [Releases](guides/releases.md).

**Session 21:** Website redesign, direction **C · Split view**, built into `src/` on branch `t3/website-redesign-mockups` (uncommitted; iOS app unchanged). Mockups in `docs/mockups/` (`website-c.html` is the spec). Mona Sans + Geist Mono self-hosted (`src/assets/fonts`), the components.blasingame.dev dark tokens in `src/index.css`, and a top bar replacing the sidebar on desktop. From 1024px, Scores, Standings and Team are split views (`handle.split` in `main.tsx`, `SplitView` in `Layout.tsx`): Scores rows open the game in the right pane (`?g=league:id`), Standings has league/conference/view/leaders on the left, Team has the schedule on the left and record, KPIs, a margin-by-game chart and roster on the right. Gamecast (`Gamecast` in `routes/Game.tsx`) adds a live football field strip, current drive card and grayscale team-stat bars. Settings uses switches; every card has a border and shadow. Codex reviewed screenshots; fixes applied. Build and typecheck pass; tests not run here (need `mobile/node_modules`). Checked by headless screenshots at 1440×900 and 393×852, not on a real phone or in Safari. Next: owner looks at it on localhost, gives notes; then commit, PR and deploy per [Releases](guides/releases.md). Not yet seen: a live NFL game in the pane's field strip.

**Session 20:** proj is out of the TimBlazing SideStore source (proj's own `publish-ipa.sh` would add it back). Review fixes (PR on `t3/fixes-and-improvements`): website and app share `shared/` (ESPN client, format, score feed); finished days stop polling and only live days poll fast; the week ahead loads after yesterday/today; one failed request no longer hides loaded games; score haptics skip changes that happened while the app was closed; website gets lazy route chunks, a Not found page, immutable `/assets/*` caching, a web manifest and link-preview tags; the Capacitor `ios/` wrapper is gone; CI runs build, typecheck, lint and tests on PRs. iOS 1.4.0/build 10. Owner checks on the phone: Scores loads, live games still update, a score change buzzes only while the app is open, and Fantasy's "Open Settings" switches to the Settings tab (code looks right, never seen on a device). Standings/player-page restyle still waits for the owner's design notes.

**Session 19:** PR #44's rows didn't match mockup B on the phone: `Link asChild` drops a `Pressable` function style, so the status column stacked under the teams. PR #46 moves row layout onto a plain View and tightens sizes to mockup B. iOS 1.3.1/build 8 in iCloud Drive → Dev/ios/Scores-1.3.1-build8-2026-12-13.ipa (SHA-256 adb5b80dba8951ae5ca53010c0ca1d3853dd24716de239c6fb273ef5162795b1). Owner checks live, final and upcoming rows on the phone.

**Session 18:** Scores uses flat ESPN-style rows (PR #44): teams stacked with logo, name, possession and score; clock, down and spot in a right column; no cards, no bell, no TV network; smaller type. Typecheck, lint, score-feed and player tests pass. iOS 1.3.0/build 7 is published to proj's SideStore source, which now lists Scores beside proj (proj PR #600, ADR 0102). From now on iOS builds ship with `mobile/scripts/publish-ipa.sh`, not iCloud IPAs ([Releases](guides/releases.md)). Not seen on a device yet: owner taps Update in SideStore (or, once, Browse → Scores → Free if it isn't offered) and checks live, final and upcoming rows, college names and See more.

**Session 17:** Website primary navigation now matches Scores / Fantasy / Picks / Search / Settings, with old league pages retained. Default scores show Following and next games, selected leagues and three-game expandable sections. Browser Settings stores leagues and Sleeper username locally; Fantasy shows current-season matchups and standings. Both website and iOS replace the Picks placeholder with Tim-only Active and paginated History from Picks' public API, with last-reported tracking and delayed/unavailable states. Web build, native typecheck/lint, both score-feed suites, player regressions and Picks API boundary checks passed. Cross-review approved. Headless desktop/phone checks covered live Tim picks, 25-to-50-ticket history pagination, Rocky Beers search, connected Sleeper leagues and score-section expansion without phone-width overflow. Unsigned iOS 1.2.0/build 6 archived successfully; validated IPA copied to iCloud Drive → Dev/ios/Scores-1.2.0-build6-2026-11-28.ipa (SHA-256 ff67d068e158212eabfce2ccc41e97926c7d38198338cd1be570abcb16405a80). Website deployment, iCloud remote sync and owner phone installation/acceptance remain unverified. See [Picks guide](guides/picks.md).

**Session 16:** Fixed Rocky Beers player overview crashes on web and native by omitting ESPN season splits without recorded stats. Website deployed; unsigned native version 1.1.1/build 5 archived and copied to iCloud Drive → Dev/ios/Scores-1.1.1-build5-2026-11-28.ipa. The release checklist now requires a fresh version/build/date IPA in iCloud Drive → Dev/ios for any iOS change. Phone installation and tapping Rocky Beers remain owner checks.

**State:** Session 14 adds in-card section headings, three-game previews with See more / See less, inset game dividers, and a single native glass bar ordered Scores, Fantasy, Picks, Search, Settings. Picks has a coming-soon skeleton; Settings is now its own tab and Scores has no top toolbar. Session 15 built them, with the Fantasy redesign, into iCloud Drive → Dev/ios/Scores-2026-11-03-pr18.ipa (also copied over Dev/ios/Scores.ipa); owner phone acceptance is pending. The native Expo app now uses Following throughout onboarding, Settings and Search. Scores always starts with Following: live/today games plus each followed team's next scheduled matchup when it is not playing. League sections follow, ordered by live activity and next start, with live games first within each league; there is no separate Live section or "No games today" message. Session 13 builds iOS build 4 as a dated SideStore IPA in iCloud Drive → Dev/ios/Scores-2026-11-03.ipa. Phone acceptance remains with the owner.
**Issue #22 (cloud agent, unverified on device):** Picks, Search and Settings drop their page titles (Picks and Settings hide the native header; Search keeps it for the search bar with an empty title). Search focuses its input each time the tab is selected, but not when returning from a detail page. Not typechecked or run in the cloud (no `node_modules`); owner should check on the phone that the `ref.focus()` on `Stack.SearchBar` works and that no empty header remains.

## Session 16 — 2026-11-28 — Player crash and release handoff

- Issue #35 / PR #36: ESPN includes a 2022 Rocky Beers season without stats. Both clients omit missing/empty stats arrays, retaining four populated seasons. Regression test observed red then green for both clients.
- Both-platform release: website deployed (Cloudflare version `5c5200a3-cf2f-4af2-97ef-b4ae7514e3d7`); production overview and game log checked in headless browser, with no browser errors. Native version 1.1.1/build 5 archived successfully and copied to iCloud Drive → Dev/ios/Scores-1.1.1-build5-2026-11-28.ipa. ZIP integrity, bundle identity/version and matching copy verified; older releases retained.
- Added [release checklist](guides/releases.md) and agent pointer for website-only, iOS-only and combined delivery. Every iOS release requires a fresh version/build/date IPA in iCloud.
- Verification: web build, native typecheck/lint, six feed scenarios, player overview regressions, unsigned device archive. Fixed an existing optional navigation-state type error found by typecheck. Cross-review approved in one round. No simulator or physical-device installation; owner phone acceptance and remote iCloud synchronization remain unverified.

## Session 15 — 2026-11-03 — IPA from main

- Built an unsigned Release IPA from `main` at e825c0a (PR #16 Fantasy redesign, PR #18 score cards and glass navigation) and put it in iCloud Drive → Dev/ios/Scores-2026-11-03-pr18.ipa and Dev/ios/Scores.ipa.
- Removed the merged `t3/scores-cards-glass-navbar` worktree and branch. No open PRs or unmerged branches remain.

## Session 14 — 2026-11-03 — Score cards and unified navigation

- Following and league cards put their titles inside the rounded surface without a header divider. Three games show initially; a trailing ghost See more / See less button expands each card independently. Existing next-slate and Following data are retained.
- Game separators are inset 16 pt on both sides. Scores hides the old settings toolbar so content starts higher.
- Native tabs are ordered Scores, Fantasy, Picks, Search, Settings. Search uses a regular tab instead of the separate system search role; minimizing is disabled to retain labels. Picks has an explicit Coming soon state with static skeleton rows.
- Settings routes move from Scores/Fantasy into their own tab, preserving /settings and /settings/teams for existing links.
- Verification: native TypeScript check, Expo lint, six score-feed regression scenarios, and production iOS JS export pass. No simulator opened; visual and functional phone checks remain with the owner. No new IPA built.

## Session 13 — 2026-11-03 — Following and league scores

- Following replaces Favorites across the native app's visible copy; existing saved teams retain the same storage key.
- Following is always first. Today/live scoreboard data takes priority over regular/postseason team schedules. Each team gets its next game when not currently playing; shared matchups appear once. Today's results remain below upcoming games. If ESPN has not published a next game, say the schedule is awaited.
- Named league sections include all college games, prioritize live rows then upcoming then finals, and sort leagues by live activity then next start. Include the next slate when a league has no remaining game today. Upcoming rows show day/date.
- ESPN range scoreboard requests returned HTTP 400 during verification; use daily calls instead, polling future dates every five minutes and live dates every 15 seconds.
- Verification: native typecheck, Expo lint, six feed regression scenarios. No simulator used; visual/physical acceptance is pending with owner.
- Release: iOS build 4; unsigned Release archive, clean single-app Payload ZIP for SideStore, dated IPA in iCloud Drive → Dev/ios. Owner requested commit/push/merge to main.

## Session 13b — 2026-10-31 — Fantasy design from sleeper-fantasy-dashboard

- The owner asked for the Fantasy tab to follow their sleeper-fantasy-dashboard components and the ESPN layout of the Scores rows.
- `components/fantasy.tsx`: one `Scoreboard` for the matchup hero and the League list cards: avatar, name and record columns either side of big scores (800 weight, like `BigScore`), projections under the scores, Final / Live and a VS chip in the middle, and the dashboard's tug-of-war win bar (favorite green, underdog red, 50% tick). Each side is tinted by a heavily blurred copy of the manager's avatar (the dashboard samples the avatar's dominant color, which needs a canvas RN doesn't have).
- Lineup rows: each player is a rounded cell with a Sleeper headshot (team logo for DEF), name and game, points over projection, and book lines under; the slot sits between them as a position badge colored like the dashboard (QB red, RB green, WR blue, TE amber, others outlined). The lower score in a slot dims once either has points.
- Typecheck and lint pass. Not run on a simulator.
- Merged after Session 13 (PR #16); the WORKLOG conflict was resolved by keeping both entries.

## Session 12 — 2026-10-31 — End zones, header-style score rows, scoreboard icon

- Pushed straight to `main` at the owner's request.
- Gamecast field (`Field.tsx`): end zones use the team's brighter color (the alternate when the primary is near black, as ESPN does), and the school name (college) or nickname (NFL) in Avenir Next Condensed Heavy, sized to fill the end zone and sheared to follow the perspective. The header's yard strip uses the same colors.
- Game page header: removed the scrollable strip of the day's other games.
- Scores rows (`GameRow.tsx`) copy the game header: logo, rank + abbreviation, record, big score with the SF Symbol football for the team with the ball (`BigScore` from `GameHeader.tsx`), clock, down and ball spot (`Situation.spot` from the scoreboard's `possessionText`). No network, no field strip.
- Scores has no title; only the gear remains on the header row.
- App icon: MDI `scoreboard` in white on black. `buildNumber` 3.
- Typecheck and lint pass. Not run on a simulator. IPA (includes Session 11's Fantasy data) built and copied to iCloud Drive → Dev/ios/Scores.ipa.

## Session 11 — 2026-10-31 — Fantasy data: lines, values, history, power rankings, player page

- Research in `docs/FANTASY_DATA_APIS.md`; the owner asked for all five recommendations, with DraftKings, Underdog and PrizePicks as the only books and no empty states (anything without data is hidden).
- `lib/propline.ts`: one slate-wide call (`/sports/football_nfl/odds`, three books, pass/rush/rec yards + anytime TD), refetched at most every 30 min. Main line per book: PrizePicks' standard line, otherwise the Over/Under pair priced closest to even. Players match by normalized name plus the game's ESPN team ids (Sleeper's `espn_id` is too sparse). PrizePicks posts no TD prices.
- `lib/rosteraudit.ts`: values and 7-day trends (superflex or 1QB by league), league history (managers, champions, record book, head-to-head), roster grades (dynasty only; redraft returns "League not synced"), and the keyed player page.
- Lineup rows: a third line "D84.5 U79.5 P80.5" (book initial in its color) before kickoff, ▲/▼ for value moves of 150+ this week, legend and RosterAudit credit under Starters; tapping a player opens `/fplayer/[id]`. Matchups get an All-time series card when the managers have met.
- Standings: Season | Power | All-time segments; Power and All-time only appear when RosterAudit has data.
- Player page (`FantasyPlayerScreen.tsx`): this week's lines by book, dynasty value with trends, badges and a value sparkline, outlook (PPG, floor/median/ceiling finish, breakout/bust %, 5-year values), weekly usage.
- Keys live in `mobile/.env.local` as `EXPO_PUBLIC_*` and are bundled into the IPA (personal sideloaded app; the repo only has `.env.example`). A Worker proxy would keep them out of the app if that ever matters.
- Typecheck and lint pass. Not run on the simulator (owner's call); the owner tests on the phone.

## Session 10 — 2026-10-31 — Gamecast game page, Scores today-only, no Leagues tab

- PR #13, squash-merged as `f60cfff`, combined two sessions: the ESPN-style Gamecast game page, and the Scores changes.
- Scores (`ScoresScreen.tsx`): only today's games. Sections are Favorites (renamed from My Teams), Live, then today's games by league with no heading. Yesterday's scoreboard is still fetched so games past midnight stay listed. The title is a header item on the settings row instead of a large title.
- Leagues tab removed along with `LeaguesScreen`/`LeagueScreen` and the `(leagues)` routes; they're in Git history if the owner brings them back. Search's "My Teams" is "Favorites".
- Typecheck and lint pass. Not run on a simulator; the owner tests the IPA on the phone.
- Simulator use now needs the owner's approval, in the global agent instructions and this repo's `AGENTS.md`, `mobile/AGENTS.md` and README. Sessions had been booting one to check every change.
- Branch cleanup: only `main` and `feat/fantasy-data` remain.

## Session 9 — 2026-10-30 — Link previews, context menus, haptics, SideStore over Tailscale

- Game rows (`GameRow.tsx`): press and hold for the native game page preview and a menu with Follow/Unfollow for each team and Share (ESPN game link with the score line). Search team rows (`TeamItem.tsx`): preview plus Follow/Unfollow.
- Haptics: `toggleFollow` in `components/ui.tsx` gives a success tap when following and a selection tap when unfollowing (star buttons, team page, menus). Pull-to-refresh starts with a light tap. A success tap fires when a My Teams live game changes score (`useScoreTaps` in `ScoresScreen.tsx`).
- Typecheck and lint pass. Not run on the simulator or phone.
- **SideStore refreshes over Tailscale; LocalDevVPN is no longer needed.** `sidestore-reflect.service` on **raygun** (`tools/sidestore-reflect/`) reflects `10.7.0.1`, advertised as a Tailscale subnet route. The reflected packets are SNATed to raygun's Tailscale IP, because the phone's Tailscale drops new connections from `10.7.0.1`. SideStore runs in Remote Endpoint mode with Device IP `10.7.0.1`. The owner confirmed it works (2026-10-30). Refreshing needs Wi-Fi. LocalDevVPN stays installed as the fallback if raygun is down. The owner may still try ArcticSign + Feather.

## Session 1 — 2026-10-20

### What shipped

- **Web app** live at https://scores.blasingame.dev (Cloudflare Worker `scores`, static assets only).
- **Repo**: https://github.com/timblazing/scores (public).
- **iOS**: Capacitor 8 project in `ios/`; builds in Xcode (`pnpm ios`). Not yet installed on a device.

Features (NFL + CFB/FBS + NBA):

| Area | Route | Notes |
|---|---|---|
| Scores | `/` (`?league=nfl\|cfb\|nba`, `?d=YYYYMMDD`, `?w=&st=`) | All/NFL/CFB/NBA. Date strip for All/NBA, week strip for NFL/CFB. Order: My Teams, Live, then (CFB) Top 25, then by league/day. All shows only Top 25 college games. AP rank shown next to ranked college teams. My Teams pinned on top. Live games refetch every 15s. |
| Game | `/:league/game/:id` | Team-color header, line score, win probability + game flow chart (scrubbable), leaders, odds, scoring summary (NFL), team stats, last 5, season series, injuries, game info, predictor (pre-game). Tabs: Game, Box score, Plays (NBA by quarter, NFL by drive), Team stats. |
| Standings | `/standings` | NFL by division (AFC/NFC), NBA by conference with play-in line, CFB by FBS conference (scrollable picker). |
| Teams | `/teams` | Search, My Teams (localStorage), star to follow. |
| Team | `/:league/team/:id` | Schedule (regular/post), roster (NFL grouped by unit), team news. |
| Player | `/:league/player/:id` | Headshot header, stat splits, bio, game log, news. |
| News | `/news` | League news feed, links out to ESPN. |

### Stack

- Vite 8 + React 19 + TypeScript 7, Tailwind v4 (`@theme` tokens in `src/index.css`), TanStack Query 5, React Router 8, lucide-react.
- Fonts: DM Sans Variable (UI), Barlow Condensed 500/600 (scores/numbers).
- Capacitor 8 + `@capacitor/status-bar`. App ID `dev.blasingame.scores`.
- Deploy: `cf` CLI (beta) with `cloudflare.config.ts` + `@cloudflare/vite-plugin`. `pnpm run deploy`.

### Layout of the code

```
src/
  lib/espn.ts          ESPN client + normalizers (Game, Side, Odds, StandingGroup, …)
  lib/format.ts        dates, relative time, readable() lifts dark team colors
  lib/favorites.ts     My Teams store (localStorage + useSyncExternalStore)
  lib/useLeague.ts     league toggle state in URL, remembers last choice
  components/ui.tsx    Logo, Headshot, Card, Segmented, Tabs, FavButton, states
  components/GameRow.tsx  Apple Sports–style score row
  components/game/     WinChart (SVG), BoxScore, Plays, sections (odds, leaders, injuries, …)
  routes/              Scores, Game, Standings, Teams, Team, Player, News
```

### Design

- Based on components.blasingame.dev (shadcn neutral dark, DM Sans, 0.5rem radius), pushed to true black `#000` for OLED.
- Team colors are the only accent: gradient headers on game/team/player pages, chart lines, stat bars. `readable()` lightens very dark team colors.
- Reference: Apple Sports / ESPN / Sleeper screenshots (`ios-sports-apps.pdf`).

### ESPN API notes (verified 2026-10-20)

Reference: https://github.com/pseudo-r/Public-ESPN-API

| Data | Endpoint |
|---|---|
| Scoreboard | `site.api.espn.com/apis/site/v2/sports/{sport}/{league}/scoreboard?dates=YYYYMMDD` (NFL week: `?week=N&seasontype=2&dates=YYYY`) |
| Game | `.../summary?event={id}` (header, boxscore, plays or drives, winprobability, pickcenter, leaders, injuries, lastFiveGames, seasonseries, predictor, gameInfo) |
| Standings | `site.api.espn.com/apis/v2/sports/{sport}/{league}/standings` (NFL `?level=3` for divisions, CFB `?group=80` for FBS). `/apis/site/v2/.../standings` is a stub. |
| Team schedule | `.../teams/{id}/schedule?seasontype=2` (also carries team name/color/record/standing) |
| Roster | `.../teams/{id}/roster` |
| News | `.../news?limit=N&team={id}` |
| Athlete | `site.web.api.espn.com/apis/common/v3/sports/{sport}/{league}/athletes/{id}` (+ `/overview`, `/gamelog`) |
| Images | `a.espncdn.com/combiner/i?img=/i/teamlogos/{league}/500-dark/{abbr}.png&w=&h=` and `/i/headshots/{league}/players/full/{id}.png` |

Gotchas:

- **CORS**: every endpoint above sends `Access-Control-Allow-Origin: *` **except** `/teams` and `/teams/{id}`. The team list comes from standings and team detail from the schedule endpoint instead.
- **Bot blocking**: ESPN returns 403 to the `HeadlessChrome` user agent. When screenshotting with agent-browser, set `AGENT_BROWSER_USER_AGENT` to a normal Chrome/Safari UA. The WKWebView UA is fine.
- College football: league slug `college-football`, internal id `cfb`. FBS only via `groups=80` (scoreboard) / `group=80` (standings); the default scoreboard is just the Top 25. Logos are `/i/teamlogos/ncaa/500-dark/{teamId}.png` (by id, not abbreviation). Standings entries repeat each stat per split (home/away/...); the first occurrence is overall.
- NBA `season.year` is the ending year (2026-27 season = 2027).
- NFL default scoreboard flips to the next week mid-week; the week strip comes from `leagues[0].calendar` (`calendarType: list`).
- Standings entries aren't ordered; sort by `playoffSeed`, then `winPercent`.
- `winprobability[].playId` maps to `plays[].id` (NBA) or `drives.previous[].plays[].id` (NFL).

### Bugs fixed

- **"l is not a function" on client-side navigation** (Teams/Standings/News). `useEffect(() => window.scrollTo(0, 0))` implicitly returned `scrollTo`'s result, which is a Promise in current Chrome. React treated it as a cleanup function. Always use a block body for effects.

### Deploy & iOS

- Web: `pnpm run deploy` → `tsc -b && cf deploy` → Worker `scores` with custom domain `scores.blasingame.dev`. SPA fallback via `assets.notFoundHandling`. The zone has a `*.blasingame.dev` wildcard A record; the Worker custom domain takes precedence for `scores`.
- iOS: `pnpm ios` builds with `--mode capacitor` (skips the Cloudflare Vite plugin so output is plain `dist/`), syncs, opens Xcode. Sign with your free Personal Team; for no-cable 7-day refreshes, build an `.ipa` (see README) and install with SideStore.
- From the Raspberry Pi: `CF_SKIP_TYPES=1 pnpm run deploy`. The Cloudflare plugin's type generation spawns workerd, whose tcmalloc assumes a 48-bit address space and aborts on the Pi's 39-bit kernel. Node lives in `~/.hermes/node`; `node`, `npm`, `pnpm` are symlinked into `~/.local/bin`.
- Xcode 27.1 reported "CoreSimulator is out of date" — update components in Xcode settings before using the simulator.

### Next up (done in Session 2)

1. ~~Global search bar (teams + players).~~
2. ~~Team logo watermark (subtle, on headers/home).~~
3. ~~Cache ESPN responses at the Worker edge to cut client → ESPN calls.~~

## Session 2 — 2026-10-20

### What shipped

- **Global search** (`src/components/Search.tsx`). A native `<dialog>` command palette opened from a "Search teams and players" field at the top of Scores (phone), a "Search" field in the sidebar (desktop), or `⌘K` / `Ctrl K` / `/` from any page.
  - Teams match locally against the standings-derived team list (`['teams', league]` query, shared with the Teams page): exact abbreviation/nickname first, then word prefix, then substring for 4+ characters.
  - Players come from `site.web.api.espn.com/apis/common/v3/search?query=&type=player&sport=&league=`, one request per league in parallel (a comma-separated `league` returns nothing). Debounced 200 ms, cached 10 min in TanStack Query, `keepPreviousData` to avoid flicker, aborted on new keystrokes.
  - Empty query shows My Teams. Combobox/listbox ARIA, ↑/↓/Enter/Esc, closes on route change. Page scroll locks while open (`html:has(dialog[open])`).
  - `apis/search/v2` also has CORS but mixes every sport and content type; `common/v3/search` filters by league and returns numeric IDs, so that's the one used.
- **Team logo watermark** (`Watermark` in `src/components/ui.tsx`). 240 px (phone) / 320 px (≥640 px) logo at 9% opacity, bleeding off the edge and masked toward the content. Game header shows away on the left and home on the right; team and player headers show it on the right. Replaced the one-off version on the player page. Player meta line now wraps cleanly on narrow screens.
- **ESPN edge cache** (`worker/index.ts`, wired up in `cloudflare.config.ts` as `entrypoint` with `assets.runWorkerFirst: ['/api/*']`, so the SPA fallback and static assets never touch the Worker).
  - `/api/espn/site/<path>` → `site.api.espn.com/<path>`. Path allowlist (NFL/CFB/NBA only): scoreboard, summary, team schedule, roster, news, standings. Anything else is 403, unknown prefixes 404, non-GET 405. Unknown query params are dropped so they can't fragment the cache.
  - Cache API (`caches.open('espn')`). TTLs: scoreboard/summary 10 s when the body contains `"state":"in"`, else 60 s; schedule 2 min; standings and news 5 min; roster 30 min. Responses carry `X-Edge-Cache: HIT|MISS` and `X-Edge-TTL`; browsers get `Cache-Control: no-cache` so edge and browser TTLs don't stack.
  - Client (`src/lib/espn.ts` `fetchEspn`): web builds call the proxy for `site.api.espn.com` and fall back to ESPN directly if the proxy errors. Inside Capacitor (`Capacitor.isNativePlatform()`) everything goes direct, so the iOS app doesn't depend on the Worker.

### Gotchas found

- **`site.web.api.espn.com` returns 403 to Cloudflare Workers** (athletes, search), whatever the User-Agent, Origin, or Referer. It works from a laptop and from `pnpm dev` (the local runtime uses your IP), so it only shows up in production. That host sends CORS, so the client calls it directly; only `site.api.espn.com` is proxied. Check `curl https://scores.blasingame.dev/api/espn/...` after deploying, not just local dev.
- **Positioned `<dialog>` + `h-auto` stretches to the full viewport** (the UA sets `inset: 0`). Use `h-fit` for the desktop panel.
- `cf deploy` + `@cloudflare/vite-plugin` runs the Worker in `pnpm dev` too, so `/api/espn/*` works locally.
- agent-browser `screenshot` resolves relative paths against the daemon's working directory, not the shell's. Pass absolute paths.

### Verified

- Proxy on the live site: MISS then HIT, TTL 10 s with a live NBA game, 300 s for standings; 403 for `/teams` and other leagues, 404 for unknown hosts, 405 for POST, 204 for OPTIONS; deep links (`/nba/team/13`, `/nfl/player/…`, `/standings`) still return the SPA.
- Screenshots at 393×852 and 1440×900 of Scores, Standings, Teams, News, Game, Team, Player, and the search dialog (empty, results, keyboard selection), on fresh loads and through in-app navigation (Scores → game → team → roster → player → game log → Scores → search → player → Standings → News → back) with no runtime errors or error states.

### Next up

1. Search: recent searches, and team nicknames ESPN's names don't cover ("Sixers", "Niners", "Cavs").
2. Consider caching athletes/search somewhere ESPN doesn't block, or accept direct calls.
3. ~~Install the iOS build on a device~~ — completed in Session 3.

## Session 3 — 2026-10-27 — iPhone install and next-session handoff

### Current state

- **Scores installed successfully on the owner's physical iPhone 16 Pro**, running iOS 27.2, through SideStore. Owner confirmed installation succeeded; `devicectl` subsequently confirmed Scores version **1.0 (1)** is installed. No full functional or visual device QA was performed in this session.
- The installed app contains the shared website source through **`ee5fd21`**, including the possession triangle and centered game header clock. Website deployments alone do not update the bundled native app.
- No application source or native project changes were required. No website deployment was performed. This session updates the build/setup documentation only.
- SideStore **0.7.0-20260911.328+6032424a (0700)** was installed using **iloader 2.4.0** on the Mac. The owner authenticated in SideStore and successfully completed its first 7-day refresh with LocalDevVPN connected.

### Build and packaging evidence

- `pnpm exec tsc -b` passed; `pnpm sync` built in Capacitor mode and copied the current web assets into iOS.
- Unsigned Release archive via the README's `xcodebuild` command: **ARCHIVE SUCCEEDED**. All **19** files from `dist/` matched their archived `App.app/public/` copies by SHA-256.
- Initial packaging used `ditto -c -k --keepParent`, which added AppleDouble `._*` entries, including a second `.app`-suffixed entry at `Payload/._App.app`. SideStore rejected it as **"The app is in an invalid format."** Its extraction code selects the first `.app`-suffixed payload entry without filtering these metadata files; this explains a plausible failure path, though the selected entry was not captured in phone logs.
- Repacked using plain `zip` with `COPYFILE_DISABLE=1`, excluding `._*` and `.DS_Store`. Verified exactly one payload app, valid Info.plist and executable, no AppleDouble entries, and passing ZIP integrity. The owner confirmed this replacement installed.
- Local build artifacts (ignored by Git): `ios/App/build/Scores.xcarchive`, `ios/App/build/Payload/App.app`, and **`ios/App/build/Scores-clean.ipa`** (the successful package). The original `Scores.ipa` is the rejected package; use the clean one from this session or rebuild using the corrected README commands.
- Transferred the successful package directly into SideStore's `Documents/Scores-clean.ipa` using `devicectl device copy to`; the owner selected it under **My Apps → + → On My iPhone → SideStore**.

### Setup issues resolved

- iloader's device-name discovery error persisted even though Finder saw the phone. Dismissing it and selecting **USB** allowed progress; the exact source of the rejected query remains unknown.
- Apple returned account-locked error `-20209`. The owner unlocked the account, verified login on Apple's site, restarted iloader/reconnected the phone, and successfully logged in. No credentials or pairing files belong in this repository.
- SideStore then returned `-80045` on the phone despite successful desktop authentication. Turning **On-Device Anisette off**, selecting **Jkcoxson (Mac)**, disabling automatic server rotation, and restarting SideStore resolved authentication. No pairing reset was required. See README for the instructions and upstream issue link; availability and menu names may change.

### Next session: mobile app tweaks

- Owner plans to start a fresh session for mobile changes; no specific tweaks have been requested yet.
- Read this work log and README first. Shared React UI lives in `src/`; native wrapper/config lives in `ios/` and `capacitor.config.ts`. Native requests go directly to ESPN, as documented above.
- For each native update: typecheck, `pnpm sync`, archive, package with the corrected ZIP procedure, transfer, and install through the now-working SideStore setup. Recheck the connected device and installed SideStore identifier instead of assuming prior connection state.
- Validate requested changes on the physical phone; successful installation alone is not visual or functional acceptance. Do not reset the working SideStore authentication/pairing as a routine build step.

## Session 4 — 2026-10-27 — Native Expo app

- Replaced the Capacitor web wrapper with a native Expo SDK 58 app in `mobile/` (branch `feat/expo-app`). Data code (`espn.ts`, favorites, formatting, React Query) was ported; all screens were rebuilt with React Native components.
- Navigation: native Liquid Glass tab bar with **Home**, **Favorites** and a separate search button (`role="search"`, native search field in the tab bar). Each tab is a stack sharing game / team / player detail routes, with the native swipe-back gesture.
- Home: header-left SwiftUI menu ("All Leagues ⌄", NFL, CFB, NBA; persisted). With a league picked, a header-right native segmented control switches Scores / Standings / News. "All" shows scores only. The Teams page moved into Favorites (star teams, filter with a search field).
- Game / team / player pages draw the team-color hero under the status bar. Two settings make that work: `disableAutomaticContentInsets` on every `NativeTabs.Trigger` (otherwise native tabs switch the first ScrollView's `contentInsetAdjustmentBehavior` from `never` back to `automatic`, pushing the hero below the header), and `scrollEdgeEffects: { top: 'hidden' }` on the detail screens.
- Verified on the iOS 26.2 simulator (Release build): Home for all leagues and NBA, Standings, News, a live game page, a team page, Favorites, and search. Not verified: opening the league menu by tap (no simulator tap tool here), swipe-back, and the physical phone.

## Session 5 — 2026-10-28 — Fantasy tab, plainer Home chrome

- Home: the date/week strip is no longer a floating glass pill. It's a full-width dark bar under the header with a hairline bottom edge and an underline on the selected day, like the web app's `DateStrip`. The header-right Scores / Standings / News switch is now plain underline text tabs (`Tabs` in `components/ui.tsx`) with `hidesSharedBackground`, instead of a native segmented control in a glass capsule.
- NBA games show one TV channel: the national broadcast, else "League Pass" (shortened from "NBA League Pass"), else the first local feed (`primaryBroadcast` in `lib/espn.ts`).
- Removed the Favorites tab. Starring teams still works from team pages and search, and starred teams still pin to "My Teams" on Scores.
- New **Fantasy** tab (`screens/FantasyScreen.tsx`, `lib/sleeper.ts`, `lib/useFantasy.ts`), modeled on the sleeper-fantasy-dashboard repo. The Sleeper user (timblazing) and the two leagues (Slim Pickens Memorial League, Oiled Down) are hardcoded. Header menu picks the league (persisted); tabs switch Matchup (my head-to-head lineup with live points, projections and win odds), League (every matchup that week; tap one for its head-to-head) and Standings (grouped by division when the league has them). Projections come from Sleeper's `api.sleeper.com` projections feed, scored with each league's settings; player game status comes from ESPN's NFL scoreboard.
- Verified on the iOS 26.2 simulator (Release build): Home strip and tabs (All and NBA), NBA TV labels, Fantasy Matchup / League / Standings for both leagues, a finished week (Week 7), and a matchup detail page. Not verified on the physical phone.

## Session 6 — 2026-10-28 — Search nicknames and recents (mobile)

- The owner has used the Expo app on their iPhone (built after the Fantasy commit) and installed it through SideStore. They haven't given detailed feedback yet.
- `ios/` and `capacitor.config.ts` stay on purpose: the Capacitor web wrapper may be the starting point for a separately maintained build for an iPad mini 2 on iOS 10 (see the owner's `ios-games` repo). It isn't the current iPhone app.
- Search matches fan nicknames ESPN's names don't contain ("Sixers", "Niners", "Cavs", "Bama", "Noles", "Dubs"…), in `mobile/src/lib/nicknames.ts`, keyed by league and ESPN abbreviation. An exact nickname ranks like an exact abbreviation; 3+ letters prefix-match a nickname ("six" → 76ers).
- Search remembers the last 8 teams and players opened from it (`mobile/src/lib/recents.ts`, same kv-store pattern as favorites). They show under "Recent", with a Clear button, above My Teams when the field is empty.
- Game rows: the spread and TV channel lines use `colors.muted` instead of `colors.faint`; they were hard to read on the phone.
- Backlog item "cache athletes/search somewhere ESPN doesn't block": closed as "call ESPN directly". The native app already calls ESPN directly, so the Worker proxy doesn't matter there.
- Verified on the iOS 26.2 simulator (Release build), driven with agent-device: the league menu opens by tap; "sixers", "niners", "cavs" and "bama" return the right team first; opening a team and a player from search adds both to Recent, newest first; Clear empties it; swipe-back from a game page returns to Home; the spread and channel text are readable. The web app's search (`src/components/Search.tsx`) is unchanged.

## Session 7 — 2026-10-28 — Simulator setup notes; next direction

- The owner keeps the phone on the newest iOS: the iOS 27 public beta, moving to the **iOS 27.2 release candidate**. Downloaded the iOS 27.1 simulator runtime (Xcode 27.1). It only supports the iPhone Duo, but the iOS 27.0 runtime, installed too, supports the iPhone 16 Pro, so one was created on 27.0 (UDID in README). The Release build runs on iOS 27.0, checked on the iPhone 18 Pro simulator because T3's Device panel didn't list the new iPhone 16 Pro yet.
- README now covers the Release simulator build. `mobile/AGENTS.md` collects the agent-device lessons from Session 6: stale snapshots after search typing, stale refs, the coordinate scale and the swipe-back gesture.
- **Owner's next focus:** refine the design to their taste, and explore native components, features and tools the Expo rebuild makes possible (e.g. `@expo/ui` SwiftUI controls, widgets / Live Activities, haptics, context menus and link previews). Have the owner pick the directions before building. They want options shown as side-by-side simulator screenshots in a later session; the workflow is in `mobile/AGENTS.md` → "design work with the owner".

## Session 8 — 2026-10-29 — Scores hub, settings, onboarding

- Game page polish (PR #8): centered records, no star in the header, a "Team" tab, an untitled win probability card, no top divider on Leaders / Scoring summary, and the possession indicator removed per the owner.
- **Home became Scores** (`(scores)` tab, `screens/ScoresScreen.tsx`): one page for every followed league, yesterday through the next 7 days, no league menu or date strip. Per-day, per-league ESPN scoreboards (date ranges return 400), deduped by `league:id` and bucketed by local start day. Sections: Yesterday (finals, collapsed), My Teams, Live, Today (by league), then one collapsible section per upcoming day (tomorrow open). My Teams holds today's games for favorites plus each favorite's next game, labeled with its day. Outside My Teams, college football shows only Top 25 games. Settings opens from a gear button at top right.
- **Leagues tab** (`(leagues)`): list of followed leagues, each opening Standings / News (`screens/LeagueScreen.tsx`, moved from the old Home screen).
- **Settings** (`lib/settings.ts`, one kv-store blob): followed leagues (at least one), favorite teams picker (`components/TeamPicker.tsx`), Sleeper username (validated against `api.sleeper.app/v1/user/<name>`), per-league show/hide for Fantasy, and "Show onboarding again". **Onboarding** (`screens/Onboarding.tsx`) replaces the tabs until finished; existing installs see it once.
- Fantasy no longer hardcodes the account: leagues come from the Sleeper user's current-season leagues (`useMyFantasyLeagues`), minus hidden ones.
- The Leagues list is the `leagues` route, not `index`: two tab groups with `index` both claim `/`, and the app opened on Leagues.
- The Fantasy header menu shows a shortened league name (`shortLeagueName`); the full "Slim Pickens Memorial League" pushed the Matchup / League / Standings tabs into an overflow menu.
- Removed `homeSelection.ts` and the old Home screen.
- Verified on the iPhone 18 Pro simulator (iOS 27.0, Release build): onboarding (leagues, starring a team from search, Sleeper lookup for timblazing), Scores with live games, My Teams and collapsible days, the gear → Settings, hiding a fantasy league, Fantasy header, Leagues → NFL standings, and opening a game from Scores. Not verified: the "Open Settings" button on Fantasy's empty state (`/settings` exists in three tab groups), and the phone.
