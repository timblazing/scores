# Picks and website navigation

The website and native app use the same five primary pages: Scores, Fantasy, Picks, Search and Settings. The website also retains Standings, Teams and News under More on desktop and in Settings on smaller screens. Existing detail URLs remain supported.

## Following and preferences

The website's default Scores view puts Following first, including the next scheduled game for each followed team. League sections include all college games and prioritize live and upcoming slates. Each section starts with three games and expands independently. Date and individual league views remain available for browsing historical scores.

Web preferences stay in the current browser. Existing followed teams keep the `scores.favorites.v1` key; league and Sleeper preferences use `scores.settings.v1`. They do not synchronize with the native app. Settings keeps at least one league selected. Connect a public Sleeper username to see current NFL league matchups and standings on Fantasy. The native Fantasy features remain more extensive.

## Tim's picks

Both clients show only owner `tim` from timblazing/picks, served publicly at `https://jacobhays.beer`. The integration is read-only: submitting slips and settling picks continue through Picks. No tokens or new database are needed.

- Active: `GET /api/plays?owner=tim&status=open`.
- History: `GET /api/plays?owner=tim&read=history`, forwarding the returned cursor for older pages (25 tickets per page).
- Tracking: `GET /api/snapshots`, retaining snapshots only for the returned Tim tickets.

The website uses the same-origin `/api/picks?view=active` or `view=history&cursor=...` Worker adapter, with a fixed upstream and fixed owner. It accepts only GET. Owner query parameters cannot change the feed. Native uses the public source directly. Both clients filter the returned owner again.

Active tracking refreshes every 20 seconds. Results and actual returned amounts come from the stored ticket result; Scores does not independently grade bets or calculate payouts. A missing snapshot says Awaiting tracking; unavailable snapshots retain the submitted picks with a warning. Expired snapshots or failed source reads say Tracking delayed, retaining the last reported numbers. History uses recorded leg outcomes when available; otherwise a settled ticket's legs say Settled.

## Verification

Run `pnpm build`, `node tests/picks.cjs`, `node tests/playerOverview.cjs`, and native typecheck/lint plus `node mobile/tests/scoresFeed.cjs` (from `mobile/`, use `node tests/scoresFeed.cjs`). To exercise the website feed helper with the same six native scenarios, run `SCORES_FEED_ROOT=src/lib node mobile/tests/scoresFeed.cjs` from the root. The Picks boundary checks cover fixed-owner reads, filtering other owners, history cursors, tracking failures and upstream failures on both clients.

For native delivery follow [Releases](releases.md). Browser screenshots and owner phone acceptance are separate from static checks and archive success.
