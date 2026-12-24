import type { Game } from '@/lib/espn'
import type { LiveDrive } from '@/lib/football'

/** A yard from the away goal line as a position across the drawn field, between its 8% end zones. */
const fx = (yard: number) => `${8 + yard * 0.84}%`

/** The live football field: a square for the ball, a line for the first down, and the last play. */
export function Field({ game, drive }: { game: Game; drive: LiveDrive }) {
  const { ball, firstDown, spot, team, last } = drive
  if (ball == null) return null
  const endZone = 'display grid place-items-center overflow-hidden bg-fill text-row'
  return (
    <div className="mb-7">
      <div className="relative grid h-[54px] grid-cols-[8%_repeat(10,1fr)_8%]" role="img" aria-label={spot ? `Ball on ${spot}` : 'Field position'}>
        <span className={endZone}>
          <span className="-rotate-90">{game.away.abbr}</span>
        </span>
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className="relative border-r border-line">
            {i > 0 && <span className="absolute bottom-0 left-0 -translate-x-1/2 bg-ground px-0.5 text-micro text-mute">{i <= 5 ? i * 10 : 100 - i * 10}</span>}
          </span>
        ))}
        <span className={endZone}>
          <span className="rotate-90">{game.home.abbr}</span>
        </span>
        {firstDown != null && <span className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-mute" style={{ left: fx(firstDown) }} />}
        <span className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-ink" style={{ left: fx(ball) }} />
        <span className="absolute top-1/2 size-[11px] -translate-1/2 bg-ink" style={{ left: fx(ball) }} />
      </div>
      <p className="mt-2.5">{last?.text}</p>
      <p className="text-small text-mute">
        {team.name} ball{drive.description && `, ${drive.description}`}
      </p>
    </div>
  )
}
