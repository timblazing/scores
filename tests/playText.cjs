// Football and basketball play text in plain words (shared/playText.ts, shared/basketball.ts), on plays ESPN really sent.
const assert = require('node:assert/strict')
const { load } = require('./load.cjs')
const { cleanPlay, isPlay, playText } = load('shared/playText.ts')
const { courtText, isCourtPlay } = load('shared/basketball.ts')

const us = { id: '1' }
const snap = (down) => ({ down, team: us })
const next = (down) => ({ down, team: us })

for (const [type, text, yards, plain, more] of [
  // College, live.
  ['Pass Reception', '(05:19) No Huddle-Shotgun #12 D.Eisenmenger pass complete short right to #88 D.Stoffel caught at Heels13, for 5 yards to the Heels09 (#12 C.Thomas), 1ST DOWN. The previous play is under automatic review - "First down". CALL OVERTURNED. (Original Play: (05:19) No Huddle-Shotgun', 5, ['Eisenmenger to Stoffel, first down', 5], { start: snap(3), end: next(1) }],
  ['Pass Reception', '(04:33) No Huddle-Shotgun #12 D.Eisenmenger pass complete short right to #86 C.Abney caught at Heels04, for 5 yards to the Heels04 (#18 J.Patterson)', 5, ['Eisenmenger to Abney', 5]],
  ['Rush', '(05:58) No Huddle-Shotgun #12 D.Eisenmenger rush left for 1 yard loss to the Heels14 (#16 C.Bryson)', -1, ['Eisenmenger run', -1]],
  ['Rushing Touchdown', '(03:51) Shotgun #21 A.Laughery rush middle for 4 yards gain to the Heels00 TOUCHDOWN, clock 03:49 #37 E.Moczulski kick attempt good (H: #81 L.Rau, LS: #44 P.Mahoney III)', 4, ['Laughery run, touchdown', 4]],
  ['Pass Incompletion', '(09:19) Shotgun #12 D.Eisenmenger pass incomplete deep right to #10 T.Robinson thrown to Heels22 broken up by #2 K.Cost', 0, ['Eisenmenger to Robinson, incomplete', 0]],
  ['Pass Incompletion', 'Shotgun #1 J.Evans pass incomplete short left thrown to UP 03', 0, ['Evans incomplete', 0]],
  ['Interception', '(01:26) Shotgun #3 T.Burgess pass intercepted by #29 J.Finley IV at Illini00, Touchback', 0, ['Burgess intercepted by Finley IV', undefined]],
  ['Sack', 'No Huddle-Shotgun #1 J.Evans sacked for loss of 9 yards to the JMU18 (#20 J.Pittman)', -9, ['Evans sacked', -9]],
  ['Fumble Recovery (Opponent)', '(12:06) No Huddle-Shotgun #3 B.McReynolds rush middle for 13 yards gain to the UAB37 fumbled by #3 B.McReynolds at UAB38 forced by #7 A.Alexander recovered by UNT #5 C.Canada at UAB37, End Of Play', 13, ['McReynolds run, fumble lost', undefined]],
  ['Kickoff', '(15:00) #37 E.Moczulski kickoff 65 yards to the Heels00, Touchback', 0, ['Kickoff, touchback', undefined]],
  ['Punt', '(06:55) #81 L.Rau punt 37 yards to the Heels25 fair catch by #24 J.Jefferson at Heels25', 0, ['Rau punt, 37 yards', undefined]],
  ['Punt Return', '#11 P.Rea punt 43 yards to the UP 34 #3 C.Hicks return 1 yard to the UP 35 (#43 M.Halbert), out of bounds', 1, ['Rea punt, 43 yards, Hicks 1 yd return', undefined]],
  ['Field Goal Good', '#48 A.Chadha field goal attempt from 45 yards GOOD (H: #92 K.Tijerina, LS: #59 J.Schmidt), clock 05:56', 45, ['Chadha 45 yd field goal', undefined]],
  ['Rush', 'Shotgun #7 C.Del Rio-Wilson rush middle for 2 yards gain to the MU 35 (#30 M.Ross)', 2, ['Del Rio-Wilson run', 2]],
  ['Rush', '(13:29) Shotgun #16 J.Overton, Jr. rush left for 4 yards loss to the VT 33 (#5 K.Robinson)', -4, ['Overton Jr. run', -4]],
  ['Rush', '(00:19) Kneel down by #7 J.Magwood at FAU37 for loss of 1 yard', -1, ['Magwood kneel', -1]],
  // The NFL.
  ['Rush', '(Shotgun) S.Perine left tackle pushed ob at IND 21 for 58 yards (A.Haulcy).', 58, ['Perine run, first down', 58], { start: snap(2), end: next(1) }],
  ['Rush', 'Direct snap to C.Grandy.  C.Grandy left guard to IND 11 for 1 yard (B.Boettcher; A.Adebawore).', 1, ['Grandy run', 1]],
  ['Passing Touchdown', '(Shotgun) J.Burrow pass short left to M.Gesicki for 11 yards, TOUCHDOWN. E.McPherson extra point is GOOD, Center-W.Wagner, Holder-R.Rehkow.', 11, ['Burrow to Gesicki, touchdown', 11]],
  ['Pass Interception Return', '(Shotgun) C.Stroud pass short middle intended for N.Collins INTERCEPTED by S.Styles at HST 44. S.Styles pushed ob at HST 11 for 33 yards (C.Stroud).', 33, ['Stroud intercepted by Styles', undefined]],
  ['Sack', '(Shotgun) K.Cousins sacked at MIN 17 for -11 yards (D.Barnes).', -11, ['Cousins sacked', -11]],
  ['Kickoff', 'E.McPherson kicks 61 yards from CIN 35 to IND 4. A.Gould pushed ob at IND 29 for 25 yards (R.Yeast).', 25, ['Kickoff, Gould 25 yd return', undefined]],
  ['Field Goal Missed', 'J.Sanders 48 yard field goal is No Good, Wide Right, Center-T.Hennessy, Holder-A.McNamara.', 0, ['Sanders 48 yd field goal, missed', undefined]],
  ['Pass Incompletion', '(No Huddle) J.Herbert spiked the ball to stop the clock.', 0, ['Herbert spike', 0]],
  ['Field Goal Missed', '#90 A.Smith field goal attempt from 45 yards MISSED', 0, ['Smith 45 yd field goal, missed', undefined]],
  // An accepted foul moved the ball too; a declined one didn't.
  ['Rush', 'T.Brown up the middle to BUF 40 for 5 yards (J.Jones). PENALTY on BUF-J.Jones, Unnecessary Roughness, 15 yards, enforced at BUF 40.', 5, ['Brown run, unnecessary roughness on Jones', 5]],
  ['Rush', 'T.Brown up the middle to BUF 40 for 5 yards (J.Jones). PENALTY on BUF-J.Jones, Defensive Offside, declined.', 5, ['Brown run', 5]],
  ['Pass Reception', '(03:46) No Huddle-Shotgun #6 M.Shikenjanski pass complete short right to #8 J.Smith caught at UCF29, for 11 yards to the UCF29, out of bounds at UCF29, 1ST DOWN, PENALTY UCF Holding declined', 11, ['Shikenjanski to Smith, first down', 11], { start: snap(1), end: next(1) }],
  ['Rush', 'T.Brown up the middle to BUF 40 for 5 yards (J.Jones). PENALTY on BUF-J.Jones, Unnecessary Roughness, 15 yards, enforced at BUF 40.', 5, ['Brown run, unnecessary roughness on Jones', 5], { start: snap(3), end: next(1) }],
  // Wording nobody planned for stays readable.
  ['Rush', 'T. Brown run for 0 yds', 0, ['T. Brown run for 0 yds', 0]],
  ['Coin Flip', undefined, undefined, ['Coin Flip', undefined]],
]) {
  const said = playText({ type: { text: type }, text, statYardage: yards, ...more })
  assert.deepEqual([said.text, said.yards], plain, text)
}

const flag = (text, from, to) => playText({ type: { text: 'Penalty' }, text, start: { ...snap(3), yardsToEndzone: from }, end: { ...next(3), yardsToEndzone: to } })
assert.deepEqual(flag('PENALTY Heels False Start (#60 C.Alvarez) 5 yards from Illini43 to Illini48. NO PLAY', 43, 48), { text: 'False start on Alvarez', yards: -5 })
assert.deepEqual(flag('(Shotgun) PENALTY on JAX, Delay of Game, 5 yards, enforced at PIT 36 - No Play.', 36, 41), { text: 'Delay of game', yards: -5 })
assert.deepEqual(flag('Shotgun #12 B.Jackson pass incomplete short right to #87 D.McCray thrown to JMU00 PENALTY JMU Pass Interference (#24 J.Harvey) 9 yards from JMU11 to JMU02, 1ST DOWN. NO PLAY', 11, 2), { text: 'Pass interference on Harvey', yards: 9 })

assert.equal(cleanPlay(' (Shotgun) A.Richardson pass short right to A.Gould to CIN 8 for 17 yards.'), 'A.Richardson pass short right to A.Gould to CIN 8 for 17 yards.')

assert.deepEqual(['Timeout', 'Official Timeout', 'End Period', 'Two-minute warning', 'Rush'].map((text) => isPlay({ type: { text }, text })), [false, false, false, false, true])

for (const [text, plain] of [
  ['Brandon Miller makes 7-foot turnaround jump shot', 'Miller 7 ft jumper'],
  ['Luguentz Dort makes 24-foot three point jumper (Zuby Ejiofor assists)', 'Dort 24 ft three'],
  ['Hannes Steinbach makes tip shot', 'Steinbach tip shot'],
  ['Corey Kispert misses driving layup', 'Kispert layup, missed'],
  ['Luka Doncic misses free throw 3 of 3', 'Doncic free throw, 3 of 3, missed'],
  ['Christian Braun bad pass\nturnover (Luka Doncic steals)', 'Braun bad pass turnover'],
  ['Tristan da Silva defensive rebound', 'da Silva defensive rebound'],
  ["Derrick Jones Jr. blocks Gary Payton II 's 9-foot two point shot", 'Jones Jr. blocks Payton II'],
  ['Hawks Full timeout', 'Hawks timeout'],
  ['Lakers offensive team rebound', 'Lakers offensive team rebound'],
])
  assert.equal(courtText({ text }), plain)
assert.equal(isCourtPlay({ type: { text: 'Substitution' }, text: 'Kris Dunn enters the game for Christian Braun' }), false)
console.log('Play text: football and basketball plays passed')
