import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Loading } from './ui'
import { useAuth } from '../context/AuthContext'

// Wraps pages that need a login. With managerOnly, employees are sent home.
export default function ProtectedRoute({ managerOnly = false }) {
  const { user, isManager, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Loading />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (managerOnly && !isManager) return <Navigate to="/" replace />

  return <Outlet />
}
