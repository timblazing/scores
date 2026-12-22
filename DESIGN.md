---
version: alpha
name: Scores
description: Dark scoreboard for NFL, college football and NBA. Black ground, flat outlined panels, white ink in steps, one blue accent that also marks live games.
colors:
  ground: "#000000"
  panel: "#111111"
  raised: "#171717"
  control: "rgba(255,255,255,0.1)"
  selected: "#242424"
  hover: "rgba(255,255,255,0.04)"
  line: "rgba(255,255,255,0.07)"
  line-strong: "rgba(255,255,255,0.14)"
  ink: "#ffffff"
  ink-soft: "rgba(255,255,255,0.6)"
  ink-muted: "#999999"
  ink-faint: "#666666"
  on-ink: "#000000"
  accent: "#0099ff"
  accent-hover: "#33adff"
  accent-soft: "rgba(0,153,255,0.12)"
  live: "{colors.accent}"
  good: "#00bb88"
  good-soft: "rgba(0,187,136,0.12)"
  warn: "#f7b95c"
  bad: "#ff5a4f"
typography:
  display:
    fontFamily: Geist
    fontSize: 54px
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: -0.03em
  sans:
    fontFamily: Geist
  mono:
    fontFamily: Geist Mono
  title:
    fontFamily: Geist
    fontSize: 24px
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: -0.03em
  section:
    fontFamily: Geist
    fontSize: 20px
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: -0.03em
  score:
    fontFamily: Geist
    fontSize: 20px
    fontWeight: 500
    lineHeight: 1
    letterSpacing: -0.03em
  lead:
    fontFamily: Geist
    fontSize: 18px
    letterSpacing: -0.011em
  body:
    fontFamily: Geist
    fontSize: 15px
    lineHeight: 22px
    letterSpacing: -0.007em
  ui:
    fontFamily: Geist
    fontSize: 14px
    lineHeight: 1.4
    letterSpacing: -0.007em
  label:
    fontFamily: Geist
    fontSize: 13px
  caption:
    fontFamily: Geist Mono
    fontSize: 12px
  heading:
    fontFamily: Geist
    fontSize: 44px
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: -0.03em
rounded:
  chip: 6px
  control: 8px
  card: 15px
  frame: 20px
  pill: 100px
components:
  game-card:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.card}"
  page-title:
    typography: "{typography.title}"
  section-heading:
    typography: "{typography.section}"
  score:
    typography: "{typography.score}"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-ink}"
    rounded: "{rounded.control}"
  button-secondary:
    backgroundColor: "{colors.control}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
  button-accent:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
omitted:
  - section: spacing
    reason: "Layout uses Tailwind's default spacing scale; the canvas spacing steps are applied as values, not tokens."
---

# Scores design

## Overview

Scores is a dark, quiet scoreboard for the website (`src/`) and the iOS app (`mobile/`). It follows the Scores design system canvas: a black ground, flat panels outlined by a hairline, white ink stepped down for hierarchy, Geist for all text and scores, and Geist Mono for clocks and small numbers. Colour carries meaning only. The website uses the tokens directly (Tailwind `@theme` in `src/index.css`, same names as the canvas). The iOS app uses the same colours (`mobile/src/theme.ts`) but keeps native fonts and controls.

## Colors

- `ground` is the page; `panel` is every card and the split-view list pane; `raised` is the app bar, or a field inside a panel; `selected` is the active pill or row; `control` fills secondary buttons, the day stepper and segmented tracks.
- Text steps down through `ink`, `ink-soft` (secondary text, inactive nav, the losing team after the final), `ink-muted` (metadata, captions) and `ink-faint` (records, broadcast names, disabled).
- `accent` is the one accent in a view: live games (`live` is an alias), focus rings, and commit actions. Don't add a second accent colour.
- `good`, `warn` and `bad` are for status only: wins and positive margins, warnings and questionable players, losses, injuries, errors and destructive actions. Never use `live` for a loss.
- Team colours stay out of the chrome. They appear only in data (the field graphic, team and player page headers) through `readable()`.
- Don't add one-off hexes. A new colour becomes a token on the canvas, in `@theme` and in `mobile/src/theme.ts`.

## Typography

- Geist and Geist Mono are the only families, self-hosted. `--font-display` is Geist too; it marks titles and scores.
- Page titles use `title` (`PageHeader` on Settings, a sport's name). Home has no visible title. Section headings use `section`. Product pages never use `heading` or `display` sizes; those are for marketing only.
- Scores and big stat values use the `score` utility (Geist 500, proportional figures). Game cards and schedule rows set scores at `score` size; the game hero scales them up.
- Dates are always abbreviated: "Sun, Dec 27" (`dayDate()`), in headings, cards and the day stepper. Dense tables use "12/27".
- Clocks, records, broadcast names and table headers are mono at `caption` size.
- Weights never go above 600. Titles are 500; card titles, the wordmark and game hero team names are 600.
- Headings carry no game counts and no links to other pages. The only control beside a section heading is the phone "See all".

## Layout

- Content sits in the `page` container (`max-w-page`) with 40px desktop gutters and 12–16px phone gutters.
- Home shows today only: no title and no day stepper. Home and sport Scores pages run Following, Live, then each sport (or each day for football). Every section starts its own row; sections are 48px apart on desktop and 40px on phones.
- Game cards are 4 across on desktop with 15px gaps, 2 across on tablets, and stacked one per row 8px apart on phones.
- On phones a section with more than four games shows three and a "See all N" button.
- Schedule lists each day under a `section` heading as compact matchup cards, two across on desktop: teams and scores on the left, status and channel in a narrow column on the right.
- Only Team is a split view (list left, detail right from 1024px). No page has a sidebar.
- Routes: `/:league` (Scores), `/:league/:section` (Schedule, Standings, Stats), `/:league/game/:id`, `/:league/team/:id`, `/:league/player/:id`.

## Elevation & Depth

- Cards are flat: a 1px `line` border on `panel`, no drop shadow. The one exception is a live game (`live-card`): a `live` border with a soft glow that breathes over 3 seconds, still under reduced motion. Hover raises the border to `line-strong` or the fill one step; there is no hover transition.
- Only menus and popovers cast a shadow (`shadow-pop`).
- Focus is a 2px `accent` outline with a 2px offset.

## Shapes

- `card` for cards, `frame` for large outlined groups, `control` for buttons, pills, inputs and the day stepper, `chip` for segments and small inner buttons, `pill` for round icon buttons.
- Team logos stand on their own with no backing circle or border; a missing logo leaves its space empty.

## Components

- **App bar:** a flat, full-width `raised` strip with a `line` rule under it, its content held to the page column: scoreboard mark with the "Scores" wordmark on the left, NFL/CFB/NBA in one outlined `panel` switcher in the centre (`selected` when active), and on the right a search icon (it opens the search dialog; "/" and ⌘K also open it) and a settings icon. The scoreboard mark is small, about the wordmark's cap height. On phones the wordmark hides. There is no bottom tab bar.
- **PageHeader:** a `title` heading with controls on the right. No lead line.
- **Day stepper (`PeriodStepper`):** a `control` pill with previous and next arrows around a 14px medium label ("Mon, Dec 21"). Football uses the same stepper with the week label ("Week 15"), with no dropdown; a grey Today / This week button appears when navigated away.
- **Game card:** a status row (mono caption: time in `ink-muted`, live clock in `live`, final in `ink-soft`; broadcast or down-and-distance on the right in `ink-faint`) over two team lines. A team line is a 28px logo, 15px medium name, mono record (hidden while live), and the score on the right. The team with the ball gets a small triangle after its name pointing back at it. Only after the final does the losing team's name and score drop to `ink-soft` and its logo to 60% opacity; nothing dims while a game is live.
- **Section heading (`SectionHeader`):** a `section` title only. No live dots anywhere: a blue clock and the `live-card` outline mark live games.
- **Game hero:** one plain `panel` card. Teams sit at the outer edges and scores toward the middle, with the clock or start time between them, so the card uses its full width. From 1280px a side is one line (96px logo, name with its follow star and record, score); below that the name drops under the logo and score. The page starts with this card: no back button, league link or share button. A game's event name (a bowl) is in Game info. No team-colour shading.
- **Tabs:** an outlined switcher in the app bar and pills for small view switches (`Segmented`); underline tabs for page sections (sport page, Game, Team, Player).
- **Buttons:** white primary (`btn-primary`), grey secondary (`btn`), accent for commit actions. 34px tall, 14px medium label.
- **Tables:** Standings uses open hairline tables on `ground` with no outer card, division headings above a `line-strong` rule, and mono column headers.
- **States:** `Loading` skeletons match the card height; `ErrorState` names ESPN and offers Try again; `Empty` is a dashed box with one short sentence.

## Do's and Don'ts

- Do say less: a title, then the data. Use sentence case except for league abbreviations.
- Do show local times (`time()`).
- Don't show ESPN's name, logo or copy in the UI except in error messages that say where data failed to load.
- Don't put drop shadows on cards or animate hover states.
- Check changes at 1440×900 and 393×852 with `ui-check` before calling them done.
