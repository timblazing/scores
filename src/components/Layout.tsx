import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import { SearchPage } from './Search'
import { SiteHeader } from './SiteHeader'

/** Every page draws its own Sky, which sits behind the header. */
export function Layout() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <div className="relative isolate min-h-dvh pt-safe">
      <SiteHeader pathname={pathname} />
      <main className="page pb-[calc(48px+env(safe-area-inset-bottom))] lg:pb-16">
        <Outlet />
      </main>
      <SearchPage />
    </div>
  )
}
