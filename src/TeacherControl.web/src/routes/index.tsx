import { Route, Routes } from 'react-router'
import { BingoPage } from '@/features/bingo'
import { VzorPage } from '@/features/vzor'
import { AbstencePage } from '@/features/abstence'
import { RatingPage } from '@/features/rating'
import { RecenzePage, ReportsPage } from '@/features/recenze'
import { FeatureTodo } from './FeatureTodo'
import { RequireRole } from '@/shared/auth'

/**
 * Jediné místo, kde se přidávají stránky featur.
 * Až budeš mít stránku hotovou, nahraď u své featury `element` za svoji komponentu.
 */
export const APP_ROUTES = [
  { path: '/vzor', label: 'Vzor', element: <VzorPage /> },
  { path: '/bingo', label: 'F1 Bingo', element: <BingoPage /> },
  { path: '/rating', label: 'F2 Rating', element: <RatingPage /> },
  { path: '/recenze', label: 'F3 Recenze', element: <RecenzePage /> },
  { path: '/abstence', label: 'F4 Abstence', element: <AbstencePage /> },
  { path: '/pololeti', label: 'F5 Pololetí', element: <FeatureTodo code="F5" name="Pololetí" /> },
  { path: '/login', label: 'F6 Login', element: <FeatureTodo code="F6" name="Login" /> },
]

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<VzorPage />} />
      {APP_ROUTES.map((route) => (
        <Route key={route.path} path={route.path} element={route.element} />
      ))}
      <Route
        path="/recenze/reports"
        element={
          <RequireRole role="admin">
            <ReportsPage />
          </RequireRole>
        }
      />
    </Routes>
  )
}
