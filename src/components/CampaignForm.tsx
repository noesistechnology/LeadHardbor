'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { PageHeader } from './AppShell'
import { Alert, Button, Card, Field, Input, Select, Skeleton } from './ui'
import { useToast } from './Toast'
import { campaignApi, offerApi } from '@/lib/api'
import type { AddCampaignRequest } from '@/lib/models'
import { useMutation, useQuery } from '@/lib/useQuery'
import { errorMessage } from '@/lib/http'
import s from './CampaignForm.module.css'

/**
 * Create and edit share this form. /campaign/new creates; /campaign/edit?id=… updates.
 * Both send the same AddCampaignRequest — the API tells them apart by verb and campId.
 */
export default function CampaignForm({ mode }: { mode: 'create' | 'edit' }) {
  const params = useSearchParams()
  const router = useRouter()
  const toast = useToast()

  const isEdit = mode === 'edit'
  const campaignId = Number(params.get('id'))
  const validId = Number.isFinite(campaignId) && campaignId > 0

  const [name, setName] = useState('')
  const [subId, setSubId] = useState('')
  const [offerId, setOfferId] = useState<number | ''>('')
  const [landingId, setLandingId] = useState<number | ''>('')
  const [channel, setChannel] = useState('')
  const [landingUrl, setLandingUrl] = useState('')
  const [postKey, setPostKey] = useState('')
  const [touched, setTouched] = useState(false)
  const [nameTaken, setNameTaken] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const offers = useQuery(() => offerApi.getOffers(), [])

  const campaign = useQuery(() => campaignApi.getById(campaignId), [campaignId], {
    enabled: isEdit && validId,
  })

  // Landings belong to an offer, so this refetches whenever the offer changes.
  const landings = useQuery(() => offerApi.getLandingsByOfferId(Number(offerId)), [offerId], {
    enabled: offerId !== '',
  })

  // Arriving from an offer card: /campaign/new?offerId=123 preselects it.
  useEffect(() => {
    if (isEdit) return
    const preset = Number(params.get('offerId'))
    if (Number.isFinite(preset) && preset > 0) setOfferId(preset)
  }, [isEdit, params])

  useEffect(() => {
    const c = campaign.data
    if (!c) return
    setName(c.name ?? '')
    setSubId(c.hitSubIdField ?? '')
    setOfferId(c.offerid)
    setLandingId(c.landingId ?? '')
    setChannel(String(c.channel ?? ''))
    setLandingUrl(c.landingUrl ?? '')
    setPostKey(c.postkey ?? '')
  }, [campaign.data])

  const save = useMutation(
    (request: AddCampaignRequest) =>
      isEdit ? campaignApi.update(request) : campaignApi.create(request),
    {
      onSuccess: (saved) => {
        toast.success(isEdit ? 'Campaign updated' : 'Campaign created')
        router.replace(`/campaign/?id=${saved?.id ?? campaignId}` as never)
      },
      onError: (e) => setError(errorMessage(e, 'Could not save this campaign')),
    }
  )

  /** Uniqueness is the API's call; skip it when editing and the name is unchanged. */
  async function checkName(value: string) {
    if (!value || value === campaign.data?.name) {
      setNameTaken(false)
      return
    }
    try {
      setNameTaken(await campaignApi.exists(value))
    } catch {
      // A failed check must not block the form; the API validates again on save.
      setNameTaken(false)
    }
  }

  const nameError = touched && !name.trim()
    ? 'Give the campaign a name'
    : nameTaken
      ? 'A campaign with this name already exists'
      : undefined
  const offerError = touched && offerId === '' ? 'Pick an offer' : undefined

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    setTouched(true)
    setError(null)
    if (!name.trim() || offerId === '' || nameTaken) return

    await save.run({
      Name: name,
      SubId: subId,
      OfferId: Number(offerId),
      Channel: channel,
      landingId: landingId === '' ? 0 : Number(landingId),
      LandingUrl: landingUrl,
      postKey,
      ...(isEdit ? { campId: campaignId } : {}),
    })
  }

  if (isEdit && !validId) {
    return <Alert type="error">This link is missing a valid campaign id.</Alert>
  }

  return (
    <>
      <nav className={s.crumbs}>
        <Link href="/campaigns">Campaigns</Link>
        <span>/</span>
        <span>{isEdit ? (campaign.data?.name ?? 'Edit') : 'New campaign'}</span>
      </nav>

      <PageHeader title={isEdit ? 'Edit campaign' : 'New campaign'} />

      {error && <Alert type="error" style={{ marginBottom: 16 }}>{error}</Alert>}

      <Card style={{ maxWidth: 760 }}>
        {isEdit && campaign.loading ? (
          <Skeleton rows={6} />
        ) : (
          <form onSubmit={onSubmit} noValidate>
            <Field label="Campaign name" error={nameError} htmlFor="name">
              <Input
                id="name"
                value={name}
                invalid={Boolean(nameError)}
                onChange={(e) => setName(e.target.value)}
                onBlur={(e) => void checkName(e.target.value)}
              />
            </Field>

            <div className={s.row}>
              <Field label="Offer" error={offerError} htmlFor="offer">
                <Select
                  id="offer"
                  placeholder="Select an offer"
                  invalid={Boolean(offerError)}
                  value={offerId}
                  options={(offers.data ?? []).map((o) => ({ label: o.name, value: o.id }))}
                  onChange={(e) => {
                    setOfferId(e.target.value === '' ? '' : Number(e.target.value))
                    // The previous landing belonged to the previous offer.
                    setLandingId('')
                  }}
                />
              </Field>

              <Field label="Landing" htmlFor="landing">
                <Select
                  id="landing"
                  placeholder={offerId === '' ? 'Choose an offer first' : 'Select a landing'}
                  disabled={offerId === ''}
                  value={landingId}
                  options={(landings.data ?? []).map((l) => ({ label: l.name, value: l.id }))}
                  onChange={(e) => setLandingId(e.target.value === '' ? '' : Number(e.target.value))}
                />
              </Field>
            </div>

            <div className={s.row}>
              <Field label="Channel" htmlFor="channel">
                <Input id="channel" placeholder="e.g. email" value={channel} onChange={(e) => setChannel(e.target.value)} />
              </Field>

              <Field
                label="Sub id field"
                hint="Query-string parameter carrying your own tracking id"
                htmlFor="subid"
              >
                <Input id="subid" value={subId} onChange={(e) => setSubId(e.target.value)} />
              </Field>
            </div>

            <Field label="Landing URL" htmlFor="landingUrl">
              <Input
                id="landingUrl"
                placeholder="https://"
                value={landingUrl}
                onChange={(e) => setLandingUrl(e.target.value)}
              />
            </Field>

            <div className={s.actions}>
              <Button type="submit" variant="primary" loading={save.pending}>
                {isEdit ? 'Save changes' : 'Create campaign'}
              </Button>
              <Link href={isEdit ? { pathname: '/campaign', query: { id: campaignId } } : { pathname: '/campaigns' }}>
                <Button>Cancel</Button>
              </Link>
            </div>
          </form>
        )}
      </Card>
    </>
  )
}
