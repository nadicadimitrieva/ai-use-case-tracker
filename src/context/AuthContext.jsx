import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [sessionLoaded, setSessionLoaded] = useState(false)
  // The profile is stored together with the user id it belongs to,
  // so we can tell when it still has to be loaded for a new user.
  const [profileState, setProfileState] = useState({ userId: null, profile: null })

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setSessionLoaded(true)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  const userId = session?.user?.id ?? null
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    supabase
      .from('profiles')
      .select('id, full_name, role, department_id')
      .eq('id', userId)
      .single()
      .then(({ data }) => {
        if (!cancelled) setProfileState({ userId, profile: data })
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  const profile = userId && profileState.userId === userId ? profileState.profile : null
  const loading = !sessionLoaded || (userId !== null && profileState.userId !== userId)

  const value = {
    session,
    user: session?.user ?? null,
    profile,
    isManager: profile?.role === 'manager',
    loading,
    signOut: () => supabase.auth.signOut(),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}
