import { useEffect } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/ui'

export function NotFoundPage() {
  useEffect(() => {
    document.title = 'Not found · Scores'
    // The SPA fallback answers 200, so keep unknown URLs out of search results.
    const robots = Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' })
    document.head.append(robots)
    return () => {
      document.title = 'Scores'
      robots.remove()
    }
  }, [])
  return (
    <div className="px-3 lg:px-0">
      <PageHeader title="Page not found" />
      <div className="rounded-card bg-panel p-8 text-center">
        <p className="text-sm text-ink-soft">There’s nothing at this address.</p>
        <Link to="/" className="mt-4 inline-block rounded-full bg-selected px-4 py-2 text-sm font-medium hover:bg-line-strong">
          Go to Scores
        </Link>
      </div>
    </div>
  )
}
