// The iOS app's Picks client: only the owner's plays show, and an upstream failure is an error.
const assert = require('node:assert/strict')
const { load } = require('./load.cjs')
const { getPicks, legLabel } = load('mobile/src/lib/picks.ts')

const tim = { id: 't1', owner: 'tim', legs: [] }
const other = { id: 'j1', owner: 'josh', legs: [] }

;(async () => {
  global.fetch = async () => Response.json([tim, other, { id: 'missing-owner' }])
  assert.deepEqual((await getPicks('active')).plays, [tim])

  global.fetch = async () => new Response('', { status: 502 })
  await assert.rejects(getPicks('active'), /unavailable/)

  assert.equal(legLabel({ kind: 'stat', player: 'Rocky Beers', line: 3.5, plus: true, label: 'REC' }), 'Rocky Beers · 4+ REC')
  console.log('Picks: owner filter, upstream failure and leg labels passed')
})()
