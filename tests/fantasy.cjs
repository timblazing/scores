// The iOS app's Fantasy tab: which playoff round a week is, and whose colours a matchup wears.
const assert = require('node:assert/strict')
const { load } = require('./load.cjs')
const { playoffRound } = load('mobile/src/lib/sleeper.ts')
const { matchupSky, winChance } = load('mobile/src/lib/fantasyMatchup.ts')

const league = (playoffTeams, playoffRounds = 0) => ({ playoffWeekStart: 15, playoffTeams, playoffRounds })
const names = (l) => [14, 15, 16, 17, 18].map((week) => playoffRound(l, week)?.name)
assert.deepEqual(names(league(4)), [undefined, 'Semifinals', 'Final', undefined, undefined])
assert.deepEqual(names(league(6)), [undefined, 'Quarterfinals', 'Semifinals', 'Final', undefined])
assert.deepEqual(names(league(4, 1)), [undefined, 'Semifinals', 'Final', 'Final', 'Final'])
assert.deepEqual(names(league(4, 2)), [undefined, 'Semifinals', 'Semifinals', 'Final', 'Final'])

const lions = { abbr: 'DET', color: '#0076b6', altColor: '#bbbbbb' }
const chiefs = { abbr: 'KC', color: '#e31837', altColor: '#ffb612' }
const players = new Map([['goff', { team: 'DET' }], ['kelce', { team: 'KC' }]])
const side = (id, state, points, projected, total = points) => ({ total, starters: [{ id, points, projection: 20, game: { state, home: lions, away: chiefs } }], bench: [], projected, done: state === 'post' })

const live = matchupSky(side('goff', 'in', 10, 120), side('kelce', 'in', 8, 100), players)
assert.equal(live.colors.length, 2)
assert.equal(live.stops[0] * 100, winChance(side('goff', 'in', 10, 120), side('kelce', 'in', 8, 100)))
assert.ok(live.stops[0] > 0.5)
const before = matchupSky(side('goff', 'pre', 0, 120), side('kelce', 'pre', 0, 100), players)
assert.notEqual(before.colors[0], live.colors[0])
assert.deepEqual(matchupSky(side('goff', 'post', 10, 10), side('kelce', 'post', 30, 30), players).colors, [live.colors[1]])
assert.deepEqual(matchupSky(side('goff', 'post', 10, 10, 40), side('kelce', 'post', 30, 30), players).colors, [live.colors[0]], 'a commissioner total decides the winner')
assert.equal(matchupSky(side('goff', 'in', 10, 120), undefined, players).colors.length, 1)
console.log('Fantasy: playoff rounds and matchup skies passed')
