const PATHS = {
  search: 'M10.5 4a6.5 6.5 0 100 13 6.500 6.500 0 000-13zM15.500 15.500L20 20',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  down: 'M5 9l7 7 7-7',
}

export function Icon({ name, size = 21, className }: { name: keyof typeof PATHS; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <path d={PATHS[name]} />
    </svg>
  )
}

/** The pixel S beside the wordmark. */
export const Mark = () => (
  <svg width={20} height={20} viewBox="0 0 6 6" fill="currentColor" aria-hidden className="shrink-0">
    <path d="M0 0h2v1H0zM3 0h3v3H5V1H3zM0 2h1v1h1v1h1v1h1v1H2V5H1V4H0zM4 4h1v1H4zM2 2h1v1H2z" />
  </svg>
)
