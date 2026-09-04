'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/AuthProvider'
import { Alert, Button, Checkbox, Field, Input, PasswordInput } from '@/components/ui'
import { errorCode } from '@/lib/http'
import { DEMO_CREDENTIALS, MOCK_ENABLED } from '@/lib/mock'
import s from './login.module.css'

// The API distinguishes these three cases; each needs its own wording, the same
// way login.component.ts branched on them.
const messages: Record<string, string> = {
  InvalidLogin: 'Incorrect email or password.',
  EmailNotConfirmed: 'Please confirm your email address before signing in.',
  AccountNotActive: 'Your account is not active yet. Our team will be in touch.',
}

export default function LoginPage() {
  const router = useRouter()
  const { signIn } = useAuth()

  // In demo mode the only working credentials are pre-filled; a real back-end
  // (NEXT_PUBLIC_MOCK_API=0) always starts with an empty form.
  const [email, setEmail] = useState(MOCK_ENABLED ? DEMO_CREDENTIALS.email : '')
  const [password, setPassword] = useState(MOCK_ENABLED ? DEMO_CREDENTIALS.password : '')
  const [remember, setRemember] = useState(true)
  const [touched, setTouched] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const emailError =
    touched && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'Enter a valid email address' : undefined
  const passwordError = touched && !password ? 'Password is required' : undefined

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    setTouched(true)
    if (!email || !password || emailError) return

    setSubmitting(true)
    setError(null)
    try {
      await signIn(email, password)
      router.replace('/home')
    } catch (e) {
      setError(messages[errorCode(e) ?? ''] ?? 'Sign in failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className={s.page}>
      <div className={s.card}>
        <div className={s.head}>
          <img src="/leadharbor-logo.svg" alt="Lead Harbor" width={92} height={92} />
          <h2>Welcome back</h2>
          <p>Sign in to your Lead Harbor account</p>
        </div>

        {error && (
          <Alert type="error" style={{ marginBottom: 20 }}>
            {error}
          </Alert>
        )}

        <form onSubmit={onSubmit} noValidate>
          <Field error={emailError} htmlFor="email">
            <Input
              id="email"
              type="email"
              inputSize="large"
              placeholder="Email address"
              autoComplete="username"
              autoFocus
              invalid={Boolean(emailError)}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              icon={<MailIcon />}
            />
          </Field>

          <Field error={passwordError} htmlFor="password">
            <PasswordInput
              id="password"
              inputSize="large"
              placeholder="Password"
              autoComplete="current-password"
              invalid={Boolean(passwordError)}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              icon={<LockIcon />}
            />
          </Field>

          <div className={s.row}>
            <Checkbox label="Keep me signed in" checked={remember} onChange={setRemember} />
            <Link href="/forget-password">Forgot password?</Link>
          </div>

          <Button type="submit" variant="primary" size="large" block loading={submitting}>
            Sign in
          </Button>
        </form>

        <p className={s.foot}>
          Not a member?{' '}
          <Link href="/register">
            <strong>Sign up now</strong>
          </Link>
        </p>
      </div>

      <div className={s.links}>
        <Link href="/terms">Terms of Use</Link>
        <span>·</span>
        <Link href="/privacy">Privacy Policy</Link>
        <span>·</span>
        <Link href="/contacts">Contact us</Link>
      </div>
    </div>
  )
}

/* Inline SVGs instead of an icon package. */

function MailIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <rect x="1.5" y="3" width="13" height="10" rx="2" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="m2.5 4.5 5.5 4 5.5-4"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <rect x="3" y="7" width="10" height="7" rx="2" stroke="currentColor" strokeWidth="1.4" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}
