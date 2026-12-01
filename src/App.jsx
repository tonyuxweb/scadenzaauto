import { lazy, Suspense } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { GuestRoute } from './components/AuthForm'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Register from './pages/Register'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'

import DashboardLayout from './layouts/DashboardLayout'
import Loading from './components/Loading'
import NotFound from './pages/NotFound'
const Settings = lazy(() => import('./pages/Settings'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Documents = lazy(() => import('./pages/Documents'))
const Expenses = lazy(() => import('./pages/Expenses'))
const Maintenance = lazy(() => import('./pages/Maintenance'))
const Expirations = lazy(() => import('./pages/Expirations'))
const Cars = lazy(() => import('./pages/Cars'))
const CarDetails = lazy(() => import('./pages/CarDetails'))

function AppRoutes() {
  const { loading, recovering, callbackError, user } = useAuth()
  if (loading) return <Loading />
  return <HashRouter>
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
        <Route path="/registrazione" element={<GuestRoute><Register /></GuestRoute>} />
        <Route path="/password-dimenticata" element={<GuestRoute><ForgotPassword /></GuestRoute>} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout key={user?.id} />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/impostazioni" element={<Settings />} />
            <Route path="/automobili" element={<Cars />} />
            <Route path="/automobili/:id" element={<CarDetails />} />
            <Route path="/scadenze" element={<Expirations />} />
            <Route path="/manutenzione" element={<Maintenance />} />
            <Route path="/spese" element={<Expenses />} />
            <Route path="/documenti" element={<Documents />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>
        <Route index element={<Navigate to={recovering ? '/reset-password' : callbackError && !user ? '/password-dimenticata' : '/dashboard'} replace />} />
      </Routes>
    </Suspense>
  </HashRouter>
}

export default function App() {
  return <AuthProvider><AppRoutes /></AuthProvider>
}
