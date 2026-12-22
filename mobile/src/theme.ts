/**
 * Colours from the Scores design system (https://doop.design/c/QxslUxzSDu), the same tokens the
 * website uses: black ground, flat #111 panels, white ink in steps, blue for live, green/amber/red
 * for status only. The app keeps native fonts and controls.
 */
export const colors = {
  bg: '#000000', // ground
  surface: '#111111', // panel
  raised: '#171717',
  line: 'rgba(255,255,255,0.07)',
  lineStrong: 'rgba(255,255,255,0.14)',
  fg: '#ffffff', // ink
  muted: '#999999', // ink-muted
  faint: '#666666', // ink-faint
  live: '#0099ff', // accent: live games
  liveSoft: 'rgba(0,153,255,0.12)', // accent-soft: behind live marks
  win: '#00bb88', // good
  warn: '#f7b95c',
  bad: '#ff5a4f', // losses, injuries, errors, destructive actions
}

/** Position badge colors, from sleeper-fantasy-dashboard's dark position tokens. */
export const positions: Record<string, { fg: string; bg: string }> = {
  QB: { fg: '#f5867c', bg: 'rgba(120,32,38,0.55)' },
  RB: { fg: '#74d69c', bg: 'rgba(22,84,52,0.55)' },
  WR: { fg: '#8db6f5', bg: 'rgba(28,58,116,0.55)' },
  TE: { fg: '#ecc35e', bg: 'rgba(96,72,18,0.55)' },
}

const radius = 20

export const scoreFont = 'BarlowCondensed_600SemiBold'

export const card = { backgroundColor: colors.surface, borderRadius: radius, borderCurve: 'continuous' as const, overflow: 'hidden' as const }
