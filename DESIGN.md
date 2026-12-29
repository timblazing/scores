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
  field: "#1b1b20"
  band: "#222228"
  good: "#4cc38a"
  warn: "#f0b429"
  bad: "#ff6b61"
  idle: "#d4d4d8"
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
  figure:
    fontFamily: Sofia Sans Extra Condensed
    fontSize: 28px
    fontWeight: 900
    lineHeight: 1
  heading:
    fontFamily: Instrument Sans
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.4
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
  tab:
    fontFamily: Instrument Sans
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.4
  caption:
    fontFamily: Instrument Sans
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.4
  micro:
    fontFamily: Instrument Sans
    fontSize: 10px
    fontWeight: 500
    lineHeight: 1.4
  period:
    fontFamily: Sofia Sans Extra Condensed
    fontSize: 18px
    fontWeight: 900
    lineHeight: 1
  points:
    fontFamily: Sofia Sans Extra Condensed
    fontSize: 24px
    fontWeight: 900
    lineHeight: 1
  clock:
    fontFamily: Sofia Sans Extra Condensed
    fontSize: 30px
    fontWeight: 900
    lineHeight: 1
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

- The only dither there is. At most one per page, at the very top: solid behind the header, then dissolving in 4px squares (8×8 Bayer threshold plus a little value noise).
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
| Home, a sport (all four tabs) | The live game in the [top spot](#the-top-spot). Nobody you follow is live: no sky |
| Game | That game |
| Team, Player | The team |
| Fantasy | You left, your opponent right, seam = your win chance. Each side wears the NFL team of its top projected starter |
| Picks | Green for open legs on track (Active) or picks won (History), `quiet` for the rest |
| Search, Settings, first run | The teams you follow, side by side. None: `quiet` |

## The top spot

Only a live game with a followed team gets the scoreboard, on Home and on a sport's page. Several at once:

1. A game where either side has a 90% win chance or better steps aside, unless they all do.
2. Then the one that ends soonest in real time. A quarter of basketball is shorter than a quarter of football, and halftime counts its break.
3. Once shown, a game stays until it ends or becomes a blowout, so the top doesn't jump around.

Nobody you follow is playing: no scoreboard and no sky. The page starts with its lists.

## Following

The first list on Home and on a sport's Scores: one game per followed team, in this order: live, today's result, the next game on the schedule.

- A team with nothing scheduled is left out. If that leaves nothing, so is the section.
- Two followed teams playing each other share one row.
- The scoreboard game and the games in Following are not repeated anywhere else on the page.
- In every other list, live games come first.
- Home's sports always run NFL, NBA, CFB, whatever is live.

## The Game tab

A game's tabs are Game, Box score, Play-by-play and Team stats. Game answers "what's happening" from the top:

| | First | Then |
| --- | --- | --- |
| Live football | Field, down and spot, drive summary, This drive | Win chance, Scoring, Drives, Leaders, Odds, Season series, Game info |
| Live basketball | Shot map, Latest plays | Win chance, Scoring, Leaders, and the rest |
| Halftime, Final | Win chance | Scoring, then the rest |
| Before the game | Win chance and odds | Leaders, Injuries, Last games |

- Two columns from 1024px, before a game too (1.5 to 1, 48px apart): what's happening on the left, everything else on the right.
- Between drives (after a score, a punt or a kickoff) the last drive stays up, called "Last drive", with its result in place of down and spot. Never call it "This drive".
- Halftime and Final show no field, no "Now" and no possession mark.
- A block with no data is left out.
- Plays are a few plain words, "Eisenmenger to Stoffel, first down", with the yards on the right. Wording we can't shorten is shown as ESPN has it. Play-by-play keeps the full text.

## Similar colours

`docs/mockups/sky/pair.js` is the reference. Port it, don't redo it.

1. Tune both colours: keep the hue, and move the lightness until white text reads at 4.5:1 and the colour still shows on `ground`.
2. The followed team keeps its colour. If neither or both are followed, the home team does.
3. If the other team is closer than 0.15 (OKLab distance), it takes the first of these that is far enough: its alternate colour, a deeper or brighter take on its own, mid grey, dark grey. If none is, the farthest one.

The pair is the same in the sky and everywhere on the Game tab. Logos never change. Colour is never the only sign: away is always left and above the line, and both names are always written.

## Colors

- `ink` for text, rules and the selected mark; `mute` for the second line of anything; `line` between rows.
- `good`, `warn` and `bad` mean won, questionable and lost. They never decorate: point differences and clinch marks (x, z) stay plain. The one other use is a fantasy player's value going up or down.
- `idle` is a closed tab in the app's tab bar, over its glass. Nothing else.
- `field` is the football field and the basketball court; `band` is every other ten yards.
- `below` is the bar under zero, the smaller side of a comparison, court lines and the 50% line. `quiet` is also a timeout already used.
- `qb`, `rb`, `wr` and `te` mark fantasy positions, nothing else.
- Team colour appears in the sky and, on the Game tab, in the field, the shot map, the win-chance chart and the drives. Nowhere else.
- No one-off hexes: a new colour becomes a token on the canvas and in both clients.

## Typography

- Sofia Sans Extra Condensed 900, uppercase, for names, scores, page titles and the clock. Instrument Sans 500 and 600 for everything else, section titles too, in sentence case.
- 62px is the largest size there is. Every size is one of these; no others:

| Size | On the phone | For |
| --- | --- | --- |
| `score` 62 | 54 | The score at the top |
| `title` 62 | 46 | A page's title. On desktop a long player name uses 46 too |
| `name` 42 | 22 | A team in the scoreboard |
| `stat` 42 | 34 | The big numbers on Team, Player and Stats |
| `clock` 30 | 22 | The clock; on desktop also a drive's title and the wordmark |
| `figure` 28 | 28 | Percentages; on the phone also a drive's title and the wordmark |
| `points` 24 | 24 | List scores, leaders, totals by quarter |
| `row` 22 | 22 | A name in a list, scores under Scoring |
| `period` 18 | 18 | Small names and numbers: fantasy lineups, bar labels |
| `tab` 16 | 16 | Tabs, the line under a page's title |
| `body` 15, `small` 14 | same | Text, and second lines and tables |
| `caption` 12, `micro` 10 | same | Labels under big stats; tab bar and chart labels |

- Sentence case everywhere it isn't condensed capitals, ESPN's words included: "Passing yards", "2026 regular season", "offensive tackle". Column heads are short capitals: LNG, IN20.
- Tables use tabular figures.
- Dates are short: "Sun, Dec 27". Times have AM or PM. A quarter and clock read "4th 0:55", never "4Q".
- A result puts the team the page or list is about first: a loss is "L 35–39".

## Layout

- Content is at most 1120px wide. Three equal columns on Home and a sport's Scores, two on Standings, Team and Player, one on phones.
- A page starts with its game, team, player or title, then underlined tabs, then sections. Home and a sport's Scores without a live game start with the lists, right under the header.
- Home has no title. In the app, Picks, Search and Settings have none either.
- Every section starts with a Heading and sits straight on `ground`. A list with no heading of its own has a hairline over it instead.
- List rows have 10px above and below; a player or team row is at least 56px. Stat tables are tighter.
- In every list, hairlines sit only between rows: none after the last one showing, with or without a button or a total under it. On the website, hovering the last row still lights a line under it, like the others.

## Elevation & Depth

Flat: no cards, borders around groups, shadows or glows. The one floating thing is the phone tab bar.

## Shapes

Square, down to the switches on the website. Only buttons and the phone tab bar are pills.

## Components

- **SiteHeader:** no background. Mark and "Scores", then Today, NFL, CFB, NBA, with search and settings on the right, as wide as the content. Phones reach Today through the mark.
- **TabBar:** the floating pill at the bottom of the app: Scores, Fantasy, Picks, Search, Settings. iOS draws it as its own glass, so `bar` is only for the mockups; the icons, labels and their colours are ours.
- **PhoneBar:** back, and one action, on the solid part of the sky. On the website, only Team and Player have it.
- **Live block:** quarter and clock in `ground` on a square `ink` block: "1st 4:21", "Half", "End 1st", "OT 2:05", "Delay". It's what says live everywhere; nothing else is on white but the main button.
- **Scoreboard:** two TopTeams around the live block. On the phone, logo and score share a line, with the name, record and timeouts under them, then a hairline with down and spot on the left and the channel on the right. Names are never cut off. Football shows a possession mark by the name and three marks for timeouts left, only when ESPN sends them. With no down to show, the hairline goes and the channel sits under the clock. A live game's own page has neither: the field says it.
- **Pinned score (app):** once the scoreboard has scrolled away, the bar keeps logos, scores and the live block, with the down and spot under it in `mute` while a drive is being played ("2nd & 10, JMU 25"). Too narrow for that line: it's left out, never cut.
- **GameRow:** two team lines on the left; live block, start time or Final on the right with the channel under it. Hairlines sit only between stacked games within a section (never after the last game, and never under a single-row desktop Following strip) and stay the same on hover. Start times are `mute`. No star inside Following. The loser after a final is dimmed.
- **College names:** in lists and standings, a college whose name doesn't fit goes by ESPN's abbreviation ("MSST"), never a cut-off name or a second line.
- **Heading:** a 15px `mute` title with no line under it, and "See all" or a note on the right. It stays quieter than the games under it.
- **Tab:** selected is a 2px white underline, for page sections, conferences and views alike.
- **Button:** white for the one main action, `fill` for the rest. 36px high; 50px when it fills the bottom of a first-run page.
- **Stat, Person, Stepper, Switch:** see the canvas.
- **Field:** seen from the sideline, a little narrower at the far side. The away team attacks right. End zones in team colour with the names, the drive as a bar with a gap at every play, a white line and square at the ball, the team's logo in a square above it, a dashed white first-down line, a line in team colour where the drive began, the red zone tinted `bad`. In the app the ball slides to its new spot; with Reduce Motion it jumps.
- **Play row:** what happened, with down, spot and clock under it and the yards on the right. A loss is `mute`. Under Scoring, a hairline also parts the first play from the points by quarter.
- **Shot map:** the whole court, away shooting left. A filled square went in, an outlined one missed, and the latest is bigger with a white edge. No free throws.
- **Leaders:** one row per stat, its name between the two numbers. Under each number: the player, then their position and the rest of their line in `mute` ("10/17, 2 TD, 2 INT"). No photos. A line with nothing to add is left out. A stat nobody has yet is left out.
- **Win-chance chart:** both percentages over it, then a white line with a solid fill to the 50% line in the leading team's colour. It's as wide as the whole game by the game clock, so what hasn't been played stays empty; overtime adds its own column. Scores are marked where there's room. No boxes behind labels.
- **Other charts:** solid bars, white (grey below zero). Drives use the two team colours, with scoring drives at full strength and the rest at 60%.
- **Standings:** teams that are out are dimmed, and a dashed rule marks the playoff cut.
- **Dimming:** there is one level, 50%: the loser after a final, a team that's out, a fantasy starter who's behind, and a league or team you haven't picked.

## Do's and Don'ts

- Do say less: a name, then the data.
- Do check each screen against its mockup at 1280 and 393 wide.
- Don't use dither outside the sky.
- Don't put two skies on one page, or a sky on Home or a sport without a live followed game.
- Don't show ESPN's name or logo, except in an error that says where data failed to load.
