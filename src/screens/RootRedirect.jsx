import { Navigate } from 'react-router-dom'
import { homePath } from '../lib/accounts.js'
import { useAuth } from '../auth/useAuth.js'

export function RootRedirect() {
  const { session, loading } = useAuth()
  if (loading) {
    return null
  }
  if (!session) {
    return <Navigate to="/volunteer/sign-in" replace />
  }
  return <Navigate to={homePath(session.role)} replace />
}
