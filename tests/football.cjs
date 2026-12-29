// Ball position for the live football field (shared/football.ts).
const assert = require('node:assert/strict')
const { load } = require('./load.cjs')
const { driveBars, driveView, shortDown, shortScore } = load('shared/football.ts')

const away = { id: '1', abbr: 'KC' }
const home = { id: '2', abbr: 'BUF' }
const game = { league: 'nfl', state: 'in', shortDetail: '4:10 - 2nd', away, home }
const at = (team, possessionText, down, distance, goal) => {
  const short = `${['1st', '2nd', '3rd', '4th'][down - 1]} & ${goal ? 'Goal' : distance}`
  return { team: { id: team }, possessionText, down, distance, shortDownDistanceText: short, downDistanceText: `${short} at ${possessionText}` }
}
const play = (id, type, start, end, more) => ({ id, type: { text: type }, text: type, start, end, ...more })
const live = (team, plays, more) => ({ drives: { current: { id: 'c', team: { id: team }, description: '2 plays, 40 yards, 0:00', plays, ...more } } })

// The drive on the field.
const run = play('p1', 'Rush', at('1', 'KC 25', 1, 10), at('1', 'KC 30', 2, 5))
const pass = play('p2', 'Pass Reception', at('1', 'KC 30', 2, 5), at('1', 'BUF 35', 2, 7))
let drive = driveView(live('1', [run, pass]), game)
assert.equal(drive.kind, 'now')
assert.equal(drive.team, away)
assert.deepEqual([drive.start, drive.ball, drive.firstDown, drive.title, drive.ticks], [25, 65, 72, '2nd & 7 at BUF 35', [30]], 'the away team moves right')
assert.equal(shortDown(drive), '2nd & 7, BUF 35')
assert.equal(drive.summary, '2 plays, 40 yards', 'no time when the clock stood still')
assert.deepEqual(drive.plays.map((p) => p.id), ['p2', 'p1'], 'newest first')

drive = driveView(live('2', [play('p', 'Rush', at('2', 'BUF 30', 1, 10), at('2', 'BUF 35', 1, 10))]), game)
assert.deepEqual([drive.dir, drive.start, drive.ball, drive.firstDown], [-1, 70, 65, 55], 'the home team moves left')

const timeout = play('t', 'Timeout', at('1', 'BUF 35', 2, 7), {})
drive = driveView(live('1', [run, pass, timeout]), game)
assert.deepEqual([drive.ball, drive.plays.length], [65, 2], 'a timeout keeps the spot and is not a play')

assert.equal(driveView(live('1', [play('p', 'Rush', at('1', 'BUF 9', 1, 9, true), at('1', 'BUF 4', 2, 4, true))]), game).firstDown, undefined, 'no first-down line on goal to go')

drive = driveView(live('2', [play('k', 'Kickoff', {}, at('1', 'KC 25', 1, 10))], { description: '0 plays, 0 yards, 0:00' }), game)
assert.deepEqual([drive.team, drive.kind, drive.start, drive.ball, drive.summary], [away, 'now', 25, 25, undefined], 'after a kickoff the ball belongs to the team that got it')

const touchdown = live('1', [run, play('p2', 'Rushing Touchdown', at('1', 'KC 30', 2, 5), {}, { scoringPlay: true })], { result: 'TD', displayResult: 'Touchdown', end: { text: 'BUF 3' } })
drive = driveView(touchdown, game)
assert.deepEqual([drive.kind, drive.title, drive.start, drive.ball, drive.firstDown], ['last', 'Touchdown', 25, 100, undefined], 'a finished drive is the last drive, and a touchdown reaches the goal line')
assert.equal(shortDown(drive), undefined, 'no down between drives')
assert.equal(shortDown(undefined), undefined)
const punt = play('p2', 'Punt', at('1', 'KC 30', 4, 5), at('2', 'BUF 20', 1, 10))
drive = driveView(live('1', [run, punt], { result: 'PUNT', displayResult: 'Punt', end: { text: 'KC 30' } }), game)
assert.deepEqual([drive.team, drive.title, drive.ball, drive.ticks], [away, 'Punt', 30, []], 'the punt itself is not part of the drive')

assert.equal(driveView(live('1', [run]), { ...game, shortDetail: 'Halftime' }), undefined, 'nobody has the ball at halftime')
assert.equal(driveView(live('1', [run]), { ...game, state: 'post' }), undefined, 'only live games have a drive')
assert.equal(driveView({}, game), undefined, 'no drive data yet')
assert.equal(driveView(live('1', []), game), undefined, 'a drive without plays')

const bar = (id, team, from, to, more) => ({ id, team: { id: team }, start: { text: from, period: { number: 2 }, clock: { displayValue: '4:10' } }, end: { text: to }, ...more })
const scored = bar('d1', '1', 'KC 20', 'BUF 0', { isScore: true, displayResult: 'Touchdown' })
const going = { ...bar('d2', '2', 'BUF 30', 'BUF 30'), end: undefined, plays: [{ type: { text: 'Rush' }, end: { possessionText: 'KC 40' } }] }
let bars = driveBars({ drives: { previous: [scored, going], current: going } }, game)
assert.deepEqual(bars.map((b) => [b.id, b.from, b.to, b.result, b.scored, b.live]), [['d2', 70, 40, 'Now', false, true], ['d1', 20, 100, 'Touchdown', true, false]], 'newest first, the live drive once')
bars = driveBars({ drives: { previous: [scored], current: bar('d2', '2', 'BUF 30', 'BUF 28', { result: 'END OF HALF', displayResult: 'End Of Half' }) } }, game)
assert.deepEqual([bars[0].result, bars[0].live], ['End of half', false], 'a drive that ended the half is not live')
assert.deepEqual(driveBars({ drives: { current: bar('d3', '1', 'KC 35', undefined, { end: undefined, plays: [play('k', 'Kickoff', {}, at('2', 'BUF 25', 1, 10))] }) } }, game), [], 'a kickoff is not a drive yet')
assert.deepEqual(driveBars({}, game), [], 'no drives yet')

for (const [text, short] of [
  ['Marvin Harrison Jr. 29 Yd pass from C.J. Stroud (Ka\'imi Fairbairn Kick)', 'Harrison Jr. 29 yd pass from Stroud'],
  ['T. Burgess pass to J. Shipp for 38 yds, for a TD (A. Burrell KICK)', 'Shipp 38 yd pass from Burgess'],
  ['B. Pribula sacked , B. Pribula fumbled, return 0 yards for a TD (J. Kleather KICK)', 'Fumble return'],
  ['R. Moore III pass intercepted, B. Kerperin return for 30 yds, Kyon Conyers Fumble Recovery in End Zone (JJ Schlenhardt Kick)', 'Conyers fumble recovery'],
  ['Sonny Styles 57 Yd Fumble Return (Drew Stevens Kick)', 'Styles 57 yd fumble return'],
  ['James Jennette 0 Yd Fumble Return (Kian Afrookhteh Kick)', 'Jennette fumble return'],
  ['Ted Hurst III 5 Yd pass from Baker Mayfield PAT Attempt Blocked. Recovered by C. Awuzie.', 'Hurst III 5 yd pass from Mayfield'],
  ['J. Kleather 33 yd FG GOOD', 'Kleather 33 yd field goal'],
  ['Team Safety ', 'Safety'],
  ['Micah Hudson 2 Yd pass from Tommy Castellanos (Stone Harrington Kick)', 'Hudson 2 yd pass from Castellanos'],
  ['Stone Harrington 44 Yd Field Goal', 'Harrington 44 yd field goal'],
  ['E.Medders run for 39 yds for a TD', 'Medders 39 yd run'],
])
  assert.equal(shortScore(text), short)
console.log('Football: drives on the field, drive bars and scoring text passed')

// What players' pages and rosters say (shared/players.ts).
const { ownResult, rosterGroup, rosterMeta, seasonStats, statHead } = load('shared/players.ts')
assert.equal(ownResult({ gameResult: 'L', score: '39-35' }), 'L 35–39', 'a loss puts its own team first')
assert.equal(ownResult({ gameResult: 'W', score: '39-35' }), 'W 39–35')
assert.equal(ownResult({ gameResult: 'L', score: '27-24 OT' }), 'L 24–27 OT')
assert.equal(ownResult({ gameResult: 'T', score: '20-20' }), 'T 20–20')
assert.equal(ownResult({}), '')
assert.equal(rosterGroup('injuredReserveOrOut'), 'Injured reserve or out')
assert.equal(rosterGroup('somethingNew'), 'Something new')
assert.equal(rosterMeta({ jersey: '77', position: { displayName: 'Offensive Tackle' }, displayHeight: `6' 6"` }), `#77, offensive tackle, 6' 6"`)
assert.equal(rosterMeta({ position: { displayName: 'Defensive Tackle' } }), 'Defensive tackle')
assert.equal(statHead('LONG'), 'LNG')
assert.deepEqual(
  seasonStats([{ name: 'rushingAttempts', displayValue: '200', rank: 60, rankDisplayValue: '60th' }, { name: 'rushingYards', displayValue: '1,000', rank: 3, rankDisplayValue: '3rd' }]),
  [{ value: '1,000', label: 'Rushing yards, 3rd' }, { value: '200', label: 'Carries' }],
)
