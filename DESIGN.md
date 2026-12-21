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
    fontFamily: Outfit
    fontSize: 54px
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: -0.03em
  sans:
    fontFamily: Inter
    fontFeature: '"cv05", "cv11", "ss03", "ss07"'
  mono:
    fontFamily: JetBrains Mono
  title:
    fontFamily: Outfit
    fontSize: 24px
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: -0.03em
  section:
    fontFamily: Outfit
    fontSize: 20px
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: -0.03em
  score:
    fontFamily: Outfit
    fontSize: 28px
    fontWeight: 500
    lineHeight: 1
    letterSpacing: -0.03em
  lead:
    fontFamily: Inter
    fontSize: 18px
    letterSpacing: -0.011em
  body:
    fontFamily: Inter
    fontSize: 15px
    lineHeight: 22px
    letterSpacing: -0.007em
  ui:
    fontFamily: Inter
    fontSize: 14px
    lineHeight: 1.4
    letterSpacing: -0.007em
  label:
    fontFamily: Inter
    fontSize: 13px
  caption:
    fontFamily: JetBrains Mono
    fontSize: 12px
  heading:
    fontFamily: Outfit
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

Scores is a dark, quiet scoreboard for the website (`src/`) and the iOS app (`mobile/`). It follows the Scores design system canvas: a black ground, flat panels outlined by a hairline, white ink stepped down for hierarchy, Outfit for titles and scores, Inter for everything else, and JetBrains Mono for clocks and small numbers. Colour carries meaning only. The website uses the tokens directly (Tailwind `@theme` in `src/index.css`, same names as the canvas). The iOS app uses the same colours (`mobile/src/theme.ts`) but keeps native fonts and controls.

## Colors

- `ground` is the page; `panel` is every card, the app bar and the split-view list pane; `raised` is a field inside a panel; `selected` is the active pill or row; `control` fills secondary buttons, the day stepper and segmented tracks.
- Text steps down through `ink`, `ink-soft` (secondary text, inactive nav, the losing team after the final), `ink-muted` (metadata, captions) and `ink-faint` (records, broadcast names, disabled).
- `accent` is the one accent in a view: live games (`live` is an alias), focus rings, and commit actions. Don't add a second accent colour.
- `good`, `warn` and `bad` are for status only: wins and positive margins, warnings and questionable players, losses, injuries, errors and destructive actions. Never use `live` for a loss.
- Team colours stay out of the chrome. They appear only in data (the field graphic, team and player page headers) through `readable()`.
- Don't add one-off hexes. A new colour becomes a token on the canvas, in `@theme` and in `mobile/src/theme.ts`.

## Typography

- Inter is set with stylistic sets `cv05`, `cv11`, `ss03` and `ss07` on the root; the self-hosted Inter subset keeps them.
- Page titles use `title` (the `PageHeader`, a sport's name). Section headings use `section`. Product pages never use `heading` or `display` sizes; those are for marketing only.
- Scores and big stat values use the `score` utility (Outfit, tabular figures). Game cards set scores at `score` size; the game hero scales them up.
- Clocks, records, broadcast names and table headers are mono at `caption` size.
- Weights never go above 600. Titles are 500; card titles are 600 Inter.
- Headings carry no game counts and no links to other pages. The only control beside a section heading is the phone "See all".

## Layout

- Content sits in the `page` container (`max-w-page`) with 40px desktop gutters and 12–16px phone gutters.
- Home and sport Scores pages: `PageHeader` (Home only, the day's name with no lead line), then Following, Live, then each sport (or each day for football). Every section starts its own row; sections are 48px apart on desktop and 40px on phones.
- Game cards are 4 across on desktop with 15px gaps, 2 across on tablets, and stacked one per row 8px apart on phones.
- On phones a section with more than four games shows three and a "See all N" button.
- Schedule lists each day under a `section` heading as compact matchup cards, two across on desktop: teams and scores on the left, status and channel in a narrow column on the right.
- Only Team is a split view (list left, detail right from 1024px). No page has a sidebar.
- Routes: `/:league` (Scores), `/:league/:section` (Schedule, Standings, Stats), `/:league/game/:id`, `/:league/team/:id`, `/:league/player/:id`.

## Elevation & Depth

- Cards are flat: a 1px `line` border on `panel`, no drop shadow. Hover raises the border to `line-strong` or the fill one step; there is no hover transition.
- Only menus and popovers cast a shadow (`shadow-pop`).
- Focus is a 2px `accent` outline with a 2px offset.

## Shapes

- `card` for cards and the phone app bar, `frame` for the desktop app bar, `control` for buttons, pills, inputs and the day stepper, `chip` for segments and small inner buttons, `pill` for round icon buttons.
- Team logos stand on their own with no backing circle or border; a missing logo leaves its space empty.

## Components

- **App bar:** a floating `panel` bar the width of the content column: scoreboard mark with the "Scores" wordmark, NFL/CFB/NBA pills (`selected` when active), then a search icon (it opens the search dialog; "/" and ⌘K also open it) and a settings icon. The scoreboard mark is small, about the wordmark's cap height. On phones the wordmark hides. There is no bottom tab bar.
- **PageHeader:** a `title` heading with controls on the right. No lead line.
- **Day stepper (`PeriodStepper`):** a `control` pill with previous and next arrows around a 14px medium label ("Mon, Dec 21"). Football uses the same stepper with the week label ("Week 15"), with no dropdown; a grey Today / This week button appears when navigated away.
- **Game card:** a status row (mono caption: time in `ink-muted`, live clock in `live` with a glowing dot, final in `ink-soft`; broadcast or down-and-distance on the right in `ink-faint`) over two team lines. A team line is a 28px logo, 15px medium name, mono record (hidden while live), and the score on the right. The team with the ball gets a small triangle after its name pointing back at it. Only after the final does the losing team's name and score drop to `ink-soft` and its logo to 60% opacity; nothing dims while a game is live.
- **Section heading (`SectionHeader`):** a `section` title only. The Live heading has a live dot.
- **Game hero:** one plain `panel` card. Each side packs toward the middle (logo, name with its follow star, then the score), so scores sit beside their teams and spare width goes to the edges. No team-colour shading.
- **Tabs:** pills in the app bar and for small view switches (`Segmented`); underline tabs for page sections (sport page, Game, Team, Player).
- **Buttons:** white primary (`btn-primary`), grey secondary (`btn`), accent for commit actions. 34px tall, 14px medium label.
- **Tables:** Standings uses open hairline tables on `ground` with no outer card, division headings above a `line-strong` rule, and mono column headers.
- **States:** `Loading` skeletons match the card height; `ErrorState` names ESPN and offers Try again; `Empty` is a dashed box with one short sentence.

## Do's and Don'ts

- Do say less: a title, then the data. Use sentence case except for league abbreviations.
- Do show local times (`time()`).
- Don't show ESPN's name, logo or copy in the UI except in error messages that say where data failed to load.
- Don't put drop shadows on cards or animate hover states.
- Check changes at 1440×900 and 393×852 with `ui-check` before calling them done.
