'use client'

import { Suspense, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import AppShell, { PageHeader } from '@/components/AppShell'
import PostbackEditor from '@/components/PostbackEditor'
import Table from '@/components/Table'
import type { Column } from '@/components/Table'
import { Alert, Button, Card, Input, Segmented, Skeleton, Spinner, Stat } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { campaignApi } from '@/lib/api'
import type { DailyReport } from '@/lib/models'
import { useQuery } from '@/lib/useQuery'
import { buildTrackingLink } from '@/lib/tracking'
import { dateRange, formatDate, money, number, toDate } from '@/lib/format'
import s from './campaign.module.css'

type RangeKey = 'week' | 'month' | 'quarter'

// A stable identity for "no reports yet". Writing `?? []` inline would hand every
// render a brand-new array, and the useMemo below would then recompute each time.
const NO_REPORTS: DailyReport[] = []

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
  const toast = useToast()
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
    { enabled: valid },
  )

  const reports = stats.data?.dailyReports ?? NO_REPORTS

  const totals = useMemo(() => {
    const t = reports.reduce(
      (acc, r) => ({
        earnings: acc.earnings + r.hitEarnings + r.leadEarnings,
        clicks: acc.clicks + r.hits,
        leads: acc.leads + r.leads,
        sold: acc.sold + r.leadsSold,
      }),
      { earnings: 0, clicks: 0, leads: 0, sold: 0 },
    )
    // Rates come from the period sums, not an average of daily rates.
    return {
      ...t,
      epc: t.clicks === 0 ? 0 : t.earnings / t.clicks,
      epl: t.leads === 0 ? 0 : t.earnings / t.leads,
    }
  }, [reports])

  // The link the publisher actually sends traffic to — same builder the form uses.
  const trackingLink = buildTrackingLink({
    baseUrl: campaign.data?.landingUrl,
    affiliateToken: campaign.data?.affiliateToken ?? 'test',
    subIds: [
      campaign.data?.hitSubIdField,
      campaign.data?.hitSubId2Field,
      campaign.data?.hitSubId3Field,
      campaign.data?.hitSubId4Field,
    ],
  })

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
    {
      key: 'hits',
      title: 'Clicks',
      align: 'right',
      sortValue: (r) => r.hits,
      render: (r) => number(r.hits),
    },
    {
      key: 'leads',
      title: 'Leads',
      align: 'right',
      sortValue: (r) => r.leads,
      render: (r) => number(r.leads),
    },
    {
      key: 'leadsSold',
      title: <span title="Sold leads">Sold</span>,
      align: 'right',
      sortValue: (r) => r.leadsSold,
      render: (r) => number(r.leadsSold),
    },
    {
      key: 'epc',
      title: <span title="Earnings per click">EPC</span>,
      align: 'right',
      sortValue: (r) => (r.hits === 0 ? 0 : (r.hitEarnings + r.leadEarnings) / r.hits),
      render: (r) => money(r.hits === 0 ? 0 : (r.hitEarnings + r.leadEarnings) / r.hits),
    },
    {
      key: 'epl',
      title: <span title="Earnings per lead">EPL</span>,
      align: 'right',
      sortValue: (r) => (r.leads === 0 ? 0 : (r.hitEarnings + r.leadEarnings) / r.leads),
      render: (r) => money(r.leads === 0 ? 0 : (r.hitEarnings + r.leadEarnings) / r.leads),
    },
    {
      key: 'earnings',
      title: 'Earnings',
      align: 'right',
      sortValue: (r) => r.hitEarnings + r.leadEarnings,
      render: (r) => <strong>{money(r.hitEarnings + r.leadEarnings)}</strong>,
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
              <Stat label="Clicks" value={number(totals.clicks)} />
              <Stat label="Leads" value={number(totals.leads)} />
              <Stat label="Sold Leads" value={number(totals.sold)} />
              <Stat label={<span title="Earnings per click">EPC</span>} value={money(totals.epc)} />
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
              <dt>Landing</dt>
              <dd>
                {campaign.data?.landingUrl ? (
                  <a href={campaign.data.landingUrl} target="_blank" rel="noreferrer">
                    {campaign.data.landingUrl.replace(/^https?:\/\//, '')} ↗
                  </a>
                ) : (
                  '—'
                )}
              </dd>
              <dt>Integration</dt>
              <dd>{campaign.data?.integrationType || 'Link'}</dd>
              <dt>subIDs</dt>
              <dd>
                {[
                  campaign.data?.hitSubIdField,
                  campaign.data?.hitSubId2Field,
                  campaign.data?.hitSubId3Field,
                  campaign.data?.hitSubId4Field,
                ]
                  .filter((v) => v && v.trim())
                  .join(', ') || '—'}
              </dd>
              <dt>Post key</dt>
              <dd>{campaign.data?.postkey || '—'}</dd>
            </dl>
          )}
        </Card>
      </div>

      {/* The link is why publishers open this page — keep it above the report. */}
      <Card title="Tracking link" style={{ marginTop: 16 }}>
        {campaign.loading ? (
          <Skeleton rows={1} />
        ) : (
          <div className={s.linkRow}>
            <Input aria-label="Tracking link" className={s.mono} value={trackingLink} readOnly />
            <Button
              type="button"
              disabled={!trackingLink}
              onClick={() => {
                void navigator.clipboard.writeText(trackingLink)
                toast.success('Tracking link copied')
              }}
            >
              Copy
            </Button>
          </div>
        )}
      </Card>

      <Card title="Daily report" flush style={{ marginTop: 16 }}>
        <Table
          columns={columns}
          rows={reports}
          rowKey={(r, i) => `${r.date}-${r.campId}-${i}`}
          loading={stats.loading}
          empty="No activity in this period"
          pageSize={10}
          defaultSort={{ key: 'date', direction: 'desc' }}
          footer={[
            `Total — ${reports.length} day${reports.length === 1 ? '' : 's'}`,
            number(totals.clicks),
            number(totals.leads),
            number(totals.sold),
            money(totals.epc),
            money(totals.epl),
            money(totals.earnings),
          ]}
        />
      </Card>

      <div style={{ marginTop: 16 }}>
        <PostbackEditor campaignId={campaignId} />
      </div>
    </>
  )
}
