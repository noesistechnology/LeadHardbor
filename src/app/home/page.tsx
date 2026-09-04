'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import AppShell, { PageHeader } from '@/components/AppShell'
import EarningsChart from '@/components/EarningsChart'
import Table, { Column } from '@/components/Table'
import { Alert, Card, Empty, Segmented, Skeleton, Stat } from '@/components/ui'
import { offerApi, sourceApi } from '@/lib/api'
import type { DailyReport } from '@/lib/models'
import { payoutTermsLabel, topEarningTotal } from '@/lib/models'
import { useQuery } from '@/lib/useQuery'
import { dateRange, formatDayMonth, formatShortDate, money, number, percent } from '@/lib/format'
import s from './home.module.css'

type RangeKey = 'week' | 'month' | 'ytd'

const ranges: Array<{ label: string; value: RangeKey }> = [
  { label: 'This Week', value: 'week' },
  { label: 'This Month', value: 'month' },
  { label: 'YTD', value: 'ytd' },
]

/** Trailing windows for week/month; YTD runs from January 1st of the current year. */
function rangeFor(key: RangeKey): { from: Date; to: Date } {
  if (key === 'ytd') {
    const to = new Date()
    to.setHours(23, 59, 59, 999)
    const from = new Date(to.getFullYear(), 0, 1)
    return { from, to }
  }
  return dateRange(key === 'week' ? 7 : 30)
}

/** A single calendar day, `daysAgo` days back (0 = today). */
function dayRange(daysAgo: number): { from: Date; to: Date } {
  const to = new Date()
  to.setDate(to.getDate() - daysAgo)
  to.setHours(23, 59, 59, 999)
  const from = new Date(to)
  from.setHours(0, 0, 0, 0)
  return { from, to }
}

type CampaignRow = { campId: number; name: string } & ReturnType<typeof summarise>

const campaignColumns: Array<Column<CampaignRow>> = [
  {
    key: 'name',
    title: 'Campaign',
    sortValue: (row) => row.name,
    render: (row) => (
      <Link href={{ pathname: '/campaign', query: { id: row.campId } }}>{row.name}</Link>
    ),
  },
  {
    key: 'clicks',
    title: 'Clicks',
    align: 'right',
    width: 90,
    sortValue: (row) => row.clicks,
    render: (row) => number(row.clicks),
  },
  {
    key: 'leads',
    title: 'Leads',
    align: 'right',
    width: 80,
    sortValue: (row) => row.leads,
    render: (row) => number(row.leads),
  },
  {
    key: 'sold',
    title: <span title="Sold leads">Sold</span>,
    align: 'right',
    width: 80,
    sortValue: (row) => row.sold,
    render: (row) => number(row.sold),
  },
  {
    key: 'epc',
    title: <span title="Earnings per click">EPC</span>,
    align: 'right',
    width: 90,
    sortValue: (row) => row.earningsPerClick,
    render: (row) => money(row.earningsPerClick),
  },
  {
    key: 'earnings',
    title: 'Earnings',
    align: 'right',
    width: 110,
    sortValue: (row) => row.earnings,
    render: (row) => <strong>{money(row.earnings)}</strong>,
  },
]

/**
 * Aggregates the raw daily rows the same way home.component.ts did:
 * earnings = hitEarnings + leadEarnings, clicks = hits, leads = leads,
 * sold = leadsSold. ("Clicks" is the product term for what the API calls hits.)
 */
function summarise(reports: DailyReport[]) {
  const totals = reports.reduce(
    (acc, r) => {
      acc.earnings += r.hitEarnings + r.leadEarnings
      acc.clicks += r.hits
      acc.leads += r.leads
      acc.sold += r.leadsSold
      return acc
    },
    { earnings: 0, clicks: 0, leads: 0, sold: 0 },
  )

  // Guard every ratio — the original returned 0 rather than NaN on an empty period.
  return {
    ...totals,
    earningsPerLead: totals.leads === 0 ? 0 : totals.earnings / totals.leads,
    earningsPerClick: totals.clicks === 0 ? 0 : totals.earnings / totals.clicks,
    earningsPerSoldLead: totals.sold === 0 ? 0 : totals.earnings / totals.sold,
    conversionRate: totals.clicks === 0 ? 0 : (totals.leads / totals.clicks) * 100,
  }
}

/** One point per calendar day, summing every campaign on that day. */
function toSeries(reports: DailyReport[]) {
  const byDate = new Map<string, { label: string; total: number; time: number }>()

  for (const r of reports) {
    const date = new Date(r.date)
    const key = Number.isNaN(date.getTime()) ? r.date : date.toISOString().slice(0, 10)
    const existing = byDate.get(key)
    const amount = r.hitEarnings + r.leadEarnings
    if (existing) {
      existing.total += amount
    } else {
      byDate.set(key, { label: formatDayMonth(r.date), total: amount, time: date.getTime() || 0 })
    }
  }

  const sorted = [...byDate.values()].sort((a, b) => a.time - b.time)
  return { labels: sorted.map((d) => d.label), values: sorted.map((d) => d.total) }
}

export default function HomePage() {
  const [range, setRange] = useState<RangeKey>('week')

  // The stat card is pinned to today; the range selector only drives the chart.
  const today = useQuery(() => {
    const { from, to } = dayRange(0)
    return sourceApi.getDailyStatistics(from, to)
  }, [])

  // Yesterday's full day, for the deltas on the Today card.
  const yesterday = useQuery(() => {
    const { from, to } = dayRange(1)
    return sourceApi.getDailyStatistics(from, to)
  }, [])

  const chart = useQuery(() => {
    const { from, to } = rangeFor(range)
    return sourceApi.getDailyStatistics(from, to)
  }, [range])

  const earnings = useQuery(() => sourceApi.getEarningsInfo(), [])
  const top = useQuery(() => offerApi.getTopLandingEarnings(5), [])

  const summary = useMemo(() => summarise(today.data?.dailyReports ?? []), [today.data])
  const prior = useMemo(() => summarise(yesterday.data?.dailyReports ?? []), [yesterday.data])
  const series = useMemo(() => toSeries(chart.data?.dailyReports ?? []), [chart.data])

  /** Fractional change vs yesterday; null hides the delta (no baseline yet). */
  const delta = (pick: (s: typeof summary) => number): number | null => {
    if (yesterday.loading || yesterday.error) return null
    const prev = pick(prior)
    if (prev === 0) return null
    return (pick(summary) - prev) / prev
  }

  /** Today's rows rolled up per campaign, richest first. */
  const campaignRows = useMemo(() => {
    const byCamp = new Map<number, { campId: number; name: string; rows: DailyReport[] }>()
    for (const r of today.data?.dailyReports ?? []) {
      const entry = byCamp.get(r.campId) ?? { campId: r.campId, name: r.campaignName, rows: [] }
      entry.rows.push(r)
      byCamp.set(r.campId, entry)
    }
    return [...byCamp.values()]
      .map((c) => ({ campId: c.campId, name: c.name, ...summarise(c.rows) }))
      .sort((a, b) => b.earnings - a.earnings)
  }, [today.data])

  return (
    <AppShell>
      <PageHeader title="Home" />

      {Boolean(today.error || chart.error) && (
        <Alert type="error" style={{ marginBottom: 16 }}>
          Could not load statistics.
        </Alert>
      )}

      <div className={s.grid}>
        <div className={s.main}>
          <Card
            title="Today"
            extra={
              <span className={s.todayDate}>
                {formatShortDate(new Date())} · deltas vs yesterday
              </span>
            }
          >
            {today.loading ? (
              <Skeleton rows={3} />
            ) : (
              <div className={s.stats}>
                <Stat
                  label="Clicks"
                  value={number(summary.clicks)}
                  delta={delta((x) => x.clicks)}
                />
                <Stat label="Leads" value={number(summary.leads)} delta={delta((x) => x.leads)} />
                <Stat
                  label="Conversion Rate"
                  value={percent(summary.conversionRate)}
                  delta={delta((x) => x.conversionRate)}
                />
                <Stat
                  label="Sold Leads"
                  value={number(summary.sold)}
                  delta={delta((x) => x.sold)}
                />
                <Stat
                  label={<span title="Earnings per click">EPC</span>}
                  value={money(summary.earningsPerClick)}
                  delta={delta((x) => x.earningsPerClick)}
                />
                <Stat
                  label={<span title="Earnings per lead">EPL</span>}
                  value={money(summary.earningsPerLead)}
                  delta={delta((x) => x.earningsPerLead)}
                />
                <Stat
                  label={<span title="Earnings per sold lead">EPSL</span>}
                  value={money(summary.earningsPerSoldLead)}
                  delta={delta((x) => x.earningsPerSoldLead)}
                />
                <Stat
                  label="Earnings"
                  value={money(summary.earnings)}
                  delta={delta((x) => x.earnings)}
                />
              </div>
            )}
          </Card>

          <Card
            title="Earnings"
            style={{ marginTop: 16 }}
            extra={
              <Segmented
                value={range}
                onChange={setRange}
                options={ranges.map((r) => ({ label: r.label, value: r.value }))}
              />
            }
          >
            {chart.loading ? (
              <Skeleton rows={6} />
            ) : series.labels.length === 0 ? (
              <Empty>No activity in this period</Empty>
            ) : (
              <EarningsChart labels={series.labels} values={series.values} />
            )}
          </Card>

          <Card title="Campaigns performance — Today" flush style={{ marginTop: 16 }}>
            <Table
              columns={campaignColumns}
              rows={today.loading ? undefined : campaignRows}
              rowKey={(row) => String(row.campId)}
              loading={today.loading}
              empty="No traffic yet today"
              defaultSort={{ key: 'earnings', direction: 'desc' }}
            />
          </Card>
        </div>

        <div className={s.side}>
          <Card>
            {earnings.loading ? (
              <Skeleton rows={2} />
            ) : (
              <Stat
                label="Account Balance"
                value={money(earnings.data?.pendingAmount)}
                note={
                  earnings.data?.payoutTerms?.nextPayoutDate
                    ? `Next payout ${formatShortDate(earnings.data.payoutTerms.nextPayoutDate)} · ${payoutTermsLabel(earnings.data.payoutTerms)}`
                    : earnings.data?.paidTill
                      ? `Paid through ${formatShortDate(earnings.data.paidTill)}`
                      : undefined
                }
              />
            )}
          </Card>

          <Card title="Top Landing Pages" style={{ marginTop: 16 }}>
            {top.loading ? (
              <Skeleton rows={4} />
            ) : !top.data?.landingEarnings?.length ? (
              <Empty>No landing page traffic yet</Empty>
            ) : (
              <ul className={s.topList}>
                {top.data.landingEarnings.map((l, i) => (
                  <li key={`${l.landingId}-${i}`}>
                    <span className={s.topName} title={l.url}>
                      {l.landingName}
                    </span>
                    <strong>{money(topEarningTotal(l))}</strong>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </AppShell>
  )
}
