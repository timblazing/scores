import clsx from 'clsx'
import type { ReactNode } from 'react'

/** A wide table of player stats that scrolls sideways under a fixed first column. `lead` is the header cells before the stat labels. */
export function StatTable({ lead, labels, children }: { lead: ReactNode; labels: string[]; children: ReactNode }) {
  return (
    <div className="no-scrollbar overflow-x-auto pb-2">
      <table className="w-full min-w-max text-[13px]">
        <thead>
          <tr className="text-[11px] text-ink-muted">
            {lead}
            {labels.map((l, i) => (
              <th key={i} className="px-2 py-1.5 font-normal last:pr-4">
                {l}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

export const LeadHeading = ({ children }: { children?: ReactNode }) => <th className="sticky left-0 z-10 bg-panel py-1.5 pl-4 text-left font-normal">{children}</th>

export const LeadCell = ({ children, className }: { children: ReactNode; className?: string }) => (
  <td className={clsx('sticky left-0 z-10 bg-panel py-2 pl-4', className)}>{children}</td>
)

export const StatCells = ({ values, bold }: { values: string[]; bold?: (i: number) => boolean }) =>
  values.map((v, i) => (
    <td key={i} className={clsx('px-2 py-2 text-center tnum last:pr-4', bold?.(i) && 'font-semibold')}>
      {v}
    </td>
  ))
