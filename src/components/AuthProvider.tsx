'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { authApi } from '@/lib/api'
import { setUnauthorizedHandler } from '@/lib/http'
import { loadEnvironment } from '@/lib/environment'

// The real credential is an HttpOnly cookie issued by Portal.Api, which JavaScript
// cannot read. `lgns` is only a client-side marker saying a sign-in succeeded —
// the same trick the Angular app used. Authorisation itself is enforced by the API:
// any request without the real cookie comes back 401, which clears this marker.
const MARKER = 'lgns'

export function markerExists(): boolean {
  return typeof document !== 'undefined' && document.cookie.includes(`${MARKER}=`)
}

export function createMarker(): void {
  const expires = new Date(Date.now() + 1000 * 60 * 8).toUTCString()
  document.cookie = `${MARKER}=true;path=/;SameSite=None;Secure;expires=${expires}`
}

function clearMarker(): void {
  document.cookie = `${MARKER}=; Max-Age=0; path=/`
}

interface AuthValue {
  isAuthenticated: boolean
  /** False until the first client render, when cookies become readable. */
  ready: boolean
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  forgetSession: () => void
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  // Static export prerenders on the server where document does not exist, so the
  // first render must assume "unknown" and settle after mount. Without `ready`
  // the guard would bounce a signed-in user to /login on every hard refresh.
  const [isAuthenticated, setAuthenticated] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setAuthenticated(markerExists())
    setReady(true)
    // Resolves which environment's reCAPTCHA/social keys to use. Deliberately not
    // awaited: it must never delay or block the UI, and it falls back to dev keys.
    void loadEnvironment()
  }, [])

  const forgetSession = useCallback(() => {
    clearMarker()
    setAuthenticated(false)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(forgetSession)
  }, [forgetSession])

  const signIn = useCallback(async (email: string, password: string) => {
    const result = await authApi.signIn({ email, password })
    if (result?.succeeded) {
      createMarker()
      setAuthenticated(true)
    }
  }, [])

  const signOut = useCallback(async () => {
    try {
      await authApi.signOut()
    } finally {
      forgetSession()
    }
  }, [forgetSession])

  const value = useMemo(
    () => ({ isAuthenticated, ready, signIn, signOut, forgetSession }),
    [isAuthenticated, ready, signIn, signOut, forgetSession]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

/** Redirects to /login once we know the visitor has no session. */
export function useRequireAuth(): { allowed: boolean } {
  const { isAuthenticated, ready } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (ready && !isAuthenticated) router.replace('/login')
  }, [ready, isAuthenticated, router])

  return { allowed: ready && isAuthenticated }
}
