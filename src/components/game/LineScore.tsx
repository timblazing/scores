import type { Game } from '@/lib/espn'
import { periodLabel } from './period'

/** Points by period. */
export function LineScore({ game }: { game: Game }) {
  if (!game.home.linescores.length) return null
  const periods = Array.from({ length: Math.max(4, game.home.linescores.length, game.away.linescores.length) }, (_, i) => i + 1)
  return (
    <table className="my-2 w-full tnum">
      <thead className="text-small text-mute">
        <tr>
          <th />
          {periods.map((p) => (
            <th key={p} className="py-1 pl-3 text-right">
              {p <= 4 ? p : periodLabel(p)}
            </th>
          ))}
          <th className="w-[52px] text-right">T</th>
        </tr>
      </thead>
      <tbody>
        {[game.away, game.home].map((side) => (
          <tr key={side.id}>
            <td className="py-1 font-semibold">{side.name}</td>
            {periods.map((p) => (
              <td key={p} className="pl-3 text-right">
                {side.linescores[p - 1] ?? '–'}
              </td>
            ))}
            <td className="display text-right text-[26px]">{side.score}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
