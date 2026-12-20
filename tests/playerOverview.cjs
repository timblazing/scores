// API boundary regression for both clients. Run: node tests/playerOverview.cjs
const { load } = require('./load.cjs')
const assert = require('node:assert/strict')
const fixture = require('./fixtures/rocky-beers-overview.json')
async function test(file) {
  // A fresh module graph per client, so the website's proxy transport doesn't leak into the app's.
  const mod = { exports: load(file, new Map()) }
  let payload = fixture
  global.fetch = async () => ({ ok: true, json: async () => structuredClone(payload) })
  const overview = () => mod.exports.getAthleteOverview('cfb', '4907786')
  let result = await overview()
  assert.deepEqual(result.statistics.splits.map(s => s.displayName), ['2026', '2025', '2024', '2023'], file)
  assert.deepEqual(result.statistics.splits[0].stats, fixture.statistics.splits[0].stats)
  // Both screens index the headline and map each row's stats.
  for (const split of result.statistics.splits) assert.doesNotThrow(() => split.stats.map(String))
  payload = { statistics: { splits: [{ displayName: '2022' }, { displayName: '2021', stats: [] }] } }
  assert.deepEqual((await overview()).statistics.splits, [])
  payload = { news: [] }
  assert.deepEqual(await overview(), payload)
  console.log(`${file}: player overview scenarios passed`)
}
(async () => { for (const file of ['src/lib/espn.ts', 'mobile/src/lib/espn.ts']) await test(file) })().catch(e => { console.error(e); process.exitCode = 1 })
