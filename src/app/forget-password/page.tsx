'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Alert, Button, Card, Field, Input, PasswordInput } from '@/components/ui'
import { accountApi } from '@/lib/api'
import { useMutation } from '@/lib/useQuery'
import { errorMessage } from '@/lib/http'
import s from './forget.module.css'

const strongPassword = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s]).{8,}$/

/**
 * Three server round-trips: send a code to the address, verify the code, then
 * set the new password.
 *
 * The route keeps the original 'forget-password' spelling — existing emails and
 * links point at it.
 */
export default function ForgetPasswordPage() {
  const router = useRouter()
  const [step, setStep] = useState<0 | 1 | 2>(0)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)

  const sendCode = useMutation(() => accountApi.sendConfirmationCode({ email }), {
    onSuccess: () => {
      setError(null)
      setStep(1)
    },
    onError: (e) => setError(errorMessage(e, 'Could not send the verification code')),
  })

  const checkCode = useMutation(() => accountApi.checkVerificationCode({ email, code }), {
    onSuccess: () => {
      setError(null)
      setStep(2)
    },
    onError: (e) => setError(errorMessage(e, 'That code is not valid')),
  })

  const resetPass = useMutation(() => accountApi.resetPass({ email, code, password }), {
    onSuccess: () => router.replace('/login'),
    onError: (e) => setError(errorMessage(e, 'Could not reset your password')),
  })

  const passwordValid = strongPassword.test(password) && password === confirm

  return (
    <div className={s.page}>
      <Card style={{ maxWidth: 440, width: '100%' }}>
        <h2 style={{ textAlign: 'center', marginBottom: 20 }}>Reset your password</h2>

        <ol className={s.steps}>
          <li className={step === 0 ? s.active : undefined}>Email</li>
          <li className={step === 1 ? s.active : undefined}>Code</li>
          <li className={step === 2 ? s.active : undefined}>New password</li>
        </ol>

        {error && (
          <Alert type="error" style={{ marginBottom: 16 }}>
            {error}
          </Alert>
        )}

        {step === 0 && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (email) void sendCode.run(undefined as never)
            }}
          >
            <Field label="Email address">
              <Input
                type="email"
                inputSize="large"
                autoFocus
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Button type="submit" variant="primary" size="large" block loading={sendCode.pending}>
              Send code
            </Button>
          </form>
        )}

        {step === 1 && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (code) void checkCode.run(undefined as never)
            }}
          >
            <p className={s.hint}>We sent a verification code to {email}.</p>
            <Field label="Verification code">
              <Input
                inputSize="large"
                autoFocus
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </Field>
            <Button type="submit" variant="primary" size="large" block loading={checkCode.pending}>
              Verify
            </Button>
          </form>
        )}

        {step === 2 && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (passwordValid) void resetPass.run(undefined as never)
            }}
          >
            <Field
              label="New password"
              error={
                password && !strongPassword.test(password)
                  ? 'At least 8 characters, with upper and lower case, a digit and a symbol'
                  : undefined
              }
            >
              <PasswordInput
                inputSize="large"
                autoFocus
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            <Field
              label="Confirm password"
              error={confirm && confirm !== password ? 'Passwords do not match' : undefined}
            >
              <PasswordInput
                inputSize="large"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </Field>
            <Button
              type="submit"
              variant="primary"
              size="large"
              block
              disabled={!passwordValid}
              loading={resetPass.pending}
            >
              Set new password
            </Button>
          </form>
        )}

        <p className={s.foot}>
          <Link href="/login">Back to sign in</Link>
        </p>
      </Card>
    </div>
  )
}
