'use client'

import { Suspense, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import AppShell, { PageHeader } from '@/components/AppShell'
import PostbackEditor from '@/components/PostbackEditor'
import Table from '@/components/Table'
import type { Column } from '@/components/Table'
import { Alert, Button, Card, Segmented, Skeleton, Spinner, Stat } from '@/components/ui'
import { campaignApi } from '@/lib/api'
import type { DailyReport } from '@/lib/models'
import { useQuery } from '@/lib/useQuery'
import { dateRange, formatDate, money, number, toDate } from '@/lib/format'
import s from './campaign.module.css'

type RangeKey = 'week' | 'month' | 'quarter'

const ranges: Array<{ label: string; value: RangeKey; days: number }> = [
  { label: 'This Week', value: 'week', days: 7 },
  { label: 'This Month', value: 'month', days: 30 },
  { label: 'Last 90 Days', value: 'quarter', days: 90 },
]

/**
 * The id travels as a query parameter rather than a path segment: the app is a
 * static export, and a dynamic /campaign/[id] route would need every id known at
 * build time.
 */
export default function CampaignPage() {
  return (
    <AppShell>
      <Suspense fallback={<Spinner />}>
        <CampaignDetails />
      </Suspense>
    </AppShell>
  )
}

function CampaignDetails() {
  const params = useSearchParams()
  const campaignId = Number(params.get('id'))
  const [range, setRange] = useState<RangeKey>('week')
  const days = ranges.find((r) => r.value === range)!.days

  const valid = Number.isFinite(campaignId) && campaignId > 0

  const campaign = useQuery(() => campaignApi.getById(campaignId), [campaignId], { enabled: valid })

  const stats = useQuery(
    () => {
      const { from, to } = dateRange(days)
      return campaignApi.getStatistics(campaignId, from, to)
    },
    [campaignId, days],
    { enabled: valid }
  )

  const reports = stats.data?.dailyReports ?? []

  const totals = useMemo(
    () =>
      reports.reduce(
        (acc, r) => ({
          earnings: acc.earnings + r.hitEarnings + r.leadEarnings,
          visitors: acc.visitors + r.hits,
          leads: acc.leads + r.leads,
          sold: acc.sold + r.leadsSold,
        }),
        { earnings: 0, visitors: 0, leads: 0, sold: 0 }
      ),
    [reports]
  )

  if (!valid) {
    return <Alert type="error">This link is missing a valid campaign id.</Alert>
  }

  const columns: Array<Column<DailyReport>> = [
    {
      key: 'date',
      title: 'Date',
      sortValue: (r) => toDate(r.date)?.getTime() ?? 0,
      render: (r) => formatDate(r.date),
    },
    { key: 'hits', title: 'Visitors', align: 'right', sortValue: (r) => r.hits, render: (r) => number(r.hits) },
    { key: 'leads', title: 'Leads', align: 'right', sortValue: (r) => r.leads, render: (r) => number(r.leads) },
    { key: 'leadsSold', title: 'Sold', align: 'right', sortValue: (r) => r.leadsSold, render: (r) => number(r.leadsSold) },
    {
      key: 'earnings',
      title: 'Earnings',
      align: 'right',
      sortValue: (r) => r.hitEarnings + r.leadEarnings,
      render: (r) => money(r.hitEarnings + r.leadEarnings),
    },
  ]

  return (
    <>
      <nav className={s.crumbs}>
        <Link href="/campaigns">Campaigns</Link>
        <span>/</span>
        <span>{campaign.data?.name ?? '…'}</span>
      </nav>

      <PageHeader
        title={campaign.loading ? 'Loading…' : (campaign.data?.name ?? `Campaign ${campaignId}`)}
        actions={
          <div className={s.actions}>
            <Segmented
              value={range}
              onChange={setRange}
              options={ranges.map((r) => ({ label: r.label, value: r.value }))}
            />
            <Link href={{ pathname: '/campaign/edit', query: { id: campaignId } }}>
              <Button>Edit</Button>
            </Link>
          </div>
        }
      />

      <div className={s.split}>
        <Card>
          {stats.loading ? (
            <Skeleton rows={2} />
          ) : (
            <div className={s.stats}>
              <Stat label="Visitors" value={number(totals.visitors)} />
              <Stat label="Leads" value={number(totals.leads)} />
              <Stat label="Sold" value={number(totals.sold)} />
              <Stat label="Earnings" value={money(totals.earnings)} />
            </div>
          )}
        </Card>

        <Card title="Details">
          {campaign.loading ? (
            <Skeleton rows={3} />
          ) : campaign.error ? (
            <Alert type="error">Could not load this campaign.</Alert>
          ) : (
            <dl className={s.details}>
              <dt>Post key</dt>
              <dd>{campaign.data?.postkey || '—'}</dd>
              <dt>Landing</dt>
              <dd>{campaign.data?.landingUrl || '—'}</dd>
              <dt>Sub id field</dt>
              <dd>{campaign.data?.hitSubIdField || '—'}</dd>
            </dl>
          )}
        </Card>
      </div>

      <Card title="Daily report" flush style={{ marginTop: 16 }}>
        <Table
          columns={columns}
          rows={reports}
          rowKey={(r, i) => `${r.date}-${r.campId}-${i}`}
          loading={stats.loading}
          empty="No activity in this period"
          pageSize={10}
          defaultSort={{ key: 'date', direction: 'desc' }}
        />
      </Card>

      <div style={{ marginTop: 16 }}>
        <PostbackEditor campaignId={campaignId} />
      </div>
    </>
  )
}
