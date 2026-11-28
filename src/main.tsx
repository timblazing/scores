import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { Layout } from './components/Layout'
import { GamePage } from './routes/Game'
import { PicksPage } from './routes/Picks'
import { FantasyPage } from './routes/Fantasy'
import { SettingsPage } from './routes/Settings'
import { SearchPage } from './components/Search'
import { NewsPage } from './routes/News'
import { PlayerPage } from './routes/Player'
import { ScoresPage } from './routes/Scores'
import { StandingsPage } from './routes/Standings'
import { TeamPage } from './routes/Team'
import { TeamsPage } from './routes/Teams'
import './index.css'
import { Capacitor } from '@capacitor/core'
import { StatusBar, Style } from '@capacitor/status-bar'

if (Capacitor.isNativePlatform()) {
  StatusBar.setStyle({ style: Style.Dark }).catch(() => {})
}

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: true } },
})

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <ScoresPage /> },
      { path: '/fantasy', element: <FantasyPage /> },
      { path: '/settings', element: <SettingsPage /> },
      { path: '/search', element: <SearchPage /> },
      { path: '/picks', element: <PicksPage /> },
      { path: '/standings', element: <StandingsPage /> },
      { path: '/teams', element: <TeamsPage /> },
      { path: '/news', element: <NewsPage /> },
      { path: '/:league/game/:id', element: <GamePage /> },
      { path: '/:league/team/:id', element: <TeamPage /> },
      { path: '/:league/player/:id', element: <PlayerPage /> },
      { path: '*', element: <ScoresPage /> },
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
