'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { authApi } from '@/lib/api'
import { errorMessage } from '@/lib/http'
import { getEnvironment } from '@/lib/environment'
import { createMarker } from './AuthProvider'
import { Alert } from './ui'

// Minimal surface of the Google Identity Services script we actually use.
interface GoogleIdentity {
  accounts: {
    id: {
      initialize(config: { client_id: string; callback: (r: { credential: string }) => void }): void
      renderButton(parent: HTMLElement, options: Record<string, unknown>): void
    }
  }
}

declare global {
  interface Window {
    google?: GoogleIdentity
  }
}

const SCRIPT_SRC = 'https://accounts.google.com/gsi/client'

function loadScript(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve()

  const existing = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_SRC}"]`)
  if (existing) {
    return new Promise((resolve, reject) => {
      existing.addEventListener('load', () => resolve())
      existing.addEventListener('error', () => reject(new Error('failed to load')))
    })
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('failed to load'))
    document.head.appendChild(script)
  })
}

/**
 * Renders Google's own button and exchanges the ID token for a portal session via
 * /user/externalLogin — the endpoint the Angular app posted its social user to.
 *
 * This only works when the origin serving the app is an authorised JavaScript
 * origin on the OAuth client; a new dev port is rejected until it is added there.
 */
export default function GoogleSignInButton() {
  const container = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    loadScript()
      .then(() => {
        if (cancelled || !container.current || !window.google) return

        window.google.accounts.id.initialize({
          client_id: getEnvironment().externalLogin.google.clientId,
          callback: async (response) => {
            try {
              const result = await authApi.externalSignIn({ idToken: response.credential })
              if (result?.succeeded) {
                createMarker()
                router.replace('/home')
              } else {
                setError('Google sign-in was rejected by the portal.')
              }
            } catch (e) {
              setError(errorMessage(e, 'Google sign-in failed.'))
            }
          },
        })

        window.google.accounts.id.renderButton(container.current, {
          theme: 'outline',
          size: 'large',
          width: 340,
          text: 'signin_with',
        })
      })
      .catch(() => {
        if (!cancelled) setError('Google sign-in is unavailable right now.')
      })

    return () => {
      cancelled = true
    }
  }, [router])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <div ref={container} />
      {error && <Alert type="warning">{error}</Alert>}
    </div>
  )
}
