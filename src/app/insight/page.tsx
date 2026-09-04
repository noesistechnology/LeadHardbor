'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Alert, Card, Spinner } from '@/components/ui'
import { createMarker, useAuth } from '@/components/AuthProvider'
import { authApi } from '@/lib/api'
import { errorMessage } from '@/lib/http'

export default function InsightPage() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        background: 'var(--canvas)',
      }}
    >
      <Suspense fallback={<Spinner />}>
        <InsightExchange />
      </Suspense>
    </div>
  )
}

/**
 * Support entry point: staff open /insight?session-id=… to act as a publisher.
 * The session id is exchanged for a normal auth cookie via /user/account/insight.
 */
function InsightExchange() {
  const params = useSearchParams()
  const { forgetSession } = useAuth()
  const [error, setError] = useState<string | null>(null)

  const sessionId = params.get('session-id') ?? ''
  const message = params.get('message') ?? ''

  // React runs effects twice in development; the exchange must happen once.
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true

    if (!sessionId) {
      setError('This link is missing its session id.')
      return
    }

    authApi
      .signInAsUser({ sessionId })
      .then((result) => {
        if (result?.succeeded) {
          createMarker()
          // A full navigation, so every provider re-reads the fresh cookie.
          window.location.replace('/home/')
        } else {
          forgetSession()
          setError('That session is no longer valid.')
        }
      })
      .catch((e) => {
        forgetSession()
        setError(errorMessage(e, 'Could not open this session.'))
      })
  }, [sessionId, forgetSession])

  return (
    <Card style={{ maxWidth: 460, width: '100%' }}>
      <div style={{ textAlign: 'center' }}>
        {error ? (
          <Alert type="error">{error}</Alert>
        ) : (
          <>
            <Spinner />
            <p style={{ marginTop: 20 }}>{message || 'Opening session…'}</p>
          </>
        )}
      </div>
    </Card>
  )
}
