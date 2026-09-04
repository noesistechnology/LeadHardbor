'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Alert,
  Button,
  Card,
  CheckboxGroup,
  Field,
  Input,
  PasswordInput,
  Select,
  Textarea,
} from '@/components/ui'
import { registerApi } from '@/lib/api'
import { useMutation, useQuery } from '@/lib/useQuery'
import { errorMessage } from '@/lib/http'
import s from './register.module.css'

/** Identity's policy, as configured in Portal.Workers. */
const strongPassword = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s]).{8,}$/
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const blank = {
  firstName: '',
  lastName: '',
  email: '',
  confirmEmail: '',
  password: '',
  confirmPassword: '',
  companyName: '',
  phoneNumber: '',
  instantMessageTypeId: '' as number | '',
  instantMessageId: '',
  address: '',
  city: '',
  state: '',
  zipCode: '',
  country: '',
  mainWebsiteUrl: '',
  businessDescription: '',
}

/** Two steps, matching the publishInfo + marketingInfo components of the old app. */
export default function RegisterPage() {
  const router = useRouter()
  const [step, setStep] = useState<0 | 1>(0)
  const [form, setForm] = useState(blank)
  const [marketingMethodIds, setMarketingMethodIds] = useState<Array<string | number>>([])
  const [touched, setTouched] = useState(false)
  const [emailTaken, setEmailTaken] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const imTypes = useQuery(() => registerApi.getInstantMessageTypes(), [])
  const marketing = useQuery(() => registerApi.getMarketingMethods(), [])

  const signUp = useMutation(
    () =>
      registerApi.signUp({
        email: form.email,
        password: form.password,
        firstName: form.firstName,
        lastName: form.lastName,
        companyName: form.companyName,
        phoneNumber: form.phoneNumber,
        instantMessageTypeId: Number(form.instantMessageTypeId),
        instantMessageId: form.instantMessageId,
        address: form.address,
        zipCode: form.zipCode,
        country: form.country,
        city: form.city,
        state: form.state,
        mainWebsiteUrl: form.mainWebsiteUrl,
        marketingMethodIds: marketingMethodIds.map(Number),
        businessDescription: form.businessDescription,
        recaptcha: '',
        returnUrl: 'account',
      }),
    {
      onSuccess: () => router.replace('/login'),
      onError: (e) => setError(errorMessage(e, 'Registration failed. Please try again.')),
    },
  )

  const set =
    (key: keyof typeof blank) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }))

  const errors = {
    firstName: touched && !form.firstName ? 'Required' : undefined,
    lastName: touched && !form.lastName ? 'Required' : undefined,
    email: touched
      ? !emailPattern.test(form.email)
        ? 'Enter a valid email address'
        : emailTaken
          ? 'This email is already registered'
          : undefined
      : undefined,
    confirmEmail:
      touched && form.confirmEmail !== form.email ? 'Email addresses do not match' : undefined,
    password:
      touched && !strongPassword.test(form.password)
        ? 'At least 8 characters, with upper and lower case, a digit and a symbol'
        : undefined,
    confirmPassword:
      touched && form.confirmPassword !== form.password ? 'Passwords do not match' : undefined,
    companyName: touched && !form.companyName ? 'Required' : undefined,
    instantMessageTypeId: touched && form.instantMessageTypeId === '' ? 'Required' : undefined,
    instantMessageId: touched && !form.instantMessageId ? 'Required' : undefined,
  }

  /** The API owns the answer to "is this address free?". */
  async function checkEmail(value: string) {
    if (!value || !emailPattern.test(value)) return
    try {
      const distinct = await registerApi.emailExists(value)
      setEmailTaken(distinct === false)
    } catch {
      setEmailTaken(false)
    }
  }

  function next() {
    setTouched(true)
    const stepOneValid =
      form.firstName &&
      form.lastName &&
      emailPattern.test(form.email) &&
      !emailTaken &&
      form.confirmEmail === form.email &&
      strongPassword.test(form.password) &&
      form.confirmPassword === form.password &&
      form.companyName &&
      form.instantMessageTypeId !== '' &&
      form.instantMessageId
    if (stepOneValid) {
      setTouched(false)
      setStep(1)
    }
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    setTouched(true)
    setError(null)
    if (!form.address || !form.city || !form.mainWebsiteUrl || !marketingMethodIds.length) return
    void signUp.run(undefined as never)
  }

  return (
    <div className={s.page}>
      <Card style={{ maxWidth: 820, margin: '0 auto', width: '100%' }}>
        <div className={s.head}>
          <img src="/leadharbor-logo.svg" alt="Lead Harbor" width={84} height={84} />
          <h2>Join Lead Harbor</h2>
          <ol className={s.steps}>
            <li className={step === 0 ? s.stepActive : undefined}>1. Your details</li>
            <li className={step === 1 ? s.stepActive : undefined}>2. Marketing</li>
          </ol>
        </div>

        {error && (
          <Alert type="error" style={{ marginBottom: 20 }}>
            {error}
          </Alert>
        )}

        <form onSubmit={submit} noValidate>
          <div hidden={step !== 0}>
            <div className={s.row2}>
              <Field label="First name" error={errors.firstName}>
                <Input
                  value={form.firstName}
                  invalid={Boolean(errors.firstName)}
                  onChange={set('firstName')}
                />
              </Field>
              <Field label="Last name" error={errors.lastName}>
                <Input
                  value={form.lastName}
                  invalid={Boolean(errors.lastName)}
                  onChange={set('lastName')}
                />
              </Field>
            </div>

            <div className={s.row2}>
              <Field label="Email" error={errors.email}>
                <Input
                  type="email"
                  autoComplete="username"
                  value={form.email}
                  invalid={Boolean(errors.email)}
                  onChange={set('email')}
                  onBlur={(e) => void checkEmail(e.target.value)}
                />
              </Field>
              <Field label="Confirm email" error={errors.confirmEmail}>
                <Input
                  type="email"
                  value={form.confirmEmail}
                  invalid={Boolean(errors.confirmEmail)}
                  onChange={set('confirmEmail')}
                />
              </Field>
            </div>

            <div className={s.row2}>
              <Field label="Password" error={errors.password}>
                <PasswordInput
                  autoComplete="new-password"
                  value={form.password}
                  invalid={Boolean(errors.password)}
                  onChange={set('password')}
                />
              </Field>
              <Field label="Confirm password" error={errors.confirmPassword}>
                <PasswordInput
                  autoComplete="new-password"
                  value={form.confirmPassword}
                  invalid={Boolean(errors.confirmPassword)}
                  onChange={set('confirmPassword')}
                />
              </Field>
            </div>

            <Field label="Company" error={errors.companyName}>
              <Input
                value={form.companyName}
                invalid={Boolean(errors.companyName)}
                onChange={set('companyName')}
              />
            </Field>

            <div className={s.row2}>
              <Field label="Messenger" error={errors.instantMessageTypeId}>
                <Select
                  placeholder="Select"
                  value={form.instantMessageTypeId}
                  invalid={Boolean(errors.instantMessageTypeId)}
                  options={(imTypes.data ?? []).map((t) => ({ label: t.name, value: t.id }))}
                  onChange={set('instantMessageTypeId')}
                />
              </Field>
              <Field label="Messenger ID" error={errors.instantMessageId}>
                <Input
                  value={form.instantMessageId}
                  invalid={Boolean(errors.instantMessageId)}
                  onChange={set('instantMessageId')}
                />
              </Field>
            </div>

            <Button variant="primary" size="large" onClick={next}>
              Continue
            </Button>
          </div>

          <div hidden={step !== 1}>
            <Field label="Address" error={touched && !form.address ? 'Required' : undefined}>
              <Input value={form.address} onChange={set('address')} />
            </Field>

            <div className={s.row4}>
              <Field label="City" error={touched && !form.city ? 'Required' : undefined}>
                <Input value={form.city} onChange={set('city')} />
              </Field>
              <Field label="State">
                <Input value={form.state} onChange={set('state')} />
              </Field>
              <Field label="Zip">
                <Input value={form.zipCode} onChange={set('zipCode')} />
              </Field>
              <Field label="Country">
                <Input value={form.country} onChange={set('country')} />
              </Field>
            </div>

            <Field
              label="Main website"
              error={touched && !form.mainWebsiteUrl ? 'Required' : undefined}
            >
              <Input
                placeholder="https://"
                value={form.mainWebsiteUrl}
                onChange={set('mainWebsiteUrl')}
              />
            </Field>

            <Field
              label="Marketing methods"
              error={touched && !marketingMethodIds.length ? 'Pick at least one' : undefined}
            >
              <CheckboxGroup
                options={(marketing.data ?? []).map((m) => ({ label: m.name, value: m.id }))}
                value={marketingMethodIds}
                onChange={setMarketingMethodIds}
              />
            </Field>

            <Field label="Tell us about your business">
              <Textarea
                rows={4}
                value={form.businessDescription}
                onChange={set('businessDescription')}
              />
            </Field>

            <div className={s.actions}>
              <Button size="large" onClick={() => setStep(0)}>
                Back
              </Button>
              <Button type="submit" variant="primary" size="large" loading={signUp.pending}>
                Create account
              </Button>
            </div>
          </div>
        </form>

        <p className={s.foot}>
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
      </Card>
    </div>
  )
}
