import { createContext, useContext, useEffect, useState } from 'react'
import { appUrl, authCallbackError, configMessage, recoveryCallback, supabase } from '../services/supabase'
import { displayError } from '../utils/errors'

const AuthContext = createContext(null)
const recoveryKey = 'scadenzaauto:recovery'

function run(request) {
  if (!supabase) throw displayError(configMessage)
  return request(supabase.auth).then(({ error }) => {
    if (error) throw error
  })
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(Boolean(supabase))
  const [recoveryUser, setRecoveryUser] = useState(() => sessionStorage.getItem(recoveryKey))
  const [callbackError, setCallbackError] = useState(authCallbackError)

  useEffect(() => {
    if (!supabase) {
      if (authCallbackError) window.history.replaceState(window.history.state, '', appUrl())
      return
    }

    let active = true
    const initialization = supabase.auth.initialize()
    function acceptSession(event, nextSession) {
      if (!active) return
      if (event === 'PASSWORD_RECOVERY' && nextSession) {
        sessionStorage.setItem(recoveryKey, nextSession.user.id)
        setRecoveryUser(nextSession.user.id)
      }
      if (event === 'SIGNED_OUT' || (event === 'INITIAL_SESSION' && !nextSession)) {
        sessionStorage.removeItem(recoveryKey)
        setRecoveryUser(null)
      }
      setSession(nextSession)
      setLoading(false)
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event !== 'INITIAL_SESSION') {
        acceptSession(event, nextSession)
        return
      }
      initialization.then(({ error }) => {
        if (!active) return
        if (authCallbackError || (recoveryCallback && error)) {
          window.history.replaceState(window.history.state, '', appUrl())
          setCallbackError(true)
        }
        acceptSession(recoveryCallback && !error ? 'PASSWORD_RECOVERY' : event, nextSession)
      })
    })
    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const value = {
    session,
    user: session?.user,
    loading,
    recovering: Boolean(session && recoveryUser === session.user.id),
    callbackError,
    signIn: (email, password) => run((auth) => auth.signInWithPassword({ email, password })),
    signUp: (email, password, fullName) => run((auth) => auth.signUp({
      email, password, options: { data: { full_name: fullName }, emailRedirectTo: appUrl() },
    })),
    forgot: (email) => run((auth) => auth.resetPasswordForEmail(email, { redirectTo: appUrl() })),
    reset: async (password) => {
      await run((auth) => auth.updateUser({ password }))
      sessionStorage.removeItem(recoveryKey)
      setRecoveryUser(null)
    },
    signOut: () => run((auth) => auth.signOut({ scope: 'local' })),
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
