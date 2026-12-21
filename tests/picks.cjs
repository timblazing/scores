// Native Picks client: owner isolation and upstream failure.
const ts = require('../mobile/node_modules/typescript')
const fs = require('node:fs')
const Module = require('node:module')
const assert = require('node:assert/strict')
function load(file) {
  const filename = require('node:path').resolve(file)
  const m = new Module(filename)
  m._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, filename)
  return m.exports
}
const tim = { id: 't1', owner: 'tim', legs: [] }
const other = { id: 'j1', owner: 'josh', legs: [] }
;(async () => {
  {
    const client = load('mobile/src/lib/picks.ts')
    global.fetch = async () => Response.json([tim, other, { id: "missing-owner" }])
    assert.deepEqual((await client.getPicks('active')).plays, [tim])
    assert.equal(client.legLabel({ kind: 'stat', player: 'Rocky Beers', line: 3.5, plus: true, label: 'REC' }), 'Rocky Beers · 4+ REC')
    global.fetch = async () => new Response('', { status: 502 })
    await assert.rejects(client.getPicks('active'), /unavailable/)
  }
  console.log('Picks: native client owner isolation and upstream failure passed')
})().catch(e => { console.error(e); process.exitCode = 1 })
