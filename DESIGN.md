# Scores website design

The website (`src/`) is a dark, quiet scoreboard: charcoal surfaces, near-white text, monospace numbers, and color used only for meaning (live, win, team colors). Tokens live in `src/index.css` (`@theme`). Components live in `src/components/ui.tsx` and `src/components/Layout.tsx`. The iOS app (`mobile/`) has its own native look and isn't covered here.

## Tokens

### Color

| Token | Value | Use |
| --- | --- | --- |
| `bg` | #181818 | Page ground |
| `sidebar` | #141414 | Top bar, sport bar, split-view list pane |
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
| 24 | Page title (`PageHeader`), tracking −0.02em |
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
- Bars: `--app-bar` (48px phone, 52px desktop) and `--sport-bar` (44px desktop). A sticky row under the bars uses the `top-bar` utility.
- Split views (Scores, Standings, Team) take the viewport height under the bars from 1024px: list on the left, detail on the right.

## Navigation

- **Top bar:** the Scores logo (home: today's games across followed leagues), then one menu per sport (NFL, CFB, NBA), with search and settings on the right. On phones, the same bar shows the logo mark, the sport names and icon buttons. There is no bottom tab bar.
- **Sport menu:** a plain list of Scores, Schedule, Standings, Stats and Teams under a caption with the sport's full name. It opens on hover on desktop. Clicking the sport name goes to the same section in that sport. Keyboard and touch toggle the menu. Escape closes it.
- **Sport bar:** under the top bar on every sport page, a row of section tabs with an underline on the current one. The sport's full name leads it on desktop.
- Routes: `/:league/:section`, plus `/:league/game/:id`, `/:league/team/:id` and `/:league/player/:id`. There is no sport hub page; `/:league` goes to Scores.

## Components

- **PageHeader:** a 24px h1, an optional faint sub-line (a week, a date range, "Season leaders"), and controls on the right that wrap under it on phones. Each section page has one; split views don't.
- **Card:** a bordered surface with an optional 14px semibold title row and an action on the right (a count, a link). Lists inside use `divide-y divide-line` and 16px side padding.
- **Rows:** hover is `bg-hover`. Numbers are mono. A losing side is `muted`. The live clock is `live`. A followed team gets a small ★.
- **Segmented and Tabs:** segmented for 2–4 view switches inside a page; underline tabs for page sections (sport bar, Game, Team, Player).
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
