# Picks (iOS app)

The website no longer has Fantasy, Picks or News (removed in Session 22); they live only in the native app. The website's navigation is described in `DESIGN.md`.

## Tim's picks

The native app shows only owner `tim` from timblazing/picks, served publicly at `https://jacobhays.beer`. The integration is read-only: submitting slips and settling picks continue through Picks. No tokens or new database are needed.

- Active: `GET /api/plays?owner=tim&status=open`.
- History: `GET /api/plays?owner=tim&read=history`, forwarding the returned cursor for older pages (25 tickets per page).
- Tracking: `GET /api/snapshots`, retaining snapshots only for the returned Tim tickets.

The app calls the public source directly and filters the returned owner again.

Active tracking refreshes every 20 seconds. Results and actual returned amounts come from the stored ticket result; Scores does not independently grade bets or calculate payouts. A missing snapshot says Awaiting tracking; unavailable snapshots retain the submitted picks with a warning. Expired snapshots or failed source reads say Tracking delayed, retaining the last reported numbers. History uses recorded leg outcomes when available; otherwise a settled ticket's legs say Settled.

## Verification

Run `node tests/picks.cjs` (native client owner filtering and upstream failure) with native typecheck and lint. For delivery follow [Releases](releases.md).
