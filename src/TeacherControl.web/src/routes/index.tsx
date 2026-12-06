import { Route, Routes } from 'react-router'
import { BingoPage } from '@/features/bingo'
import { VzorPage } from '@/features/vzor'
import { AbstencePage, TeacherProfilePage } from '@/features/abstence'
import { PololetiPage } from '@/features/pololeti'
import { RatingPage } from '@/features/rating'
import { LoginPage, RegisterPage } from '@/features/auth'
import { UserPage } from '@/features/user'
import { RecenzePage } from '@/features/recenze'

// import { FeatureTodo } from './FeatureTodo'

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
  { path: '/ucitel/:teacherId', element: <TeacherProfilePage /> },
  { path: '/pololeti', label: 'F5 Pololetí', element: <PololetiPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '/user', label: 'Můj profil', element: <UserPage /> },
  { path: '/profile', element: <UserPage /> },
  { path: '/login', element: <LoginPage /> },
]

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<VzorPage />} />
      {APP_ROUTES.map((route) => (
        <Route key={route.path} path={route.path} element={route.element} />
      ))}
    </Routes>
  )
}
