import { useEffect, useMemo, useState } from 'react'
import { createAccounts } from '../lib/supabase.js'
import { AuthContext } from './auth-context.js'

export function AuthProvider({ children, accounts }) {
  const api = useMemo(() => accounts ?? createAccounts(), [accounts])
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [signedOut, setSignedOut] = useState(false)

  useEffect(() => {
    let active = true
    api.getSession()
      .then((next) => {
        if (!active) {
          return
        }
        setSession(next)
        setLoading(false)
      })
      .catch(() => {
        if (!active) {
          return
        }
        setSession(null)
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [api])

  const value = useMemo(
    () => ({
      session,
      loading,
      signedOut,
      async signIn(input) {
        const next = await api.signIn(input)
        setSignedOut(false)
        setSession(next)
        return next
      },
      async signUp(input) {
        const next = await api.signUp(input)
        setSignedOut(false)
        setSession(next)
        return next
      },
      async signOut() {
        await api.signOut()
        setSignedOut(true)
        setSession(null)
      },
      async updateProfile(input) {
        const next = await api.updateProfile(input)
        setSession(next)
        return next
      },
      async updateOrganisation(input) {
        const next = await api.updateOrganisation(input)
        setSession(next)
        return next
      },
      clearSignedOut() {
        setSignedOut(false)
      },
      activities: api.activities,
      feedback: api.feedback,
    }),
    [api, session, loading, signedOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
