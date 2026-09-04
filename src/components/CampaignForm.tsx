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
import { buildTrackingLink } from '@/lib/tracking'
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
  const [subId2, setSubId2] = useState('')
  const [subId3, setSubId3] = useState('')
  const [subId4, setSubId4] = useState('')
  const [integrationType, setIntegrationType] = useState('Link')
  const [postbackUrl, setPostbackUrl] = useState('')
  const [offerId, setOfferId] = useState<number | ''>('')
  const [landingId, setLandingId] = useState<number | ''>('')
  const [channel, setChannel] = useState('')
  const [landingUrl, setLandingUrl] = useState('')
  const [postKey, setPostKey] = useState('')
  const [touched, setTouched] = useState(false)
  const [nameTaken, setNameTaken] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [trackingLink, setTrackingLink] = useState<string | null>(null)

  const offers = useQuery(() => offerApi.getOffers(), [])

  const campaign = useQuery(() => campaignApi.getById(campaignId), [campaignId], {
    enabled: isEdit && validId,
  })

  // Landings belong to an offer, so this refetches whenever the offer changes.
  const landings = useQuery(() => offerApi.getLandingsByOfferId(Number(offerId)), [offerId], {
    enabled: offerId !== '',
  })

  // Arriving from a landing-page card: /campaign/new?offerId=123&landingId=456
  // preselects both the offer and the landing.
  useEffect(() => {
    if (isEdit) return
    const preset = Number(params.get('offerId'))
    if (Number.isFinite(preset) && preset > 0) setOfferId(preset)
    const presetLanding = Number(params.get('landingId'))
    if (Number.isFinite(presetLanding) && presetLanding > 0) setLandingId(presetLanding)
  }, [isEdit, params])

  // Single-offer network: there is no offer picker. When nothing chose the
  // offer (no query preset, not editing), default to the catalogue's first.
  useEffect(() => {
    if (offerId === '' && offers.data?.length) setOfferId(offers.data[0].id)
  }, [offerId, offers.data])

  // The landing page is picked on the Campaigns screen (the Create campaign
  // button sits under a landing's name), so here it's resolved, not chosen.
  // Bare /campaign/new falls back to the offer's first landing.
  useEffect(() => {
    if (landingId === '' && landings.data?.length) setLandingId(landings.data[0].id)
  }, [landingId, landings.data])

  const selectedLanding = (landings.data ?? []).find((l) => l.id === landingId)

  // --- tracking-link constructor -------------------------------------------
  // The affiliate token is generated when the campaign is created ('test' until
  // Portal.Api issues real ones); each filled subID becomes vN={publisher param}.
  const linkBase = landingUrl.trim() || selectedLanding?.url || ''
  const affiliateToken = campaign.data?.affiliateToken ?? 'test'

  function updateTrackingLink() {
    setTrackingLink(
      buildTrackingLink({
        baseUrl: linkBase,
        affiliateToken,
        subIds: [subId, subId2, subId3, subId4],
      }),
    )
  }

  // Before the first "Update tracking link" click, show base + token only.
  const displayLink =
    trackingLink ?? buildTrackingLink({ baseUrl: linkBase, affiliateToken, subIds: [] })

  async function copyTrackingLink() {
    if (!displayLink) return
    await navigator.clipboard.writeText(displayLink)
    toast.success('Tracking link copied')
  }

  useEffect(() => {
    const c = campaign.data
    if (!c) return
    setName(c.name ?? '')
    setSubId(c.hitSubIdField ?? '')
    setSubId2(c.hitSubId2Field ?? '')
    setSubId3(c.hitSubId3Field ?? '')
    setSubId4(c.hitSubId4Field ?? '')
    setIntegrationType(c.integrationType || 'Link')
    setPostbackUrl(c.postbackUrl ?? '')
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
    },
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

  const nameError =
    touched && !name.trim()
      ? 'Give the campaign a name'
      : nameTaken
        ? 'A campaign with this name already exists'
        : undefined

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    setTouched(true)
    setError(null)
    if (!name.trim() || offerId === '' || nameTaken) return

    await save.run({
      Name: name,
      SubId: subId,
      SubId2: subId2,
      SubId3: subId3,
      SubId4: subId4,
      IntegrationType: integrationType,
      PostbackUrl: postbackUrl,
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

      {error && (
        <Alert type="error" style={{ marginBottom: 16 }}>
          {error}
        </Alert>
      )}

      <Card style={{ maxWidth: 760 }}>
        {isEdit && campaign.loading ? (
          <Skeleton rows={6} />
        ) : (
          <form onSubmit={onSubmit} noValidate>
            <section className={s.section}>
              <h2 className={s.sectionTitle}>Campaign</h2>

              <Field
                label="Campaign name"
                hint="Only you see this — name it after the traffic you'll send"
                error={nameError}
                htmlFor="name"
              >
                <Input
                  id="name"
                  placeholder="e.g. Newsletter — eazycash"
                  value={name}
                  invalid={Boolean(nameError)}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={(e) => void checkName(e.target.value)}
                />
              </Field>

              <div className={s.row}>
                <Field
                  label="Landing page"
                  hint="Set from the landing page you picked"
                  htmlFor="landing"
                >
                  <Input id="landing" value={selectedLanding?.name ?? ''} readOnly />
                </Field>

                <Field label="Channel" htmlFor="channel">
                  <Input
                    id="channel"
                    placeholder="e.g. email"
                    value={channel}
                    onChange={(e) => setChannel(e.target.value)}
                  />
                </Field>
              </div>

              <div className={s.row}>
                <Field
                  label="Integration type"
                  hint="How your traffic reaches the offer"
                  htmlFor="integration"
                >
                  <Select
                    id="integration"
                    value={integrationType}
                    options={[
                      { label: 'Link', value: 'Link' },
                      { label: 'JS form', value: 'JS form' },
                      { label: 'API', value: 'API' },
                    ]}
                    onChange={(e) => setIntegrationType(e.target.value)}
                  />
                </Field>

                <Field
                  label="Landing URL override"
                  hint="Leave empty to use the landing page above"
                  htmlFor="landingUrl"
                >
                  <Input
                    id="landingUrl"
                    placeholder="https://"
                    value={landingUrl}
                    onChange={(e) => setLandingUrl(e.target.value)}
                  />
                </Field>
              </div>
            </section>

            <section className={s.section}>
              <h2 className={s.sectionTitle}>Tracking</h2>

              <div className={s.row4}>
                <Field label="subID 1" htmlFor="subid1">
                  <Input
                    id="subid1"
                    placeholder="e.g. clickid"
                    value={subId}
                    onChange={(e) => setSubId(e.target.value)}
                  />
                </Field>

                <Field label="subID 2" htmlFor="subid2">
                  <Input
                    id="subid2"
                    placeholder="e.g. source"
                    value={subId2}
                    onChange={(e) => setSubId2(e.target.value)}
                  />
                </Field>

                <Field label="subID 3" htmlFor="subid3">
                  <Input
                    id="subid3"
                    placeholder="e.g. creative"
                    value={subId3}
                    onChange={(e) => setSubId3(e.target.value)}
                  />
                </Field>

                <Field label="subID 4" htmlFor="subid4">
                  <Input
                    id="subid4"
                    placeholder="optional"
                    value={subId4}
                    onChange={(e) => setSubId4(e.target.value)}
                  />
                </Field>
              </div>
              <p className={s.note}>
                Name the query-string parameters your tracker uses. They ride along on every click
                and come back on every postback.
              </p>

              <div className={s.linkPanel}>
                <div className={s.linkPanelHead}>
                  <span className={s.linkPanelTitle}>Tracking link</span>
                  <Button
                    type="button"
                    size="small"
                    onClick={updateTrackingLink}
                    disabled={!linkBase}
                  >
                    Update tracking link
                  </Button>
                </div>

                <div className={s.linkRow}>
                  <Input
                    id="trackingLink"
                    aria-label="Tracking link"
                    className={s.mono}
                    value={displayLink}
                    readOnly
                  />
                  <Button
                    type="button"
                    onClick={() => void copyTrackingLink()}
                    disabled={!displayLink}
                  >
                    Copy
                  </Button>
                </div>

                <p className={s.linkHint}>
                  Send your traffic here. Your subIDs map to our v1–v4 parameters; your tracker
                  fills the {'{…}'} tokens.
                </p>
              </div>
            </section>

            <section className={s.section}>
              <h2 className={s.sectionTitle}>Postback</h2>

              <Field
                label="Postback URL"
                hint="We call this server-to-server on every conversion. Leave empty to skip."
                htmlFor="postbackUrl"
              >
                <Input
                  id="postbackUrl"
                  className={s.mono}
                  placeholder="https://your-tracker.com/pb?cid={subid1}&payout={payout}"
                  value={postbackUrl}
                  onChange={(e) => setPostbackUrl(e.target.value)}
                />
              </Field>
            </section>

            <div className={s.actions}>
              <Button type="submit" variant="primary" loading={save.pending}>
                {isEdit ? 'Save changes' : 'Create campaign'}
              </Button>
              <Link
                href={
                  isEdit
                    ? { pathname: '/campaign', query: { id: campaignId } }
                    : { pathname: '/campaigns' }
                }
              >
                <Button>Cancel</Button>
              </Link>
            </div>
          </form>
        )}
      </Card>
    </>
  )
}
