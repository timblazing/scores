// Ball position for the live football field (shared/football.ts).
const assert = require('node:assert/strict')
const { load } = require('./load.cjs')
const { liveDrive } = load('shared/football.ts')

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
console.log('Football: live ball position passed')
