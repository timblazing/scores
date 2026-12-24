import clsx from 'clsx'
import type { ReactNode } from 'react'

/** A table of player stats that scrolls sideways under a fixed first column when it's too wide. `lead` is the header cells before the stat labels. */
export function StatTable({ lead, labels, children }: { lead: ReactNode; labels: string[]; children: ReactNode }) {
  return (
    <div className="no-scrollbar overflow-x-auto">
      <table className="w-full min-w-max text-small tnum">
        <thead className="text-mute">
          <tr>
            {lead}
            {labels.map((l, i) => (
              <th key={i} className="pt-3 pb-2 pl-3 text-right">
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

export const LeadHeading = ({ children }: { children?: ReactNode }) => <th className="sticky left-0 z-10 bg-ground pt-3 pb-2 text-left">{children}</th>

export const LeadCell = ({ children, className }: { children: ReactNode; className?: string }) => (
  <td className={clsx('sticky left-0 z-10 bg-ground py-[7px] text-body font-semibold whitespace-nowrap', className)}>{children}</td>
)

export const StatCells = ({ values, bold }: { values: string[]; bold?: (i: number) => boolean }) =>
  values.map((v, i) => (
    <td key={i} className={clsx('py-[7px] pl-3 text-right whitespace-nowrap', bold?.(i) && 'font-semibold')}>
      {v}
    </td>
  ))
