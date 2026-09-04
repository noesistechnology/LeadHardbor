'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import AppShell, { PageHeader } from '@/components/AppShell'
import Table from '@/components/Table'
import type { Column } from '@/components/Table'
import { Alert, Button, Card, Empty, Input, Skeleton, Tag } from '@/components/ui'
import { campaignApi, offerApi } from '@/lib/api'
import type { CampaignListItem, Landing, Offer } from '@/lib/models'
import { useQuery } from '@/lib/useQuery'
import s from './campaigns.module.css'

/**
 * Two jobs on one screen: the landing pages a campaign can be started from, and
 * the campaigns already running. They stay as two clearly separated blocks.
 */
export default function CampaignsPage() {
  const [search, setSearch] = useState('')

  // The catalogue is landing pages: every LP runs the same loan funnel on its
  // own domain, so each offer is flattened into one card per landing.
  const landingPages = useQuery(async () => {
    const offerList = await offerApi.getOffers()
    const perOffer = await Promise.all(
      offerList.map(async (offer) =>
        (await offerApi.getLandingsByOfferId(offer.id)).map((landing) => ({ offer, landing })),
      ),
    )
    return perOffer.flat()
  }, [])
  const campaigns = useQuery(() => campaignApi.getAll(), [])

  const visibleLandings = useMemo(() => {
    const list = landingPages.data ?? []
    const term = search.trim().toLowerCase()
    if (!term) return list
    return list.filter(
      ({ offer, landing }) =>
        landing.name?.toLowerCase().includes(term) ||
        offer.name?.toLowerCase().includes(term) ||
        offer.description?.toLowerCase().includes(term),
    )
  }, [landingPages.data, search])

  const columns: Array<Column<CampaignListItem>> = [
    {
      key: 'name',
      title: 'Campaign',
      sortValue: (row) => row.name ?? '',
      render: (row) => (
        <Link href={{ pathname: '/campaign', query: { id: row.id } }}>{row.name}</Link>
      ),
    },
    {
      key: 'landing',
      title: 'Landing page',
      width: 180,
      sortValue: (row) => hostOf(row.landingUrl),
      render: (row) => hostOf(row.landingUrl) || '—',
    },
    {
      key: 'channel',
      title: 'Channel',
      width: 120,
      sortValue: (row) => String(row.channel ?? ''),
      render: (row) => (row.channel ? capitalise(String(row.channel)) : '—'),
    },
    {
      key: 'postkey',
      title: 'Post key',
      render: (row) => <code className={s.code}>{row.postkey || '—'}</code>,
    },
  ]

  return (
    <AppShell>
      <PageHeader
        title="Campaigns"
        actions={
          // Secondary on purpose: the landing-page cards below are the primary
          // way in, and a page should have one loud button, not four.
          <Link href="/campaign/new">
            <Button>New campaign</Button>
          </Link>
        }
      />

      <Card title="Your campaigns" flush style={{ marginBottom: 24 }}>
        {campaigns.error ? (
          <div style={{ padding: 20 }}>
            <Alert type="error">Could not load your campaigns.</Alert>
          </div>
        ) : (
          <Table
            columns={columns}
            // 2 is the active status; paused/retired campaigns stay reachable
            // through their direct links but are not listed here.
            rows={campaigns.data?.filter((c) => c.statusid === 2)}
            rowKey={(row) => String(row.id)}
            loading={campaigns.loading}
            empty="No active campaigns yet — pick a landing page below to create one"
            pageSize={10}
          />
        )}
      </Card>

      <Card
        title="Available landing pages"
        extra={
          <Input
            placeholder="Search landing pages"
            style={{ width: 240 }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        }
      >
        {landingPages.loading ? (
          <Skeleton rows={6} />
        ) : landingPages.error ? (
          <Alert type="error">Could not load landing pages.</Alert>
        ) : !visibleLandings.length ? (
          <Empty>No landing pages match your search</Empty>
        ) : (
          <div className={s.offers}>
            {visibleLandings.map(({ offer, landing }) => (
              <LandingCard key={landing.id} offer={offer} landing={landing} />
            ))}
          </div>
        )}
      </Card>
    </AppShell>
  )
}

/** "https://eazycash.online/" → "eazycash.online" */
function hostOf(url: string | null | undefined): string {
  if (!url) return ''
  try {
    return new URL(url).hostname
  } catch {
    return url
  }
}

function capitalise(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

function LandingCard({ offer, landing }: { offer: Offer; landing: Landing }) {
  // payShareShow is a fraction on the wire; the old UI rendered it as a percentage.
  const payout = `${((offer.payShareShow ?? 0) * 100).toFixed(0)}%`

  return (
    <article className={s.offer}>
      <header>
        <strong>{landing.name}</strong>
        {landing.url && (
          <a href={landing.url} target="_blank" rel="noreferrer" className={s.preview}>
            Preview ↗
          </a>
        )}
      </header>
      {/* One meta line instead of the offer's paragraph repeated on every card. */}
      <p>
        {offer.name} · <Tag tone="green">{payout} share</Tag>
      </p>
      <Link
        href={{
          pathname: '/campaign/new',
          query: { offerId: offer.id, landingId: landing.id },
        }}
      >
        <Button variant="primary" size="small">
          Create campaign
        </Button>
      </Link>
    </article>
  )
}
