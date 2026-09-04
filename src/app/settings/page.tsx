'use client'

import { useEffect, useState } from 'react'
import AppShell, { PageHeader } from '@/components/AppShell'
import PaymentSettings from '@/components/PaymentSettings'
import { Button, Card, Field, Input, PasswordInput, Skeleton, Tabs } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { accountApi } from '@/lib/api'
import { useMutation, useQuery } from '@/lib/useQuery'
import { errorMessage } from '@/lib/http'
import s from './settings.module.css'

type TabKey = 'account' | 'payment'

/** Identity's policy, as configured in Portal.Workers. */
const strongPassword = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s]).{8,}$/

export default function SettingsPage() {
  const [tab, setTab] = useState<TabKey>('account')

  return (
    <AppShell>
      <PageHeader title="Settings" />

      <Tabs
        value={tab}
        onChange={setTab}
        options={[
          { label: 'Account', value: 'account' },
          { label: 'Payment', value: 'payment' },
        ]}
      />

      {tab === 'account' ? (
        <div className={s.grid}>
          <ProfileCard />
          <PasswordCard />
        </div>
      ) : (
        <PaymentSettings />
      )}
    </AppShell>
  )
}

function ProfileCard() {
  const toast = useToast()
  const publisher = useQuery(() => accountApi.getPublisher(), [])

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    phoneNumber: '',
    zipCode: '',
    country: '',
    city: '',
    state: '',
    email: '',
    company: '',
  })

  // The read model and the update command disagree on casing (`firstname` vs
  // `FirstName`), so the two are mapped field by field rather than spread.
  useEffect(() => {
    const p = publisher.data
    if (!p) return
    setForm({
      firstName: p.firstname ?? '',
      lastName: p.lastname ?? '',
      phoneNumber: p.phone ?? '',
      zipCode: p.zipcode ?? '',
      country: p.country ?? '',
      city: p.city ?? '',
      state: p.state ?? '',
      email: p.email ?? '',
      company: p.company ?? '',
    })
  }, [publisher.data])

  const save = useMutation(
    () =>
      // Only the seven fields UpdateSetting accepts are sent.
      accountApi.updateSetting({
        firstName: form.firstName,
        lastName: form.lastName,
        phoneNumber: form.phoneNumber,
        zipCode: form.zipCode,
        country: form.country,
        city: form.city,
        state: form.state,
      }),
    {
      onSuccess: () => {
        toast.success('Settings saved')
        publisher.refresh()
      },
      onError: (e) => toast.error(errorMessage(e, 'Could not save your settings')),
    },
  )

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  return (
    <Card title="Profile">
      {publisher.loading ? (
        <Skeleton rows={6} />
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void save.run(undefined as never)
          }}
        >
          <div className={s.row}>
            <Field label="First name">
              <Input value={form.firstName} onChange={set('firstName')} />
            </Field>
            <Field label="Last name">
              <Input value={form.lastName} onChange={set('lastName')} />
            </Field>
          </div>

          {/* Both are read-only server-side; the copy says who to ask instead of
              naming the endpoint that refuses them. */}
          <Field label="Email" hint="Contact your affiliate manager to change your sign-in address">
            <Input value={form.email} disabled />
          </Field>

          <div className={s.row}>
            <Field label="Company" hint="Contact your affiliate manager to update this">
              <Input value={form.company} disabled />
            </Field>
            <Field label="Phone">
              <Input value={form.phoneNumber} onChange={set('phoneNumber')} />
            </Field>
          </div>

          <div className={s.quad}>
            <Field label="City">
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

          <Button type="submit" variant="primary" loading={save.pending}>
            Save changes
          </Button>
        </form>
      )}
    </Card>
  )
}

function PasswordCard() {
  const toast = useToast()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [touched, setTouched] = useState(false)

  const save = useMutation(() => accountApi.resetPassword({ currentPassword, newPassword }), {
    onSuccess: () => {
      toast.success('Password updated')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setTouched(false)
    },
    onError: (e) => toast.error(errorMessage(e, 'Could not update your password')),
  })

  const currentError = touched && !currentPassword ? 'Enter your current password' : undefined
  const newError =
    touched && !strongPassword.test(newPassword)
      ? 'At least 8 characters, with upper and lower case, a digit and a symbol'
      : undefined
  const confirmError =
    touched && confirmPassword !== newPassword ? 'Passwords do not match' : undefined

  return (
    <Card title="Password">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          setTouched(true)
          if (
            !currentPassword ||
            !strongPassword.test(newPassword) ||
            confirmPassword !== newPassword
          )
            return
          void save.run(undefined as never)
        }}
        noValidate
      >
        <Field label="Current password" error={currentError}>
          <PasswordInput
            autoComplete="current-password"
            invalid={Boolean(currentError)}
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
        </Field>

        <Field label="New password" error={newError}>
          <PasswordInput
            autoComplete="new-password"
            invalid={Boolean(newError)}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </Field>

        <Field label="Confirm new password" error={confirmError}>
          <PasswordInput
            autoComplete="new-password"
            invalid={Boolean(confirmError)}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </Field>

        <Button type="submit" variant="primary" loading={save.pending}>
          Update password
        </Button>
      </form>
    </Card>
  )
}
