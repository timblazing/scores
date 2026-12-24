// The iOS app's Picks client: only the owner's plays show, and an upstream failure is an error.
const assert = require('node:assert/strict')
const { load } = require('./load.cjs')
const { getPicks, legLine, legName, legOnTrack } = load('mobile/src/lib/picks.ts')

const tim = { id: 't1', owner: 'tim', legs: [] }
const other = { id: 'j1', owner: 'josh', legs: [] }

;(async () => {
  global.fetch = async () => Response.json([tim, other, { id: 'missing-owner' }])
  assert.deepEqual((await getPicks('active')).plays, [tim])

  global.fetch = async () => new Response('', { status: 502 })
  await assert.rejects(getPicks('active'), /unavailable/)

  const catches = { kind: 'stat', player: 'Rocky Beers', line: 3.5, plus: true, label: 'REC' }
  assert.equal(legName(catches), 'Beers receptions')
  assert.equal(legLine(catches), 4)
  assert.equal(legName({ kind: 'stat', player: 'Derrick White', line: 21.5, label: 'PTS + REB + AST' }), 'White points, rebounds, assists')
  assert.equal(legName({ kind: 'game', team: 'LIB', market: 'moneyline' }), 'LIB to win')

  assert.equal(legOnTrack(catches, { status: 'live', prob: 0.4, current: 3 }), false)
  assert.equal(legOnTrack(catches, { status: 'live', prob: null, current: 4 }), true)
  assert.equal(legOnTrack({ ...catches, plus: false, side: 'under' }, { status: 'live', prob: null, current: 4 }), false)
  assert.equal(legOnTrack({ ...catches, outcome: 'lost' }, { status: 'live', prob: 0.9 }), false)
  console.log('Picks: owner filter, upstream failure, leg names and legs on track passed')
})()
