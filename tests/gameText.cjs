// What lists and the scoreboard say about a game (shared/gameText.ts). Run: node tests/gameText.cjs
const assert = require('node:assert/strict')
// The app writes dates and times in the reader's own style; these checks read the American one.
for (const name of ['toLocaleDateString', 'toLocaleTimeString']) {
  const original = Date.prototype[name]
  Date.prototype[name] = function (locale, options) {
    return original.call(this, locale ?? 'en-US', options)
  }
}
const { load } = require('./load.cjs')
const { injuryText, liveStatus, rowStatus, topStatus } = load('shared/gameText.ts')

const live = (shortDetail) => liveStatus({ shortDetail })
for (const [espn, ours] of [
  ['4:21 - 1st', '1st 4:21'],
  ['32.4 - 4th', '4th 32.4'],
  ['Halftime', 'Half'],
  ['End of 1st', 'End 1st'],
  ['2:05 - OT', 'OT 2:05'],
  ['0:00 - 2OT', '2OT'],
  ['Rain Delay', 'Delay'],
  ['2nd Quarter - Delayed', 'Delay'],
])
  assert.equal(live(espn), ours, espn)

const at = (days) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(19, 15, 0, 0)
  return d.toISOString()
}
const pre = (days, extra) => ({ state: 'pre', detail: 'Scheduled', shortDetail: '', date: at(days), broadcast: 'ESPN, ABC', ...extra })
assert.match(rowStatus(pre(0), true).status, /^7:15\sPM$/)
assert.equal(rowStatus(pre(0), true).meta, 'ESPN')
assert.equal(rowStatus(pre(0)).look, 'quiet')
assert.equal(rowStatus(pre(1), true).status, 'Tomorrow')
assert.match(rowStatus(pre(1), true).meta, /^7:15\sPM$/)
assert.match(rowStatus(pre(9), true).status, /^\w{3}, \w{3} \d+$/)
assert.equal(rowStatus(pre(1, { timeTBD: true }), true).meta, 'TBD')
const off = rowStatus(pre(0, { detail: 'Postponed', shortDetail: 'Postponed' }), true)
assert.deepEqual([off.status, off.look], ['Postponed', 'plain'])
const playing = { state: 'in', shortDetail: '4:21 - 1st', broadcast: 'ABC', situation: { downDistance: '2nd & Goal', spot: 'UNC 4' } }
assert.deepEqual(rowStatus(playing), { status: '1st 4:21', meta: 'ABC', look: 'live' })
assert.deepEqual(topStatus(playing), { status: '1st 4:21', detail: '2nd & Goal at UNC 4', channel: 'ABC' })
assert.equal(injuryText({ details: { type: 'Concussion', detail: 'Concussion' } }), 'concussion', 'each word once')
assert.equal(injuryText({ details: { type: 'Knee', detail: 'Not Specified' } }), 'knee')
assert.equal(injuryText({}), '')
console.log('Game text passed')
