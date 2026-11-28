// API boundary regression for both clients. Run: node tests/playerOverview.cjs
const ts = require('../mobile/node_modules/typescript')
const fs = require('node:fs')
const Module = require('node:module')
const path = require('node:path')
const assert = require('node:assert/strict')
const fixture = require('./fixtures/rocky-beers-overview.json')
async function test(file) {
  const filename = path.resolve(__dirname, '..', file)
  const mod = new Module(filename)
  mod.require = name => name === '@capacitor/core' ? { Capacitor: { isNativePlatform: () => false } } : require(name)
  mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, filename)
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
