/** The Sky tokens (DESIGN.md, https://doop.design/c/DSaFvbemQ0), with the website's names. */
export const colors = {
  ground: '#0a0a0c',
  ink: '#ffffff',
  mute: '#9b9ba3',
  line: 'rgba(255,255,255,0.11)',
  fill: 'rgba(255,255,255,0.12)',
  quiet: '#3d3d45',
  below: '#6a6a72',
  /** The football field's two shades. The first is the basketball court too. */
  field: '#1b1b20',
  band: '#222228',
  good: '#4cc38a',
  warn: '#f0b429',
  bad: '#ff6b61',
  /** A tab that isn't open: lighter than muted text, since the bar's glass is over whatever scrolls by. */
  idle: '#d4d4d8',
}

/** A fantasy position's colour, as text only. */
export const positions: Record<string, string> = { QB: '#f5867c', RB: '#74d69c', WR: '#8db6f5', TE: '#ecc35e' }

/** iOS picks a weight by family name, so set one of these and never `fontWeight`. */
export const fonts = {
  /** Names, scores, headings and the clock. Always capitals. */
  display: 'SofiaSansExtraCondensed_900Black',
  text: 'InstrumentSans_500Medium',
  strong: 'InstrumentSans_600SemiBold',
}

export const sizes = { micro: 10, caption: 12, small: 14, body: 15, tab: 16, period: 18, row: 22, points: 24, figure: 28, clock: 22, stat: 34, title: 46, score: 54 }

export const GUTTER = 16

/** Above and below what's in a list's row. */
export const ROW = 10

/** Space between two sections. */
export const SECTION_GAP = 32

/** A row that ends in a hairline. */
export const ruled = { borderBottomWidth: 1, borderBottomColor: colors.line } as const
export const ruledAbove = { borderTopWidth: 1, borderTopColor: colors.line } as const
