'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button, Card, Field, Input, Textarea } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { accountApi } from '@/lib/api'
import { useMutation } from '@/lib/useQuery'
import { errorMessage } from '@/lib/http'
import s from './contacts.module.css'

export default function ContactsPage() {
  const toast = useToast()
  const router = useRouter()
  const [firstname, setFirstname] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')

  const send = useMutation(
    // PascalCase keys are what the API binds to — do not "tidy" these.
    () => accountApi.contactUs({ FirstName: firstname, Email: email, Message: message }),
    {
      onSuccess: () => {
        toast.success('Help is on the way.')
        router.replace('/login')
      },
      onError: (e) => toast.error(errorMessage(e, 'Could not send your message')),
    },
  )

  return (
    <div className={s.page}>
      <Card style={{ maxWidth: 520, width: '100%' }}>
        <h2>Contact us</h2>
        <p style={{ color: 'var(--ink-400)', marginTop: 4 }}>
          Tell us what you need and we will get back to you by email.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (firstname && email && message) void send.run(undefined as never)
          }}
          style={{ marginTop: 20 }}
        >
          <Field label="Your name">
            <Input
              inputSize="large"
              value={firstname}
              onChange={(e) => setFirstname(e.target.value)}
              required
            />
          </Field>
          <Field label="Email">
            <Input
              type="email"
              inputSize="large"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </Field>
          <Field label="Message">
            <Textarea
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
            />
          </Field>
          <Button type="submit" variant="primary" size="large" block loading={send.pending}>
            Send
          </Button>
        </form>

        <p className={s.foot}>
          <Link href="/login">Back to sign in</Link>
        </p>
      </Card>
    </div>
  )
}
