// The sky and win-chance dither (shared/dither.ts) against the mockups' own drawing code, and teamsSky.
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { load } = require('./load.cjs')
const { cellPaths, chanceCells, CHART_CELL, EMPTY, SKY_CELL, skyCells } = load('shared/dither.ts')
const { QUIET, teamsSky } = load('shared/teamSky.ts')

/** What docs/mockups/sky/dither.js paints for these data attributes, one colour name or undefined per cell. */
function reference(dataset, cols, rows, size) {
  const cells = Array(cols * rows).fill()
  const pen = { scale() {}, beginPath() {}, lineTo() {}, stroke() {}, fillRect: (x, y) => (cells[(y / size) * cols + x / size] = pen.fillStyle) }
  const canvas = { dataset, clientWidth: cols * size, clientHeight: rows * size, getContext: () => pen }
  const document = { readyState: 'complete', querySelectorAll: (q) => (q === `canvas[data-${dataset.r ? 'r' : 'wp'}]` ? [canvas] : []) }
  new Function('window', 'document', 'setTimeout', readFileSync('docs/mockups/sky/dither.js', 'utf8'))({}, document, () => {})
  return cells
}
const named = (cells, colors) => [...cells].map((c) => (c === EMPTY ? undefined : colors[c]))

for (const [cols, rows, solid, end, stops] of [
  [320, 45, 70, 176, [0.31]],
  [99, 33, 46, 128, []],
  [99, 42, 92, 164, [0.33, 0.66]],
]) {
  const colors = ['a', 'b', 'c'].slice(0, stops.length + 1)
  const cells = skyCells({ cols, rows, solid, end, stops })
  assert.deepEqual(named(cells, colors), reference({ c: colors.join(), s: stops.join(), r: `${solid},${end}` }, cols, rows, SKY_CELL), `sky ${cols}x${rows}`)
  assert.ok(cells.slice(Math.ceil(end / SKY_CELL) * cols).every((c) => c === EMPTY), 'nothing below its end')
}

const home = [0.5, 0.42, 0.61, 0.8, 0.3, 0.12, 0.55, 0.97]
assert.deepEqual(named(chanceCells(home, 120, 64), ['a', 'b', '#66666c']), reference({ wp: home.join(), c: 'a,b' }, 120, 64, CHART_CELL), 'win chance')

assert.deepEqual(cellPaths(Int8Array.from([0, 0, 1, EMPTY, 1, 1]), 3, 4, 2), ['M0 0h8v4h-8z', 'M8 0h4v4h-4zM4 4h8v4h-8z'], 'runs join within a row, not across rows')

assert.deepEqual(teamsSky([]), { colors: [QUIET], stops: [], live: false }, 'quiet with nobody to follow')
assert.deepEqual(teamsSky(['#0076b6', '#cc0000']).stops, [0.5], 'equal bands')
assert.equal(teamsSky(Array(9).fill('#0076b6')).colors.length, 6, 'at most six')
console.log('Dither: matches the mockups')
