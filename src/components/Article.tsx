import type { Article as Story } from '@/lib/espn'
import { ago } from '@/lib/format'

export function Article({ a }: { a: Story }) {
  return (
    <a href={a.url} target="_blank" rel="noreferrer" className="flex gap-3 overflow-hidden rounded-card bg-panel p-3 hover:bg-selected sm:block sm:p-0">
      {a.image && <img src={a.image} alt="" loading="lazy" className="aspect-square w-24 shrink-0 rounded-card object-cover sm:aspect-video sm:w-full sm:rounded-none" />}
      <div className="min-w-0 sm:p-4">
        <h3 className="text-[15px] leading-snug font-semibold tracking-ui">{a.headline}</h3>
        {a.description && <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-ink-soft">{a.description}</p>}
        <p className="mt-2 text-[12px] text-ink-muted">{[ago(a.published), a.teams.slice(0, 2).join(', ')].filter(Boolean).join(' · ')}</p>
      </div>
    </a>
  )
}
