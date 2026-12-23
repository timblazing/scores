// Team colours for the sky and the win-chance chart, ported from docs/mockups/sky/pair.js.
// Every colour returned carries white text at 4.5:1 and stands off the ground. The two sides aim for
// FAR apart (OKLab distance) and never fall under 0.14 for NFL and NBA teams (tests/sky.cjs).

type Vec = [number, number, number]

/** The part of ESPN's team that decides its colours. `Side` fits. */
export interface TeamColors {
  color: string
  altColor: string
}

export const FAR = 0.15
const TOP = 0.18
const LOW = 0.07
/** Below this chroma a colour is a grey. */
const GREY = 0.035
const MID_GREY = '#73737b'
const DARK_GREY = '#3d3d45'

const lin = (c: number) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4)
const gam = (c: number) => Math.round(255 * Math.min(1, Math.max(0, c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)))

function rgb(h: string): Vec {
  const n = parseInt(h.replace('#', ''), 16)
  return [lin((n >> 16) & 255), lin((n >> 8) & 255), lin(n & 255)]
}

const hex = (r: Vec) => '#' + r.map((c) => gam(c).toString(16).padStart(2, '0')).join('')
const lum = (r: Vec) => 0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2]

function lab([r, g, b]: Vec): Vec {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

function unlab([L, a, b]: Vec): Vec {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

const chroma = (o: Vec) => Math.hypot(o[1], o[2])
const inGamut = (r: Vec) => r.every((c) => c > -0.002 && c < 1.002)

/** Same hue, moved to lightness L, chroma cut only as far as sRGB needs. */
function at(o: Vec, L: number): Vec {
  for (let k = 1; k > 0; k -= 0.02) {
    const r = unlab([L, o[1] * k, o[2] * k])
    if (inGamut(r)) return r
  }
  return unlab([L, 0, 0])
}

/** OKLab distance between two colours. */
export function dist(a: string, b: string) {
  const x = lab(rgb(a))
  const y = lab(rgb(b))
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2])
}

/** Keeps the hue and brings the lightness into the band where white text reads. */
export function tune(h: string) {
  const o = lab(rgb(h))
  if (chroma(o) < GREY) return o[0] > 0.5 ? MID_GREY : DARK_GREY
  let L = o[0]
  let r = at(o, L)
  while (lum(r) > TOP) r = at(o, (L -= 0.004))
  while (lum(r) < LOW) r = at(o, (L += 0.004))
  return hex(r)
}

/** A team's options, best first: primary, alternate, a deep or bright take on the primary, then greys. */
function options(t: TeamColors) {
  const primary = tune(t.color)
  const o = lab(rgb(primary))
  const list = [primary, tune(t.altColor)]
  if (chroma(o) >= GREY)
    for (const d of [-0.17, 0.17]) {
      const r = at(o, o[0] + d)
      if (lum(r) <= TOP && lum(r) >= 0.02) list.push(hex(r))
    }
  return [...list, MID_GREY, DARK_GREY]
}

/**
 * Two colours that can be told apart. The keeper (the followed team, else home) wears its own colour;
 * the other side takes its first option far enough away, or the farthest one.
 */
export function pair(away: TeamColors, home: TeamColors, keep: 'away' | 'home' = 'home') {
  const kept = tune((keep === 'away' ? away : home).color)
  const all = options(keep === 'away' ? home : away)
  const d = all.map((x) => dist(kept, x))
  const far = d.findIndex((x) => x >= FAR)
  const other = all[far < 0 ? d.indexOf(Math.max(...d)) : far]
  return keep === 'away' ? { away: kept, home: other } : { away: other, home: kept }
}

/** The same colour, darker, for before a game. */
export function dusk(h: string) {
  const o = lab(rgb(h))
  return hex(at([o[0], o[1] * 0.8, o[2] * 0.8], o[0] * 0.6))
}
