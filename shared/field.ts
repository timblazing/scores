// The drawn football field: a perspective strip seen from the near sideline. `x` is yards from the away
// goal line, with an end zone on each side (-10 to 110); `t` runs from the far sideline (0) to the near one (1).

/** How much narrower the far sideline is on each side, as a share of the width. */
const TAPER = 0.055
/** Where the ball and the drive sit between the sidelines. */
export const BALL_ROW = 0.6

export interface FieldShape {
  width: number
  height: number
  /** Room above the field for the logo. */
  top: number
  x: (yard: number, t: number) => number
  y: (t: number) => number
  /** The corners of a stretch of field, for an SVG polygon. */
  zone: (from: number, to: number) => string
}

export function fieldShape(width: number, field: number, top: number): FieldShape {
  const x = (yard: number, t: number) => {
    const inset = width * TAPER * (1 - t)
    return inset + ((yard + 10) / 120) * (width - 2 * inset)
  }
  const y = (t: number) => top + t * field
  const zone = (from: number, to: number) => `${x(from, 0)},${y(0)} ${x(to, 0)},${y(0)} ${x(to, 1)},${y(1)} ${x(from, 1)},${y(1)}`
  return { width, height: top + field + 1, top, x, y, zone }
}

/** An end zone's name: along the slanted end zone, in full when that's still easy to read. */
export function endZoneText(shape: FieldShape, side: 'away' | 'home', team: { name: string; abbr: string }) {
  const yard = side === 'away' ? -5 : 105
  const [top, bottom] = [shape.x(yard, 0), shape.x(yard, 1)]
  const field = shape.y(1) - shape.y(0)
  const depth = shape.x(yard + 5, 0.5) - shape.x(yard - 5, 0.5)
  const fit = (text: string) => Math.min(depth * 0.66, (field * 0.86) / (text.length * 0.44))
  const text = fit(team.name) >= 13 ? team.name : team.abbr
  const shear = (Math.atan2(bottom - top, field) * 180) / Math.PI
  return {
    text: text.toUpperCase(),
    size: fit(text),
    transform: `translate(${(top + bottom) / 2} ${shape.y(0.5)}) skewX(${shear}) rotate(${side === 'away' ? -90 : 90})`,
  }
}

export const YARD_NUMBERS = [20, 40, 50, 60, 80].map((yard) => ({ yard, label: String(yard > 50 ? 100 - yard : yard) }))
