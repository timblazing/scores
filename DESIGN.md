# Scores website design

The website (`src/`) is a dark, quiet scoreboard: charcoal surfaces, near-white text, monospace numbers, and color used only for meaning (live, win, team colors). Tokens live in `src/index.css` (`@theme`). Components live in `src/components/ui.tsx` and `src/components/Layout.tsx`. The iOS app (`mobile/`) has its own native look and isn't covered here.

## Tokens

### Color

| Token | Value | Use |
| --- | --- | --- |
| `bg` | #181818 | Page ground |
| `sidebar` | #141414 | Top bar, Team split-view list pane |
| `well` | #121212 | Inputs, inset areas |
| `surface` | #1c1c1c | Cards |
| `raised` | #242424 | Active pill, selected item, avatar fallback |
| `hover` | #1f1f1f | Row hover |
| `line` | #282828 | Card borders, dividers |
| `line-strong` | #333333 | Inputs, menus, dashed empty states |
| `fg` | #eeeeee | Primary text |
| `fg-2` | #c4c4c4 | Secondary values |
| `muted` | #a4a4a4 | Inactive nav, losing team |
| `faint` | #808080 | Captions, column headers, metadata |
| `dim` | #5e5e5e | Disabled, chart guides |
| `live` | #f0695a | Live clock and live dot only |
| `win` | #3ec46d | Positive results |
| `warn` | #f0943c | Warnings |
| `accent` | #3b7bff | Focus rings, links that need one |

Don't add one-off hexes. A new color becomes a token here and in `@theme`. Team colors come from ESPN data, run through `readable()`.

### Type

Mona Sans for text and Geist Mono for numbers, clocks, column headers and small labels. Sizes are px:

| Size | Use |
| --- | --- |
| 24 | Page title (`PageHeader`, the sport's name on desktop), tracking −0.02em |
| 22–30 | Big numbers (scores, leader values), mono, `tabular-nums` |
| 15 | Prominent names (lead row, list rows on phone) |
| 14 | Card titles (semibold), body rows |
| 13 | Secondary rows, controls, sub-lines |
| 12 | Metadata, team abbreviations |
| 11 | Mono column headers and ranks, uppercase captions |

Weights: 600 for titles and emphasis, 500 for names and nav, 400 for the rest.

### Shape and depth

- Radius: `rounded-card` (12px) for cards, 8px (`rounded-lg`) for buttons and inputs, 12px (`rounded-xl`) for menus.
- Shadows: `shadow-card` on every card; `shadow-thumb` on the active segment or pill; `shadow-btn` through the `btn` utility; `shadow-pop` on menus and popovers.
- Every card has a 1px `line` border.

### Spacing and layout

- Content column: `max-w-5xl`, `lg:px-8`. Phone gutters are 12px (`px-3`) around cards and 16px (`px-4`) inside them.
- Gaps of 16px between cards (`gap-4`, `space-y-4`).
- One bar: a floating content-width island inside `--app-bar` (60px phone, 64px desktop), aligned with `max-w-5xl` (`lg:px-8`) on desktop and 12px gutters on phone. A sticky row under it (Game/Team/Player tabs) uses the `top-bar` utility.
- Lists of games are card grids: one card with dividers on phones, 2 columns from 640px, 3 from 1024px. A game opens its own page.
- Only Team is a split view (list left, detail right from 1024px). No page has a sidebar.

## Navigation

- **Top bar:** a floating rounded island (`rounded-card`, `bg-sidebar/95`, `border-line`) matching the content column width: the borderless Scores scoreboard mark (home: today's games across followed leagues), one link per sport (NFL, CFB, NBA) as pills, and search and settings on the right as ghost icons (no fill or border until hover). Search is an icon because it only opens the ⌘K dialog. On phones, the same island shows the logo mark. There is no bottom tab bar.
- **Sport page:** each sport link opens one page, `/:league`, headed by the sport's name (desktop) and underline tabs for Scores, Schedule, Standings and Stats. The tabs sit in the page, not in a second bar, and scroll with it. Scores is the default tab.
- Routes: `/:league` (Scores), `/:league/:section`, plus `/:league/game/:id`, `/:league/team/:id` and `/:league/player/:id`. Old `/:league/scores` and `/:league/teams` paths redirect to `/:league` and `/:league/standings`.
- **Logo:** a white scoreboard reading 0:0 (`public/icon.svg` on a black rounded square for favicon/app icons; rendered directly without background or border in the web top bar).

## Components

- **PageHeader:** a 24px h1 with controls on the right, for pages outside a sport (Settings, Not found). Sport tabs don't repeat the tab's name as a title.
- **PeriodStepper:** a compact single-period navigator (`< Label >`) used for day navigation on Home and NBA Scores and week navigation on football Scores and Schedule (with a dropdown week picker and an optional `Today` / `This week` reset button when navigated away).
- **Game hero:** one card with both teams, each end tinted with its team colour; logos, names and scores step down on phones (scores 34px, 52px from 640px). Under it, underline tabs once the game starts. Before it starts, a Matchup card joins win chance and the lines (spread, total, moneyline).
- **Tables:** Standings uses open hairline tables directly on `bg` (no outer card box), with division headings above a `line-strong` rule, uppercase 11px mono `thead` labels, `line` row dividers, and subtle `hover:bg-surface/80` highlights.
- **Schedule:** day headings sit outside above quiet `rounded-card` surfaces (`bg-surface`, `border-line`, `divide-y divide-line`) with stacked 2-line matchup rows (teams + scores/records, centered status/time, right-aligned TV and venue) and no column headers or extra badges.
- **Card:** a bordered surface with an optional 14px semibold title row and an action on the right (a count, a link). Lists inside use `divide-y divide-line` and 16px side padding.
- **Rows:** hover is `bg-hover`. Numbers are mono. A losing side is `muted`. The live clock is `live`. A followed team gets a small ★.
- **Segmented and Tabs:** segmented for 2–4 view switches inside a page; underline tabs for page sections (sport page, Game, Team, Player). Standings switches conference and Divisions/Playoff seeds with segmented controls.
- **Buttons:** `btn` utility, 32px tall (`h-8` or `size-8`), 13px medium label.
- **Inputs:** `well` fill, `line-strong` border, 36px tall, leading search icon in `faint`.
- **States:** `Loading` skeleton blocks the height of rows; `ErrorState` names ESPN and offers Retry; `Empty` is a dashed box with one short sentence.

## Writing

- Say less. A title, at most one sub-line, then the data. No explanatory paragraphs.
- Sentence case for everything except league abbreviations.
- Times are local (`time()`), dates read "Sunday, December 21".
- Never show ESPN's name, logo or copy in the UI except in error messages that say where data failed to load.

## Check

Look at changes at 1440×900 and 393×852 with `ui-check` before calling them done.
