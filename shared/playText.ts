// ESPN's football play text in a few plain words: "Eisenmenger to Stoffel, first down".
// Live college text ("(05:19) Shotgun #12 D.Eisenmenger pass complete short right to #88 D.Stoffel …") and
// the NFL's ("(Shotgun) J.Burrow pass short left to M.Gesicki …") are worded differently; both are read here.

type Any = any

const TAIL = String.raw`(?: (?:Jr|Sr|II|III|IV|V)\b\.?)?`
/** "D.Ferguson Jr.", "Ty.Johnson", "A.St. Brown", "T.O'Halloran". */
const NAME = String.raw`(?:#\d+ )?\b([A-Z][A-Za-z']{0,3}\.\s?(?:St\. ?|(?:Del|De|Van|Von|La|Le|Da|Di|El) |[A-Z]\.)?[A-Z][\w'’-]+${TAIL})`

const find = (text: string, before: string, after = '', flags = '') => text.match(new RegExp(before + NAME + after, flags))?.[1]

/** "Micah Hudson" → "Hudson", "E.Medders" → "Medders", "T. Burgess" → "Burgess". "Marvin Harrison Jr." keeps its Jr. */
export const surname = (name: string) => name.trim().replace(/^#\d+ /, '').replace(/^((?:[A-Z][A-Za-z']{0,3}\.\s?)+|\S+\s+)(?=\S)/, '')

/** The play as it stands: no clock, formation or review, and the corrected play when a review changed it. */
export function cleanPlay(text: string): string {
  return text
    .replace(/^.*\bREVERSED\.\s*/s, '')
    .replace(/\.?\s*The previous play is under.*$/s, '')
    .replace(/^\s*\(\d+:\d+\)\s*/, '')
    .trimStart()
    .replace(/^\((?:No Huddle|Shotgun|Punt formation|Field Goal formation|Kick formation|Run formation|Pass formation|, )+\)\s*/i, '')
    .replace(/^(?:No Huddle-Shotgun|No Huddle|Shotgun)\s+/, '')
    .replace(/, (?=(?:Jr|Sr)\b)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Clock stops ESPN lists as plays. */
export const isPlay = (p: Any) => !/^(official )?timeout|^end (period|of)|two-minute|coin toss/i.test(p?.type?.text ?? '') && !!(p?.type?.text || p?.text)

export const isKickoff = (p: Any) => /kickoff/i.test(p?.type?.text ?? '') || /\bkickoff \d|\bkicks (onside )?-?\d/i.test(p?.text ?? '')

const PENALTY = /PENALTY/
const NO_PLAY = /no play/i

/** An accepted foul can give the first down itself. A declined one changes nothing. */
const flagged = (text: string) => text.split(/(?=PENALTY)/).some((f) => PENALTY.test(f) && !/declined/i.test(f))

const gained = (p: Any) => !flagged(String(p.text ?? '')) && p.start?.down > 0 && p.end?.down === 1 && !!p.end?.team?.id && p.end.team.id === p.start?.team?.id

/** What a play came to, and the yards it moved the team with the ball. No yards for kicks and turnovers. */
export function playText(p: Any): { text: string; yards?: number } {
  const raw = cleanPlay(String(p.text ?? ''))
  const type = String(p.type?.text ?? '')
  const touchdown = /\bTOUCHDOWN\b/.test(raw) || /for a TD/i.test(raw)

  if (PENALTY.test(raw) && (NO_PLAY.test(raw) || type === 'Penalty')) return penalty(p, raw)
  const [play, ...flags] = raw.split(/\s*(?=PENALTY)/)
  const said = describe(p, play, type, touchdown)
  // An accepted foul moved the ball too, so it follows the play.
  const foul = flags.find((f) => !/declined|offsetting/i.test(f))
  return foul ? { ...said, text: add(said.text, penalty(p, foul).text.replace(/^./, (c) => c.toLowerCase())) } : said
}

const add = (text: string, ...more: (string | false | undefined)[]) => [text, ...more.filter(Boolean)].join(', ')

/** The play itself, without any flag. */
function describe(p: Any, play: string, type: string, touchdown: boolean): { text: string; yards?: number } {
  const yards = typeof p.statYardage === 'number' ? p.statYardage : undefined

  if (isKickoff(p)) return { text: kickoff(play, touchdown) }
  if (/\bpunts? /i.test(play)) return { text: punt(play, touchdown) }
  if (/field goal/i.test(play)) {
    const kicker = find(play, '^')
    const distance = play.match(/(\d+) (?:yard|yd)/i)?.[1] ?? play.match(/from (\d+)/)?.[1]
    if (kicker && distance) return { text: add(`${surname(kicker)} ${distance} yd field goal`, /blocked/i.test(`${play} ${type}`) ? 'blocked' : /no good|missed/i.test(`${play} ${type}`) && 'missed') }
  }
  const picked = play.match(new RegExp(`${NAME} pass.*?intercepted by ${NAME}`, 'i'))
  if (picked) return { text: add(`${surname(picked[1])} intercepted by ${surname(picked[2])}`, touchdown && 'touchdown') }

  const lost = /\bfumble/i.test(play)
  const theirs = /\(Opponent\)|Opp Fumble|Fumble Return Touchdown/i.test(type)
  const after = lost ? (theirs ? ['fumble lost', touchdown && 'returned for a touchdown'] : ['fumble', touchdown && 'touchdown']) : [touchdown ? 'touchdown' : /\bSAFETY\b/.test(play) ? 'safety' : gained(p) && 'first down']
  const gain = theirs ? undefined : yards

  const sacked = find(play, '', ' sacked')
  if (sacked) return { text: add(`${surname(sacked)} sacked`, ...after), yards: gain }
  const passer = find(play, '', ' pass')
  if (passer) {
    const off = /pass incomplete/i.test(play)
    const target = play.match(new RegExp(` pass .*?\\bto ${NAME}`))?.[1]
    if (off) return { text: target ? `${surname(passer)} to ${surname(target)}, incomplete` : `${surname(passer)} incomplete`, yards: 0 }
    if (target) return { text: add(`${surname(passer)} to ${surname(target)}`, ...after), yards: gain }
  }
  const downed = play.match(/^Kneel down(?: by (.+?))?(?: at |$)/i)
  if (downed) return { text: downed[1] ? `${surname(downed[1].replace(/^(?=[A-Z][a-z])/, 'x '))} kneel` : 'Kneel', yards: gain }
  const knee = find(play, '', ' (?:kneels|kneel|takes a knee)', 'i')
  if (knee) return { text: `${surname(knee)} kneel`, yards: gain }
  const spike = find(play, '', ' (?:spiked?|spikes)', 'i')
  if (spike) return { text: `${surname(spike)} spike`, yards: gain }
  const runner = find(play, '', String.raw` (?:rush(?:es)?\b|scrambles|(?:left|right) (?:end|tackle|guard)|up the middle|to [A-Z]+ -?\d+ for|for -?\d+ yards?)`)
  if (runner) return { text: add(`${surname(runner)} run`, ...after), yards: gain }
  // College text names the team when it can't tell who ran.
  const team = play.match(/^([A-Z][\w.&' ()-]*?) rush (?:left|right|middle)/)?.[1]
  if (team) return { text: add(`${team} run`, ...after), yards: gain }
  const mishap = find(play, '', String.raw`,? fumble`, 'i')
  if (mishap) return { text: add(`${surname(mishap)} ${theirs ? 'fumble lost' : 'fumble'}`, touchdown && 'touchdown'), yards: gain }
  if (/\d yds? /i.test(play)) return { text: shortScore(play) }
  return { text: plain(play) || type, yards: isPlay(p) && /rush|reception|sack/i.test(type) ? gain : undefined }
}

/** Without jersey numbers, tacklers or a kicker's holder. */
const plain = (text: string) =>
  text
    .replace(/\s*[([][^)\]]*[)\]]/g, '')
    .replace(/#\d+ /g, '')
    .replace(/, clock \d+:\d+.*$/, '')
    .trim()

const FOULS =
  /(false start|(?:offensive|defensive) holding|holding|(?:offensive|defensive) pass interference|pass interference|delay of game|(?:neutral zone infraction|encroachment|(?:defensive )?offside)|personal foul|unnecessary roughness|unsportsmanlike conduct|roughing the (?:passer|kicker)|illegal [a-z ]+?(?= on\b|\s*[(,]|\s+\d|$)|ineligible downfield[a-z ]*|intentional grounding|face ?mask(?: \(15 yards\))?|horse collar(?: tackle)?|chop block|clipping|tripping|taunting|targeting|(?:defensive )?too many men on field|(?:offensive|defensive) 12 on.field|disqualification|kick catch interference|(?:player )?out of bounds on [a-z]+|leverage|low block|running into the kicker|sideline infraction|sideline interference|substitution infraction)/i

function penalty(p: Any, raw: string): { text: string; yards?: number } {
  const flag = raw.slice(raw.search(PENALTY))
  const foul = flag.match(FOULS)?.[1]
  const who = flag.match(new RegExp(`(?:\\(|on [A-Z]+-)${NAME}`))?.[1]
  const said = foul ? foul.charAt(0).toUpperCase() + foul.slice(1).toLowerCase().replace(/\s*\(.*$/, '').trim() : 'Penalty'
  if (/offsetting/i.test(flag)) return { text: 'Offsetting penalties', yards: 0 }
  return { text: who ? `${said} on ${surname(who)}` : said, yards: NO_PLAY.test(raw) ? moved(p) : undefined }
}

/** Yards a penalty moved the ball for the team that has it. ESPN's yardLine counts from the home goal line, yardsToEndzone from where they're going. */
function moved(p: Any): number | undefined {
  const from = p.start?.yardsToEndzone
  const to = p.end?.yardsToEndzone
  if (typeof from !== 'number' || typeof to !== 'number' || !p.end?.team?.id || p.end.team.id !== p.start?.team?.id) return undefined
  return Math.abs(from - to) <= 60 ? from - to : undefined
}

const returned = (play: string) => {
  const m = play.match(new RegExp(`${NAME} (?:return|(?:ran|pushed) ob at [A-Z]+ -?\\d+ for|to [A-Z]+ -?\\d+ for|for) (\\d+) yards?`))
  return m && Number(m[2]) > 0 ? `${surname(m[1])} ${m[2]} yd return` : undefined
}

function kickoff(play: string, touchdown: boolean) {
  const start = /onside/i.test(play) ? 'Onside kick' : 'Kickoff'
  const back = play.replace(/^.*?\b(?:kickoff|kicks)\b/, '')
  const then = /touchback/i.test(play) ? 'touchback' : /fair catch/i.test(play) ? 'fair catch' : returned(back)
  return [start, then, touchdown && 'touchdown'].filter(Boolean).join(', ')
}

function punt(play: string, touchdown: boolean) {
  const kicker = find(play, '^')
  const start = `${kicker ? `${surname(kicker)} ` : ''}punt`.replace(/^p/, 'P')
  if (/blocked/i.test(play)) return [start, 'blocked', touchdown && 'touchdown'].filter(Boolean).join(', ')
  const distance = play.match(/punts? (\d+)/)?.[1]
  const back = play.replace(/^.*?\bpunts? \d+ yards?/, '')
  const then = /muff/i.test(back) ? 'muffed' : returned(back)
  return [distance ? `${start}, ${distance} yards` : start, then, touchdown && 'touchdown'].filter(Boolean).join(', ')
}

/** A scoring play in a few words: "Hudson 2 yd pass from Castellanos". Finished and live games word them differently. */
export function shortScore(text: string): string {
  const play = text.replace(/\s*\((?!Aborted).*$/, '').replace(/\s*PAT Attempt.*$/, '').trim()
  const pass = play.match(/^(.+?) (\d+) yds?\.? pass from (.+)$/i)
  if (pass) return `${surname(pass[1])} ${pass[2]} yd pass from ${surname(pass[3])}`
  if (/intercepted/i.test(play)) return onReturn(play, 'interception', /intercepted(?: by)?,?\s+(.+?)\s+(?:at|return)/i)
  if (/sacked|fumbled|fumble recovery/i.test(play) && !/\d yds? fumble/i.test(play)) return onReturn(play, 'fumble', /recovered by (?:[A-Z]+ )?(#?.+?)(?: at|,|$)/i)
  const livePass = play.match(/^(.+?) pass (?:complete )?to (.+?) for (\d+) yds?/i)
  if (livePass) return `${surname(livePass[2])} ${livePass[3]} yd pass from ${surname(livePass[1])}`
  const liveRun = play.match(/^(.+?) run for (\d+) yds?/i)
  if (liveRun) return `${surname(liveRun[1])} ${liveRun[2]} yd run`
  const liveReturn = play.match(/^.*?(?:(punt|kickoff|kick)\b.*?,\s*)?([^,]+?) return(?:ed)?(?: \w+)? for (\d+) yds?/i)
  if (liveReturn) return `${surname(liveReturn[2])} ${liveReturn[3]} yd ${(liveReturn[1] ?? '').toLowerCase()} return`.replace(/ {2}/, ' ')
  const other = play.match(/^(.+?) (\d+) yds?\.? (.+)$/i)
  if (other) return `${surname(other[1])} ${other[2]} yd ${other[3].replace(/^FG\b.*/, 'field goal').replace(/^rush$/i, 'run').toLowerCase()}`.replace(/ 0 yd /, ' ')
  return /^team safety/i.test(play) ? 'Safety' : play
}

/** A score by the defence: "Lee 30 yd interception return", or only "Fumble return" when nobody is named. */
function onReturn(play: string, what: 'interception' | 'fumble', by: RegExp) {
  const zone = play.match(/([A-Z][\w.' -]+?) Fumble Recovery in End ?Zone/i)?.[1]
  if (zone) return `${surname(zone)} fumble recovery`
  const who = play.match(by)?.[1]
  const yards = play.match(/return(?:ed)?(?: for)? (\d+) y/i)?.[1]
  const how = `${Number(yards) > 0 ? `${yards} yd ` : ''}${what} return`
  return who ? `${surname(who)} ${how}` : how.charAt(0).toUpperCase() + how.slice(1)
}
