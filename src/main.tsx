import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { Layout } from './components/Layout'
import { SearchPage } from './components/Search'
import { ScoresPage } from './routes/Scores'
import './index.css'

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: true } },
})

// Scores and Search ship in the main bundle; every other page loads its own chunk on first visit.
const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <ScoresPage />, handle: { split: true } },
      { path: '/search', element: <SearchPage /> },
      { path: '/fantasy', lazy: () => import('./routes/Fantasy').then((m) => ({ Component: m.FantasyPage })) },
      { path: '/settings', lazy: () => import('./routes/Settings').then((m) => ({ Component: m.SettingsPage })) },
      { path: '/picks', lazy: () => import('./routes/Picks').then((m) => ({ Component: m.PicksPage })) },
      { path: '/standings', handle: { split: true }, lazy: () => import('./routes/Standings').then((m) => ({ Component: m.StandingsPage })) },
      { path: '/teams', lazy: () => import('./routes/Teams').then((m) => ({ Component: m.TeamsPage })) },
      { path: '/news', lazy: () => import('./routes/News').then((m) => ({ Component: m.NewsPage })) },
      { path: '/:league/game/:id', lazy: () => import('./routes/Game').then((m) => ({ Component: m.GamePage })) },
      { path: '/:league/team/:id', handle: { split: true }, lazy: () => import('./routes/Team').then((m) => ({ Component: m.TeamPage })) },
      { path: '/:league/player/:id', lazy: () => import('./routes/Player').then((m) => ({ Component: m.PlayerPage })) },
      { path: '*', lazy: () => import('./routes/NotFound').then((m) => ({ Component: m.NotFoundPage })) },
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
