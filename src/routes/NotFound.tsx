import { useEffect } from 'react'
import { Link } from 'react-router'
import { PageTop } from '@/components/PageTop'
import { buttonStyle, PageTitle } from '@/components/ui'
import { useFollowingSky } from '@/lib/skies'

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
    <PageTop sky={useFollowingSky()}>
      <PageTitle>Page not found</PageTitle>
      <Link to="/" className={`${buttonStyle('primary')} mt-6`}>
        Go to Scores
      </Link>
    </PageTop>
  )
}
