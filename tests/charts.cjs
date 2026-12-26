// The win-chance chart, the shot map and the drawn field, as numbers (shared/winChance.ts, basketball.ts, field.ts).
const assert = require('node:assert/strict')
const { load } = require('./load.cjs')
const { chancePaths, nearest, placeScores, winChance } = load('shared/winChance.ts')
const { shots } = load('shared/basketball.ts')
const { endZoneText, fieldShape } = load('shared/field.ts')

const near = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-9, `${what}: ${a} is not ${b}`)
const game = (more) => ({ league: 'nfl', state: 'in', period: 1, clock: '7:30', shortDetail: '7:30 - 1st', away: { id: '1', name: 'Hornets', abbr: 'CHA' }, home: { id: '2', name: 'Hawks', abbr: 'ATL' }, ...more })
const raw = (plays, key = 'drives') => {
  const list = plays.map(([period, clock], i) => ({ id: `p${i}`, period: { number: period }, clock: { displayValue: clock }, text: 'Play' }))
  return { [key]: key === 'plays' ? list : { previous: [{ plays: list }] }, winprobability: list.map((p, i) => ({ playId: p.id, homeWinPercentage: 0.5 + i / 100 })) }
}
const times = (w) => w.list.map((m) => +(m.at * 3600).toFixed(1))

let w = winChance(raw([[1, '15:00'], [1, '12:00'], [1, '7:30']]), game())
assert.deepEqual(times(w), [0, 180, 450], 'by the game clock, so the rest of the game stays empty')
assert.deepEqual(w.periods.map((p) => p.at), [0, 0.25, 0.5, 0.75])

w = winChance(raw([[1, '15:00'], [1, '10:00'], [1, '10:00'], [1, '10:00'], [1, '7:00'], [1, '6:00']]), game({ clock: '6:00' }))
assert.deepEqual(times(w), [0, 300, 360, 420, 480, 540], 'plays that share a time are spread up to the next one')

w = winChance(raw([[1, '15:00'], [1, '10:00'], [1, '0:00'], [1, '9:00'], [1, '8:00']]), game({ clock: '8:00' }))
assert.ok(times(w).every((t, i, all) => !i || t >= all[i - 1]), 'never goes back')
assert.equal(times(w).at(-1), 420, 'a time from nowhere is ignored')

near(winChance(raw([[1, '15:00'], [2, '0:10']]), game({ period: 2, clock: '0:00', shortDetail: 'Halftime' })).list.at(-1).at, 0.5, 'halftime is the middle')
near(winChance(raw([[1, '15:00'], [4, '0:10']]), game({ state: 'post', period: 4, clock: '0:00', shortDetail: 'Final' })).list.at(-1).at, 1, 'a final fills the chart')

w = winChance(raw([[1, '15:00'], [4, '0:00'], [5, '0:00'], [5, '0:00'], [6, '0:00']]), game({ league: 'cfb', state: 'post', period: 6, clock: '0:00', shortDetail: 'Final/2OT' }))
assert.equal(w.periods.length, 6)
near(w.periods[4].at, 3600 / 4200, 'overtime comes after the fourth')
assert.ok(w.list[2].at < w.list[3].at && w.list[3].at < w.list[4].at, 'college overtime plays keep their order without a clock')

w = winChance({ plays: raw([[1, '12:00'], [2, '6:00']], 'plays').plays.map((p, i) => ({ ...p, awayScore: i * 2, homeScore: 3 })) }, game({ league: 'nba', period: 2, clock: '6:00' }))
assert.equal(w.chance, false, 'the margin when ESPN has no chances')
assert.deepEqual(w.list.map((m) => +(m.at * 2880).toFixed(1)), [0, 1080, 1080], 'a score stays at its own time')
w = winChance({ plays: raw([[1, '12:00'], [2, '6:00']], 'plays').plays.map((p, i) => ({ ...p, awayScore: i * 2, homeScore: 3 })) }, game({ league: 'nba', state: 'post', period: 4, clock: '0:00', shortDetail: 'Final' }))
assert.deepEqual(w.list.map((m) => +(m.at * 2880).toFixed(1)), [0, 1080, 2880], 'the last margin runs on to the end')
assert.equal(w.list[2].home, w.list[1].home)
const overtime = raw([[1, '15:00'], [5, '12:00'], [5, '8:00']])
const inOvertime = game({ period: 5, clock: '8:00', shortDetail: '8:00 - OT' })
near(winChance({ ...overtime, header: { season: { type: 3 } } }, inOvertime).list[1].at, 3780 / 4500, 'playoff overtime is 15 minutes')
near(winChance({ ...overtime, header: { season: { type: 2 } } }, inOvertime).periods.length, 5, 'regular overtime')
assert.equal(winChance({}, game()), undefined)
assert.equal(nearest([{ at: 0, home: 0.5 }, { at: 0.5, home: 0.6 }], 0.4).home, 0.6)

const paths = chancePaths([{ x: 0, y: 20 }, { x: 10, y: 80 }], 100)
assert.equal(paths.away, 'M0.0 50.0L0.0 20.0L5.0 50.0L10.0 50.0L10.0 50.0Z', 'above the middle only')
assert.equal(paths.home, 'M0.0 50.0L0.0 50.0L5.0 50.0L10.0 80.0L10.0 50.0Z', 'below it only')

const line = [{ x: 0, y: 50 }, { x: 200, y: 50 }]
const placed = placeScores([{ x: 100, y: 50, text: 'a' }, { x: 104, y: 50, text: 'b' }], line, { width: 200, height: 100 }, { width: 30, height: 14 })
assert.ok(placed.every((p) => !p.label || Math.abs(p.label.y - 50) > 8), 'a score never covers the line')
assert.equal(placed[0].text, 'b', 'the latest goes first')

// Shots. ESPN says 24-foot three for (10, 20): 25 feet from the hoop at (25, 0).
const shot = (id, team, x, y, more) => ({ id, team: { id: team }, coordinate: { x, y }, shootingPlay: true, scoringPlay: false, type: { text: 'Jump Shot' }, text: 'misses', ...more })
const s = shots({
  plays: [
    shot('corner', '1', 2, -2),
    shot('same', '2', 2, -2, { scoringPlay: true }),
    shot('rim', '1', 25, 0),
    shot('nowhere', '1', -214748340, -214748365),
    shot('free', '2', 25, 14, { type: { text: 'Free Throw - 1 of 2' } }),
    shot('rebound', '2', 25, 2, { shootingPlay: false }),
  ],
}, game({ league: 'nba' }))
assert.deepEqual(s.map((p) => [p.id, p.x, p.y, p.made]), [['corner', 3.25, 48, false], ['same', 90.75, 2, true], ['rim', 5.25, 25, false]], 'away shoots left, home right, each turned the same way')

const shape = fieldShape(360, 104, 34)
near(shape.x(-10, 1), 0, 'the near sideline is full width')
near(shape.x(110, 1), 360, 'on both sides')
near(shape.x(50, 0), 180, 'the 50 is in the middle')
assert.ok(shape.x(0, 0) > shape.x(0, 1) && shape.x(100, 0) < shape.x(100, 1), 'the far sideline is shorter')
assert.equal(endZoneText(shape, 'away', { name: 'Illinois', abbr: 'ILL' }).text, 'ILLINOIS')
assert.equal(endZoneText(shape, 'home', { name: 'Middle Tennessee State', abbr: 'MTSU' }).text, 'MTSU', 'a long name uses its letters')
console.log('Charts: win chance, shot map and field passed')
