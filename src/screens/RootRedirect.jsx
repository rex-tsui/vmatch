import { Navigate } from 'react-router-dom'
import { homePath } from '../lib/accounts.js'
import { useAuth } from '../auth/useAuth.js'
import { HomeScreen } from './HomeScreen.jsx'

export function RootRedirect() {
  const { session, loading } = useAuth()
  if (loading) {
    return null
  }
  if (!session) {
    return <HomeScreen />
  }
  return <Navigate to={homePath(session.role)} replace />
}
