'use client'

import { useMemo, useState } from 'react'
import AppShell, { PageHeader } from '@/components/AppShell'
import EarningsChart from '@/components/EarningsChart'
import { Alert, Card, Empty, Segmented, Skeleton, Stat } from '@/components/ui'
import { campaignApi, sourceApi } from '@/lib/api'
import type { DailyReport } from '@/lib/models'
import { topEarningTotal } from '@/lib/models'
import { useQuery } from '@/lib/useQuery'
import { dateRange, formatDayMonth, formatShortDate, money, number, percent } from '@/lib/format'
import s from './home.module.css'

type RangeKey = 'week' | 'month' | 'quarter'

const ranges: Array<{ label: string; value: RangeKey; days: number }> = [
  { label: 'This Week', value: 'week', days: 7 },
  { label: 'This Month', value: 'month', days: 30 },
  { label: 'Last 90 Days', value: 'quarter', days: 90 },
]

/**
 * Aggregates the raw daily rows the same way home.component.ts did:
 * earnings = hitEarnings + leadEarnings, visitors = hits, leads = leads, sold = leadsSold.
 */
function summarise(reports: DailyReport[]) {
  const totals = reports.reduce(
    (acc, r) => {
      acc.earnings += r.hitEarnings + r.leadEarnings
      acc.visitors += r.hits
      acc.leads += r.leads
      acc.sold += r.leadsSold
      return acc
    },
    { earnings: 0, visitors: 0, leads: 0, sold: 0 }
  )

  // Guard every ratio — the original returned 0 rather than NaN on an empty period.
  return {
    ...totals,
    earningsPerLead: totals.leads === 0 ? 0 : totals.earnings / totals.leads,
    earningsPerVisitor: totals.visitors === 0 ? 0 : totals.earnings / totals.visitors,
    earningsPerSoldLead: totals.sold === 0 ? 0 : totals.earnings / totals.sold,
    conversionRate: totals.visitors === 0 ? 0 : (totals.leads / totals.visitors) * 100,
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
  const days = ranges.find((r) => r.value === range)!.days

  const stats = useQuery(() => {
    const { from, to } = dateRange(days)
    return sourceApi.getDailyStatistics(from, to)
  }, [days])

  const earnings = useQuery(() => sourceApi.getEarningsInfo(), [])
  const top = useQuery(() => campaignApi.getTopEarnings(5), [])

  const reports = stats.data?.dailyReports ?? []
  const summary = useMemo(() => summarise(reports), [reports])
  const series = useMemo(() => toSeries(reports), [reports])

  return (
    <AppShell>
      <PageHeader
        title="Home"
        actions={
          <Segmented
            value={range}
            onChange={setRange}
            options={ranges.map((r) => ({ label: r.label, value: r.value }))}
          />
        }
      />

      {Boolean(stats.error) && (
        <Alert type="error" style={{ marginBottom: 16 }}>
          Could not load statistics for this period.
        </Alert>
      )}

      <div className={s.grid}>
        <div className={s.main}>
          <Card>
            {stats.loading ? (
              <Skeleton rows={3} />
            ) : (
              <div className={s.stats}>
                <Stat label="All visitors" value={number(summary.visitors)} />
                <Stat label="Conversions" value={number(summary.leads)} />
                <Stat label="Conversion Rate" value={percent(summary.conversionRate)} />
                <Stat label="Sold" value={number(summary.sold)} />
                <Stat label="Earning per visitor" value={money(summary.earningsPerVisitor)} />
                <Stat label="Earning per Lead" value={money(summary.earningsPerLead)} />
                <Stat label="Earning per Sold Lead" value={money(summary.earningsPerSoldLead)} />
                <Stat label="Earnings" value={money(summary.earnings)} />
              </div>
            )}
          </Card>

          <Card title="Earnings" style={{ marginTop: 16 }}>
            {stats.loading ? (
              <Skeleton rows={6} />
            ) : series.labels.length === 0 ? (
              <Empty>No activity in this period</Empty>
            ) : (
              <EarningsChart labels={series.labels} values={series.values} />
            )}
          </Card>
        </div>

        <div className={s.side}>
          <Card>
            {earnings.loading ? (
              <Skeleton rows={2} />
            ) : (
              <>
                <Stat label="Account Balance" value={money(earnings.data?.pendingAmount)} />
                {earnings.data?.paidTill && (
                  <p className={s.payout}>
                    Next Payout: {formatShortDate(earnings.data.paidTill)}
                  </p>
                )}
              </>
            )}
          </Card>

          <Card title="Top Campaigns" style={{ marginTop: 16 }}>
            {top.loading ? (
              <Skeleton rows={4} />
            ) : !top.data?.campEarnings?.length ? (
              <Empty>No campaigns yet</Empty>
            ) : (
              <ul className={s.topList}>
                {top.data.campEarnings.map((c, i) => (
                  <li key={`${c.campaignName}-${i}`}>
                    <span className={s.topName}>{c.campaignName}</span>
                    <strong>{money(topEarningTotal(c))}</strong>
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
