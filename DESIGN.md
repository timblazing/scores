---
version: alpha
name: Scores
description: A dark scoreboard lit by whoever the page is about. One dithered band of team colour at the top, big condensed names and scores, flat lists on black.
colors:
  ground: "#0a0a0c"
  ink: "#ffffff"
  mute: "#9b9ba3"
  line: "rgba(255,255,255,0.11)"
  fill: "rgba(255,255,255,0.12)"
  bar: "rgba(38,38,42,0.82)"
  quiet: "#3d3d45"
  below: "#6a6a72"
  good: "#4cc38a"
  warn: "#f0b429"
  bad: "#ff6b61"
  qb: "#f5867c"
  rb: "#74d69c"
  wr: "#8db6f5"
  te: "#ecc35e"
typography:
  score:
    fontFamily: Sofia Sans Extra Condensed
    fontSize: 62px
    fontWeight: 900
    lineHeight: 1
  name:
    fontFamily: Sofia Sans Extra Condensed
    fontSize: 42px
    fontWeight: 900
    lineHeight: 1
  section:
    fontFamily: Sofia Sans Extra Condensed
    fontSize: 28px
    fontWeight: 900
    lineHeight: 1
  row:
    fontFamily: Sofia Sans Extra Condensed
    fontSize: 22px
    fontWeight: 900
    lineHeight: 1
  body:
    fontFamily: Instrument Sans
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.4
  small:
    fontFamily: Instrument Sans
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.4
rounded:
  none: 0px
  pill: 99px
spacing:
  gutter: 80px
  gutter-phone: 16px
  column: 48px
  row: 10px
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
    rounded: "{rounded.pill}"
  button-quiet:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
  phone-tab-bar:
    backgroundColor: "{colors.bar}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
---

# Scores design: Sky

Mockups of every screen, with working code for the dither and the colour rule: [`docs/mockups/sky`](docs/mockups/sky/README.md). Canvas: https://doop.design/c/DSaFvbemQ0

## Overview

The page belongs to whoever is playing. A band of their colours sits at the top and dissolves in square pixels before the first name or number. Everything under it is black, white and flat: condensed capitals for names and scores, a quiet sans for the rest, hairlines between rows. No cards and no accent colour.

The website and the iPhone app share the colours, type and layout. The app keeps native switches, menus, keyboard and gestures.

## The sky

- One per page, at the very top: solid behind the header, then dissolving in 4px squares (8×8 Bayer threshold plus a little value noise).
- It ends above the first logo, name or number. Never cut a box out of it for text, and never put text on the dissolving part.

| | Solid to | Gone by | Content from |
| --- | --- | --- | --- |
| Website | 70px | 176px | 188px |
| Phone, tab page | 46px | 128px | 132px |
| Phone, page with a back button | 92px | 164px | 170px |

- **Before a game:** both team colours, darkened (`dusk`). **Live:** full colour. **Final:** the winner's colour across the whole width.
- The seam between the two colours is the away team's win chance, measured from the left. Use ESPN's live number, then the moneyline before kickoff, then the middle.
- On the website a live sky drifts slowly and its seam follows the win chance. It stands still for reduced motion and on hidden pages.
- In the app the sky stands still, live or not, so scrolling stays smooth and the phone cool. It's drawn again only when its colours change or the win chance moves by a whole percent. It scrolls away with the page, and `ground` closes over the status bar behind it.

| Page | Whose sky |
| --- | --- |
| Home, Game | The game at the top |
| A sport, all four tabs | That sport's top game |
| Team, Player | The team |
| Fantasy | You left, your opponent right, seam = your win chance. Each side wears the NFL team of its top projected starter |
| Picks | Green for open legs on track (Active) or picks won (History), `quiet` for the rest |
| Search, Settings, first run | The teams you follow, side by side. None: `quiet` |

## The top spot

The game at the top of Home and of each sport, in this order:

1. A live game with a followed team
2. A followed team playing later today
3. The closest live game (win chance nearest 50%)
4. The next game to start
5. The latest final

Several followed teams at once: live beats upcoming, then the closest game, then the earliest start. The others go to the top of their sport's list.

## Similar colours

`docs/mockups/sky/pair.js` is the reference. Port it, don't redo it.

1. Tune both colours: keep the hue, and move the lightness until white text reads at 4.5:1 and the colour still shows on `ground`.
2. The followed team keeps its colour. If neither or both are followed, the home team does.
3. If the other team is closer than 0.15 (OKLab distance), it takes the first of these that is far enough: its alternate colour, a deeper or brighter take on its own, mid grey, dark grey. If none is, the farthest one.

The pair is the same in the sky, the win-chance chart and the drives. Logos never change. Colour is never the only sign: away is always left and above the line, and both names are always written.

## Colors

- `ink` for text, rules and the selected mark; `mute` for the second line of anything; `line` between rows.
- `good`, `warn` and `bad` mean won, questionable and lost. They never decorate.
- `below` is the bar under zero and the smaller side of a comparison.
- `qb`, `rb`, `wr` and `te` mark fantasy positions, nothing else.
- Team colour appears in the sky, the win-chance chart and the drives. Nowhere else.
- No one-off hexes: a new colour becomes a token on the canvas and in both clients.

## Typography

- Sofia Sans Extra Condensed 900, uppercase, for names, scores, headings and the clock. Instrument Sans 500 and 600 for everything else, in sentence case.
- 62px is the largest size there is. On the phone: scores 54, page titles 46, names 28. The clock is 36 (28 on the phone) and list scores are 24.
- Tables use tabular figures.
- Dates are short: "Sun, Dec 27".

## Layout

- Content is at most 1120px wide. Three equal columns on Home and a sport's Scores, two on Standings, Team and Player, one on phones.
- A page starts with its game, team, player or title, then underlined tabs, then sections.
- Home has no title. In the app, Picks, Search and Settings have none either.
- Every section starts with a Heading and sits straight on `ground`.

## Elevation & Depth

Flat: no cards, borders around groups, shadows or glows. The one floating thing is the phone tab bar.

## Shapes

Square, down to the switches on the website. Only buttons and the phone tab bar are pills.

## Components

- **SiteHeader:** no background. Mark and "Scores", then Today, NFL, CFB, NBA, with search and settings on the right, as wide as the content. Phones reach Today through the mark.
- **TabBar:** the floating pill at the bottom of the app: Scores, Fantasy, Picks, Search, Settings. iOS draws it as its own glass, so `bar` is only for the mockups; the icons, labels and their colours are ours.
- **PhoneBar:** back, and one action, on the solid part of the sky. On the website, only Team and Player have it.
- **TopTeam:** two of these around the clock make the game at the top.
- **GameRow:** two team lines on the left; clock, start time or Final on the right with the quarter or channel under it. Only the loser after a final is dimmed, to 50%.
- **Heading:** title over a 2px white rule, with an optional note on the right.
- **Tab:** selected is a 2px white underline, for page sections, conferences and views alike.
- **Button:** white for the one main action, `fill` for the rest.
- **Stat, Person, Stepper, Switch:** see the canvas.
- **Win-chance chart:** white line, dithered fill in the leading team's colour, a white square and the score at each scoring play. No boxes behind labels.
- **Other charts:** solid bars, white (grey below zero). Drives use the two team colours, with scoring drives at full strength and the rest at 60%.
- **Standings:** teams that are out are dimmed, and a dashed rule marks the playoff cut.

## Do's and Don'ts

- Do say less: a name, then the data.
- Do check each screen against its mockup at 1280 and 393 wide.
- Don't use dither outside the sky and the win-chance chart.
- Don't put two skies on one page.
- Don't show ESPN's name or logo, except in an error that says where data failed to load.
