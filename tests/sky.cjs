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
const { topGame, minutesLeft } = load('shared/scoresFeed.ts', cache)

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

const fav = (id) => ({ league: 'nfl', id, abbr: '', name: '' })
const game = (id, state, time, away, home, extra) => ({
  id, league: 'nfl', state, date: `2026-11-${time}:00`, detail: state === 'post' ? 'Final' : '',
  away: { id: away, color: '#0076b6', altColor: '#bbbbbb' }, home: { id: home, color: '#da291c', altColor: '#000000' }, ...extra,
})
const top = (games, favs = [], shown) => topGame(games, favs.map(fav), shown)?.id
{
  const close = game('close', 'in', '03T12:00', '1', '2', { homeWin: 0.52, period: 1, clock: '4:21' })
  const later = game('later', 'pre', '03T20:00', '9', '10')
  const recent = game('recent', 'post', '02T18:00', '17', '18')
  const ending = game('ending', 'in', '03T12:00', '3', '4', { homeWin: 0.7, period: 4, clock: '2:00' })
  const blowout = game('blowout', 'in', '03T11:00', '5', '6', { homeWin: 0.03, period: 4, clock: '1:00' })
  const unknown = game('unknown', 'in', '03T11:00', '7', '8', { period: 3, clock: '9:00', odds: { awayML: '-2000', homeML: '+1100' } })
  const all = [recent, later, unknown, close, blowout, ending]
  assert.equal(top(all), undefined, 'nobody followed: no scoreboard')
  assert.equal(top(all, ['9', '17']), undefined, 'a followed team that is not live: no scoreboard')
  assert.equal(top(all, ['1']), 'close')
  assert.equal(top(all, ['1', '4']), 'ending', 'the one ending soonest')
  assert.equal(top(all, ['1', '5']), 'close', 'a blowout steps aside')
  assert.equal(top(all, ['5']), 'blowout', 'unless it is the only one')
  assert.equal(top(all, ['1', '7']), 'unknown', 'a heavy favourite before kickoff is not a blowout')
  assert.equal(top(all, ['1', '4'], 'nfl:close'), 'close', 'the game shown keeps its place')
  assert.equal(top(all, ['1', '5'], 'nfl:blowout'), 'close', 'until it becomes a blowout')
  assert.equal(top(all, ['1', '17'], 'nfl:recent'), 'close', 'or ends')
  assert.equal(topGame([close], [{ ...fav('1'), league: 'nba' }]), undefined, 'ids are per league')

  const left = (league, period, clock) => minutesLeft({ league, period, clock })
  assert.ok(left('nba', 1, '3:22') < left('cfb', 1, '4:21'), 'sports compare in real time, not game clock')
  assert.ok(left('nfl', 2, '0:00') > left('nfl', 3, '15:00'), 'halftime counts its break')
  assert.ok(left('nba', 4, '32.4') < left('nba', 4, '1:10'), 'clocks under a minute')
  assert.ok(left('nfl', 5, '10:00') > left('nfl', 4, '0:30') && left('cfb', 5, '0:00') > 0, 'overtime')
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
