'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import AppShell, { PageHeader } from '@/components/AppShell'
import Table from '@/components/Table'
import type { Column } from '@/components/Table'
import { Alert, Button, Card, Empty, Input, Skeleton, Tag } from '@/components/ui'
import { campaignApi, offerApi } from '@/lib/api'
import type { CampaignListItem, Offer } from '@/lib/models'
import { useQuery } from '@/lib/useQuery'
import s from './campaigns.module.css'

/**
 * The Angular screen mixed two things: the offer catalogue you start a campaign
 * from, and the campaigns you already run. Both are here, as two clear blocks.
 */
export default function CampaignsPage() {
  const [search, setSearch] = useState('')

  const offers = useQuery(() => offerApi.getOffers(), [])
  const campaigns = useQuery(() => campaignApi.getAll(), [])

  const visibleOffers = useMemo(() => {
    const list = offers.data ?? []
    const term = search.trim().toLowerCase()
    if (!term) return list
    return list.filter(
      (o) => o.name?.toLowerCase().includes(term) || o.description?.toLowerCase().includes(term)
    )
  }, [offers.data, search])

  const columns: Array<Column<CampaignListItem>> = [
    {
      key: 'name',
      title: 'Campaign',
      sortValue: (row) => row.name ?? '',
      render: (row) => <Link href={{ pathname: '/campaign', query: { id: row.id } }}>{row.name}</Link>,
    },
    { key: 'channel', title: 'Channel', width: 120, render: (row) => row.channel ?? '—' },
    {
      key: 'statusid',
      title: 'Status',
      width: 120,
      // 2 is the active status the API uses for a live source/campaign.
      render: (row) =>
        row.statusid === 2 ? <Tag tone="green">Active</Tag> : <Tag>Inactive</Tag>,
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
          <Link href="/campaign/new">
            <Button variant="primary">New campaign</Button>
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
            rows={campaigns.data}
            rowKey={(row) => String(row.id)}
            loading={campaigns.loading}
            empty="You have no campaigns yet"
            pageSize={10}
          />
        )}
      </Card>

      <Card
        title="Available offers"
        extra={
          <Input
            placeholder="Search offers"
            style={{ width: 240 }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        }
      >
        {offers.loading ? (
          <Skeleton rows={6} />
        ) : offers.error ? (
          <Alert type="error">Could not load offers.</Alert>
        ) : !visibleOffers.length ? (
          <Empty>No offers match your search</Empty>
        ) : (
          <div className={s.offers}>
            {visibleOffers.map((offer) => (
              <OfferCard key={offer.id} offer={offer} />
            ))}
          </div>
        )}
      </Card>
    </AppShell>
  )
}

function OfferCard({ offer }: { offer: Offer }) {
  // payShareShow is a fraction on the wire; the old UI rendered it as a percentage.
  const payout = `${((offer.payShareShow ?? 0) * 100).toFixed(0)}%`

  return (
    <article className={s.offer}>
      <header>
        <strong>{offer.name}</strong>
        <Tag tone="green">{payout}</Tag>
      </header>
      <p>{offer.description}</p>
      <Link href={{ pathname: '/campaign/new', query: { offerId: offer.id } }}>
        <Button variant="primary" size="small">
          Create campaign
        </Button>
      </Link>
    </article>
  )
}
