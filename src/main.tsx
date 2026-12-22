import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Navigate, Outlet, RouterProvider, useLocation, useParams } from 'react-router'
import { Layout } from './components/Layout'
import { isLeague } from './lib/espn'
import type { Section } from './lib/sports'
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
function LegacySection({ section }: { section: Section }) {
  const params = new URLSearchParams(useLocation().search)
  const league = [params.get('league'), localStorage.getItem('scores.league')].find(isLeague) ?? 'nfl'
  return <Navigate to={`/${league}/${section}`} replace />
}

/** Old /:league/scores links move to /:league while keeping date/week query params. */
function LeagueScoresRedirect() {
  const { league } = useParams()
  const { search } = useLocation()
  return <Navigate to={`/${league}${search}`} replace />
}

// Scores ships in the main bundle; every other page loads its own chunk on first visit.
const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <ScoresPage /> },
      { path: '/settings', lazy: () => import('./routes/Settings').then((m) => ({ Component: m.SettingsPage })) },
      {
        path: '/:league',
        element: <SportGuard />,
        children: [
          { index: true, element: <ScoresPage />, handle: { section: 'scores' } },
          { path: 'scores', element: <LeagueScoresRedirect /> },
          { path: 'schedule', handle: { section: 'schedule' }, lazy: () => import('./routes/Schedule').then((m) => ({ Component: m.SchedulePage })) },
          { path: 'standings', handle: { section: 'standings' }, lazy: () => import('./routes/Standings').then((m) => ({ Component: m.StandingsPage })) },
          { path: 'stats', handle: { section: 'stats' }, lazy: () => import('./routes/Stats').then((m) => ({ Component: m.StatsPage })) },
          { path: 'teams', element: <Navigate to="../standings" replace /> },
          { path: 'game/:id', lazy: () => import('./routes/Game').then((m) => ({ Component: m.GamePage })) },
          { path: 'team/:id', handle: { split: true }, lazy: () => import('./routes/Team').then((m) => ({ Component: m.TeamPage })) },
          { path: 'player/:id', lazy: () => import('./routes/Player').then((m) => ({ Component: m.PlayerPage })) },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
      { path: '/standings', element: <LegacySection section="standings" /> },
      { path: '/teams', element: <LegacySection section="standings" /> },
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
