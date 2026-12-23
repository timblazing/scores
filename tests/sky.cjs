// Team colours, win chance and the top game (shared/pair.ts, sky.ts, espn.ts, scoresFeed.ts).
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { load } = require('./load.cjs')
const reference = new Function(`${readFileSync('docs/mockups/sky/pair.js', 'utf8')}; return PAIR`)()
const teams = require('./fixtures/team-colors.json')
const cache = new Map()
const { pair, dusk, dist } = load('shared/pair.ts', cache)
const { gameSky } = load('shared/sky.ts', cache)
const { awayChance, getScoreboard, getSummary, setEspnFetch } = load('shared/espn.ts', cache)
const { topGame } = load('shared/scoresFeed.ts', cache)

const whiteContrast = (hex) => 1.05 / (reference.lum(hex) + 0.05)
let count = 0
for (const [league, colors] of Object.entries(teams)) {
  const list = Object.entries(colors).map(([abbr, [color, altColor]]) => ({ abbr, color, altColor }))
  for (const away of list)
    for (const home of list) {
      if (away === home) continue
      for (const keep of ['away', 'home']) {
        const name = `${league} ${away.abbr} at ${home.abbr}, ${keep} keeps`
        const got = pair(away, home, keep)
        const want = reference.pair({ c: away.color, c2: away.altColor }, { c: home.color, c2: home.altColor }, keep)
        assert.deepEqual(got, { away: want.a, home: want.h }, `${name}: differs from the mockup's rule`)
        for (const c of [got.away, got.home]) {
          assert.ok(whiteContrast(c) >= 4.5, `${name}: white on ${c} is ${whiteContrast(c)}`)
          assert.equal(dusk(c), reference.dusk(c))
        }
        assert.ok(dist(got.away, got.home) >= 0.14, `${name}: ${got.away} and ${got.home} are too close`)
        count++
      }
    }
}
console.log(`Sky: ${count} colour pairings passed`)

const today = '20261103'
const fav = (id) => ({ league: 'nfl', id, abbr: '', name: '' })
const game = (id, state, time, away, home, extra) => ({
  id, league: 'nfl', state, date: `2026-11-${time}:00`, detail: state === 'post' ? 'Final' : '',
  away: { id: away, color: '#0076b6', altColor: '#bbbbbb' }, home: { id: home, color: '#da291c', altColor: '#000000' }, ...extra,
})
const top = (games, favs = []) => topGame(games, favs.map(fav), today)?.id
{
  const close = game('close', 'in', '03T12:00', '1', '2', { homeWin: 0.52 })
  const mine = game('mine', 'in', '03T12:00', '3', '4', { homeWin: 0.95 })
  const mineToo = game('mineToo', 'in', '03T13:00', '5', '6', { homeWin: 0.3 })
  const unknown = game('unknown', 'in', '03T11:00', '7', '8')
  const later = game('later', 'pre', '03T20:00', '9', '10')
  const soon = game('soon', 'pre', '03T18:00', '11', '12')
  const nextWeek = game('nextWeek', 'pre', '10T18:00', '13', '14')
  const old = game('old', 'post', '01T18:00', '15', '16')
  const recent = game('recent', 'post', '02T18:00', '17', '18')
  const postponed = game('postponed', 'post', '03T18:00', '19', '20', { detail: 'Postponed' })
  const all = [old, recent, postponed, nextWeek, later, soon, unknown, close, mineToo, mine]
  assert.equal(top(all, ['4', '9']), 'mine', 'a followed live game beats a closer one and a followed game later')
  assert.equal(top(all, ['4', '5']), 'mineToo', 'two followed teams live: the closer game')
  assert.equal(top(all, ['7', '4']), 'mine', 'an unknown win chance is not a close game')
  assert.equal(top(all, ['9']), 'later', 'a followed team later today beats live games')
  assert.equal(top(all, ['9', '11']), 'soon', 'then the earliest start')
  assert.equal(top(all, ['13', '17']), 'close', 'a followed team on another day does not jump the queue')
  assert.equal(top(all), 'close', 'none followed: the closest live game')
  assert.equal(top([old, nextWeek, recent]), 'nextWeek', 'no games today: the next to start')
  assert.equal(top([old, postponed, recent]), 'recent', 'only finals: the latest one played')
  assert.equal(topGame([close], [{ ...fav('1'), league: 'nba' }], today).id, 'close', 'ids are per league')
  assert.equal(top([]), undefined)
  console.log('Sky: top game passed')

  assert.equal(awayChance({ ...close, odds: { awayML: '-500', homeML: '+400' } }), 0.48, 'the live number beats the moneyline')
  const line = (awayML, homeML) => awayChance({ ...later, odds: { awayML, homeML } })
  assert.equal(line('-110', '-110'), 0.5, 'the margin is removed')
  assert.ok(Math.abs(line('+288', '-359') - 0.248) < 0.001)
  assert.equal(line('EVEN', '+100'), 0.5)
  assert.equal(line('OFF', '-110'), undefined)
  assert.equal(line(undefined, '-110'), undefined)

  const colors = pair(close.away, close.home)
  assert.deepEqual(gameSky(close, []), { colors: [colors.away, colors.home], stops: [0.48], live: true })
  assert.deepEqual(gameSky(later, []), { colors: [dusk(colors.away), dusk(colors.home)], stops: [0.5], live: false }, 'nothing known: the middle')
  const final = (a, h) => gameSky({ ...recent, away: { ...recent.away, score: a }, home: { ...recent.home, score: h } }, [])
  assert.deepEqual(final('10', '9').colors, [colors.away], "a final is all the winner's")
  assert.deepEqual(final('9', '10').colors, [colors.home])
  assert.deepEqual(final('9', '9').stops, [0.5], 'a tie is split')
  console.log('Sky: win chance and colours passed')
}

// The feed, in ESPN's shape (college football, 2026-12-23).
const event = (state) => ({
  id: '1', date: '2026-12-23T22:00Z', status: { type: { state } },
  competitions: [{
    competitors: [{ homeAway: 'home', team: { id: '1' } }, { homeAway: 'away', team: { id: '2' } }],
    situation: { lastPlay: { probability: { tiePercentage: 0, homeWinPercentage: 0.9716, awayWinPercentage: 0.0284 } } },
    odds: [{ moneyline: { home: { close: { odds: '-177' }, open: { odds: '-120' } }, away: { close: { odds: '+148' }, open: { odds: '-102' } } } }],
  }],
})
;(async () => {
  const reply = (body) => setEspnFetch(async () => ({ ok: true, json: async () => body }))
  reply({ events: [event('in'), event('pre')] })
  const [live, pre] = (await getScoreboard('cfb')).games
  assert.equal(live.homeWin, 0.9716)
  assert.equal(pre.homeWin, undefined, 'only live games have a live win chance')
  assert.ok(Math.abs(awayChance(pre) - 0.387) < 0.001, 'moneylines come from the current line, not the opener')
  const { competitions } = event('in')
  const header = { id: '1', competitions: [{ ...competitions[0], situation: undefined, status: { type: { state: 'in' } } }] }
  reply({ header, winprobability: [{ homeWinPercentage: 0.5 }, { homeWinPercentage: 0.8 }] })
  assert.equal((await getSummary('cfb', '1')).game.homeWin, 0.8, 'the game page uses the latest play')
  console.log('Sky: ESPN win chance passed')
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
