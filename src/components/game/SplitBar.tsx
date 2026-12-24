import clsx from 'clsx'

/** Two values growing out from the middle, the better one in white. `better` defaults to the larger. */
export function SplitBar({ away, home, better = away - home }: { away: number; home: number; better?: number }) {
  const total = away + home
  const width = (v: number) => `${total ? (v / total) * 100 : 0}%`
  const fill = (wins: boolean) => clsx('h-full', wins ? 'bg-ink' : 'bg-below')
  return (
    <div className="grid h-1.5 grid-cols-2 gap-1" aria-hidden>
      <div className="flex justify-end bg-line">
        <div className={fill(better > 0)} style={{ width: width(away) }} />
      </div>
      <div className="bg-line">
        <div className={fill(better < 0)} style={{ width: width(home) }} />
      </div>
    </div>
  )
}
