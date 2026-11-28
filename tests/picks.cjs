// Public HTTP and client boundaries: owner isolation, pagination, upstream failure.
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
  const { picksFeed } = load('worker/picks.ts')
  let calls = []
  global.fetch = async url => {
    calls.push(String(url))
    return Response.json(String(url).includes('snapshots') ? { serverTime: '2026-11-28', snapshots: { t1: { status: 'live' }, j1: { status: 'live' } } } : [tim, other, { id: "missing-owner" }])
  }
  let res = await picksFeed(new Request('https://scores.test/api/picks?owner=josh'))
  let body = await res.json()
  assert.deepEqual(body.plays, [tim]); assert.deepEqual(Object.keys(body.snapshots), ['t1'])
  assert.equal(new URL(calls[0]).searchParams.get('owner'), 'tim')
  assert.equal(new URL(calls[0]).searchParams.get('status'), 'open')
  global.fetch = async url => {
    calls.push(String(url))
    return Response.json({ plays: [tim, other, { id: "missing-owner" }], cursor: '[1,2]' })
  }
  res = await picksFeed(new Request('https://scores.test/api/picks?view=history&cursor=%5B3%2C4%5D'))
  body = await res.json(); assert.deepEqual(body.plays, [tim]); assert.equal(body.cursor, '[1,2]')
  assert.equal(new URL(calls.at(-1)).searchParams.get('cursor'), '[3,4]')
  assert.equal((await picksFeed(new Request('https://scores.test/api/picks', { method: 'POST' }))).status, 405)
  global.fetch = async url => String(url).includes('snapshots') ? new Response('', { status: 503 }) : Response.json([tim])
  body = await (await picksFeed(new Request('https://scores.test/api/picks'))).json()
  assert.deepEqual(body.plays, [tim]); assert.equal(body.snapshotsUnavailable, true)
  global.fetch = async () => new Response('', { status: 503 })
  assert.equal((await picksFeed(new Request('https://scores.test/api/picks'))).status, 502)
  for (const file of ['src/lib/picks.ts', 'mobile/src/lib/picks.ts']) {
    const client = load(file)
    global.fetch = async () => Response.json(file.startsWith('mobile') ? [tim, other, { id: "missing-owner" }] : { plays: [tim, other, { id: "missing-owner" }], snapshots: {}, cursor: null })
    assert.deepEqual((await client.getPicks('active')).plays, [tim])
    assert.equal(client.legLabel({ kind: 'stat', player: 'Rocky Beers', line: 3.5, plus: true, label: 'REC' }), 'Rocky Beers · 4+ REC')
    global.fetch = async () => new Response('', { status: 502 })
    await assert.rejects(client.getPicks('active'), /unavailable/)
  }
  console.log('Picks: owner isolation, history cursor, tracking failure, upstream failure, both clients passed')
})().catch(e => { console.error(e); process.exitCode = 1 })
