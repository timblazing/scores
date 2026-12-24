export function periodLabel(p: number) {
  if (p <= 4) return ['1st', '2nd', '3rd', '4th'][p - 1]
  return p > 5 ? `${p - 4}OT` : 'OT'
}
