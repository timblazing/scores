// A live football game's timeouts come from a second feed (shared/espn.ts, getSummary). Run: node tests/summary.cjs
const assert = require('node:assert/strict')
const { load } = require('./load.cjs')
const { getSummary, setEspnFetch } = load('shared/espn.ts')

const summary = (state) => ({
  header: { id: '1', competitions: [{ status: { type: { state } }, competitors: [{ id: '10', homeAway: 'home', team: { id: '10' } }, { id: '20', homeAway: 'away', possession: true, team: { id: '20' } }] }] },
})
const scoreboard = { competitions: [{ situation: { homeTimeouts: 1, awayTimeouts: 0, possession: '10' } }] }
const ok = (body) => ({ ok: true, json: async () => body })

async function open(league, state, timeouts) {
  const urls = []
  setEspnFetch(async (url, signal) => {
    urls.push(new URL(url).pathname)
    return url.includes('/summary?') ? ok(summary(state)) : timeouts(signal)
  })
  return { ...(await getSummary(league, '1')), urls }
}

;(async () => {
  const live = await open('nfl', 'in', async () => ok(scoreboard))
  assert.equal(live.urls[1], '/apis/site/v2/sports/football/nfl/scoreboard/1')
  assert.deepEqual(live.game.situation, { possessionId: '20', timeouts: { away: 0, home: 1 } }, 'only the timeouts are taken')

  for (const [league, state] of [['nfl', 'pre'], ['cfb', 'post'], ['nba', 'in']]) assert.equal((await open(league, state, assert.fail)).urls.length, 1, `${league} ${state} asks for nothing more`)

  for (const [name, reply] of Object.entries({
    error: async () => ({ ok: false, status: 502 }),
    offline: async () => { throw new Error('offline') },
    empty: async () => ok({}),
    slow: () => new Promise(() => {}),
  })) {
    const began = Date.now()
    assert.deepEqual((await open('cfb', 'in', reply)).game.situation, { possessionId: '20' }, `${name}: the page goes on without timeouts`)
    assert.ok(Date.now() - began < 2000, `${name}: it isn't held up`)
  }
  console.log('Summary: timeouts passed')
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
