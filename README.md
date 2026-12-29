> [!NOTE]
> **Archived (2026-12-29):** Scores has been folded into [Picks](https://github.com/timblazing/picks) at [jacobhays.beer/scores](https://jacobhays.beer/scores). The `scores.blasingame.dev` website and the companion iOS app / SideStore distribution have been retired.

<p align="center">
  <img src="public/icon.svg" width="72" height="72" alt="" />
</p>

<h1 align="center">Scores</h1>

<p align="center">
  A fast, minimal, dark sports scores site for the <b>NFL</b>, <b>college football (FBS)</b> and the <b>NBA</b>.<br />
  Retired — now part of <a href="https://jacobhays.beer/scores">Picks</a>.
</p>

![Home page with a followed team's live game under a sky in its teams' colours, then the other followed teams and lists for each sport](docs/screenshots/overview.png)

![Live football game page with the current drive on a field, the plays so far, the win chance and the scoring](docs/screenshots/game.png)

<p align="center">
  <img src="docs/screenshots/phone-overview.png" width="300" alt="Home page on a phone" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/phone-game.png" width="300" alt="Live basketball game on a phone with a shot map and the latest plays" />
</p>

## Features

- **Live scores** that refresh on their own while games are on, by day (NBA) or by week (football).
- **One page per sport** with tabs: Scores, Schedule, Standings and Stats.
- **Live game pages** that lead with what's happening now: the current drive on a football field, or a shot map in basketball, with each play in a few plain words.
- **Game pages** with line scores, win probability, scoring plays, box scores, play-by-play, team stats, leaders, betting lines and the season series.
- **Team and player pages** with schedules, records, rosters and stats.
- **Follow teams** to list their live, latest or next games first. When one is playing, its game gets the big scoreboard. Preferences stay in your browser; there are no accounts.
- **Search** for teams and players from anywhere with <kbd>⌘</kbd> <kbd>K</kbd>.

## Tech

- [Vite](https://vite.dev), [React](https://react.dev), TypeScript and [Tailwind CSS v4](https://tailwindcss.com)
- [TanStack Query](https://tanstack.com/query) for data fetching and polling, [React Router](https://reactrouter.com) for routing
- A [Cloudflare Worker](https://developers.cloudflare.com/workers/) that serves the site and caches ESPN API responses at the edge (`worker/index.ts`)

## Getting started

Requires Node.js 22.18+ and [pnpm](https://pnpm.io).

```sh
pnpm install
pnpm dev      # http://localhost:5173
pnpm build    # production build into .cloudflare/output
pnpm typecheck
pnpm test
```

## Project layout

```
src/         the website: routes, components, styles
shared/      the ESPN client and score feed logic
worker/      the Cloudflare Worker that proxies and caches ESPN
public/      icons and the web manifest
mobile/      a companion iOS app (Expo)
docs/        design notes and guides
```

The visual system (colours, type, layout and components) is described in [DESIGN.md](DESIGN.md).

## Data

Scores uses ESPN's public, unofficial JSON endpoints. They are undocumented and can change without notice; [pseudo-r/Public-ESPN-API](https://github.com/pseudo-r/Public-ESPN-API) is a good reference. This project is not affiliated with or endorsed by ESPN, the NFL, the NCAA or the NBA. Team names and logos belong to their owners.
