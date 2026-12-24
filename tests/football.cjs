// Ball position for the live football field (shared/football.ts).
const assert = require('node:assert/strict')
const { load } = require('./load.cjs')
const { driveBars, liveDrive, shortScore } = load('shared/football.ts')

const away = { id: '1', abbr: 'KC' }
const home = { id: '2', abbr: 'BUF' }
const game = { league: 'nfl', state: 'in', away, home }
const live = (team, end) => ({
  drives: { current: { team: { id: team }, description: '5 plays, 40 yards', start: { text: 'KC 25' }, plays: [{ id: 'p1', text: 'Run', end: { team: { id: team }, ...end } }] } },
})

let drive = liveDrive(live('1', { possessionText: 'BUF 35', down: 2, distance: 7, shortDownDistanceText: '2nd & 7' }), game)
assert.equal(drive.team, away)
assert.deepEqual([drive.start, drive.ball, drive.firstDown, drive.down], [25, 65, 72, '2nd & 7'], 'the away team moves right')

drive = liveDrive(live('2', { possessionText: 'BUF 35', down: 1, distance: 10, shortDownDistanceText: '1st & 10' }), game)
assert.deepEqual([drive.ball, drive.firstDown], [65, 55], 'the home team moves left')

drive = liveDrive(live('1', { possessionText: 'BUF 4', down: 1, distance: 4, shortDownDistanceText: '1st & Goal' }), game)
assert.equal(drive.firstDown, undefined, 'no first-down line on goal to go')

assert.equal(liveDrive(live('1', {}), { ...game, state: 'post' }), undefined, 'only live games have a drive')
assert.equal(liveDrive({}, game), undefined, 'no drive data yet')

const bar = (id, team, from, to, more) => ({ id, team: { id: team }, start: { text: from, period: { number: 2 }, clock: { displayValue: '4:10' } }, end: { text: to }, ...more })
const scored = bar('d1', '1', 'KC 20', 'BUF 0', { isScore: true, displayResult: 'Touchdown' })
const going = { ...bar('d2', '2', 'BUF 30', 'BUF 30'), end: undefined, plays: [{ end: { possessionText: 'KC 40' } }] }
let bars = driveBars({ drives: { previous: [scored, going], current: going } }, game)
assert.deepEqual(bars.map((b) => [b.id, b.from, b.to, b.result, b.scored, b.live]), [['d2', 70, 40, 'Now', false, true], ['d1', 20, 100, 'Touchdown', true, false]], 'newest first, the live drive once')
bars = driveBars({ drives: { previous: [scored], current: bar('d2', '2', 'BUF 30', 'BUF 28', { result: 'END OF HALF', displayResult: 'End Of Half' }) } }, game)
assert.deepEqual([bars[0].result, bars[0].live], ['End of half', false], 'a drive that ended the half is not live')
assert.deepEqual(driveBars({}, game), [], 'no drives yet')

for (const [text, short] of [
  ['Micah Hudson 2 Yd pass from Tommy Castellanos (Stone Harrington Kick)', 'Hudson 2 yd pass from Castellanos'],
  ['Stone Harrington 44 Yd Field Goal', 'Harrington 44 yd field goal'],
  ['E.Medders run for 39 yds for a TD', 'Medders 39 yd run'],
])
  assert.equal(shortScore(text), short)
console.log('Football: live ball position, drive bars and scoring text passed')
