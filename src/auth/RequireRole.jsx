import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { homePath, signInPath } from '../lib/accounts.js'
import { useAuth } from './useAuth.js'

export function RequireRole({ role, children }) {
  const { session, loading, signedOut } = useAuth()
  if (loading) {
    return null
  }
  if (!session) {
    return <Navigate to={signedOut ? '/volunteer/sign-in' : signInPath(role)} replace />
  }
  if (session.role !== role) {
    return <Navigate to={homePath(session.role)} replace />
  }
  return children
}

export function GuestOnly({ children }) {
  const { session, loading, clearSignedOut } = useAuth()
  const [arrivedSignedIn, setArrivedSignedIn] = useState(null)
  useEffect(() => {
    if (!loading && !session) {
      clearSignedOut()
    }
  }, [loading, session, clearSignedOut])
  if (!loading && arrivedSignedIn === null) {
    setArrivedSignedIn(Boolean(session))
  }
  if (loading || arrivedSignedIn === null) {
    return null
  }
  if (arrivedSignedIn && session) {
    return <Navigate to={homePath(session.role)} replace />
  }
  return children
}
