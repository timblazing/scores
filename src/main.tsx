import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Navigate, Outlet, RouterProvider, useLocation, useParams } from 'react-router'
import { Layout } from './components/Layout'
import { SearchPage } from './components/Search'
import { isLeague } from './lib/espn'
import type { RouteHandle } from './lib/sports'
import { NotFoundPage } from './routes/NotFound'
import { ScoresPage } from './routes/Scores'
import './index.css'

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: true } },
})

/** Renders a sport's pages only for a known league. */
function SportGuard() {
  const { league } = useParams()
  return isLeague(league) ? <Outlet /> : <NotFoundPage />
}

/** Old single-page URLs (/standings?league=nba) move to the sport's page. */
function LegacySection({ section }: { section: string }) {
  const params = new URLSearchParams(useLocation().search)
  const league = [params.get('league'), localStorage.getItem('scores.league')].find(isLeague) ?? 'nfl'
  return <Navigate to={`/${league}/${section}`} replace />
}


const section = (handle: RouteHandle) => ({ handle })

// Scores and Search ship in the main bundle; every other page loads its own chunk on first visit.
const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <ScoresPage /> },
      { path: '/search', element: <SearchPage /> },
      { path: '/settings', lazy: () => import('./routes/Settings').then((m) => ({ Component: m.SettingsPage })) },
      {
        path: '/:league',
        element: <SportGuard />,
        children: [
          { index: true, ...section({ section: 'overview' }), lazy: () => import('./routes/Overview').then((m) => ({ Component: m.OverviewPage })) },
          { path: 'scores', element: <ScoresPage />, ...section({ section: 'scores' }) },
          { path: 'schedule', ...section({ section: 'schedule' }), lazy: () => import('./routes/Schedule').then((m) => ({ Component: m.SchedulePage })) },
          { path: 'standings', ...section({ section: 'standings' }), lazy: () => import('./routes/Standings').then((m) => ({ Component: m.StandingsPage })) },
          { path: 'stats', ...section({ section: 'stats' }), lazy: () => import('./routes/Stats').then((m) => ({ Component: m.StatsPage })) },
          { path: 'teams', ...section({ section: 'teams' }), lazy: () => import('./routes/Teams').then((m) => ({ Component: m.TeamsPage })) },
          { path: 'game/:id', lazy: () => import('./routes/Game').then((m) => ({ Component: m.GamePage })) },
          { path: 'team/:id', handle: { split: true }, lazy: () => import('./routes/Team').then((m) => ({ Component: m.TeamPage })) },
          { path: 'player/:id', lazy: () => import('./routes/Player').then((m) => ({ Component: m.PlayerPage })) },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
      { path: '/standings', element: <LegacySection section="standings" /> },
      { path: '/teams', element: <LegacySection section="teams" /> },
      { path: '/news', element: <Navigate to="/" replace /> },
      { path: '/fantasy', element: <Navigate to="/" replace /> },
      { path: '/picks', element: <Navigate to="/" replace /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
