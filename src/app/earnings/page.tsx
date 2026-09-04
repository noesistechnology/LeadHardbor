'use client'

import { useMemo, useState } from 'react'
import AppShell, { PageHeader } from '@/components/AppShell'
import Table from '@/components/Table'
import type { Column } from '@/components/Table'
import { Alert, Card, Empty, Input, Segmented, Skeleton, Stat } from '@/components/ui'
import { earningApi, sourceApi } from '@/lib/api'
import { useQuery } from '@/lib/useQuery'
import { dateRange, formatDate, money, number, toDate } from '@/lib/format'
import s from './earnings.module.css'

/** One table row per calendar day — every campaign summed together. */
interface DayRow {
  date: string // YYYY-MM-DD
  clicks: number
  leads: number
  sold: number
  earnings: number
}

type RangeKey = 'week' | 'month' | 'quarter' | 'custom'

const ranges: Array<{ label: string; value: RangeKey; days: number }> = [
  { label: 'This Week', value: 'week', days: 7 },
  { label: 'This Month', value: 'month', days: 30 },
  { label: 'Last 90 Days', value: 'quarter', days: 90 },
  { label: 'Custom', value: 'custom', days: 0 },
]

/** Local-time YYYY-MM-DD (toISOString would shift the day near midnight). */
function localIso(d: Date): string {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}

export default function EarningsPage() {
  const [range, setRange] = useState<RangeKey>('month')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const days = ranges.find((r) => r.value === range)!.days

  const todayIso = localIso(new Date())
  const customValid = Boolean(customFrom && customTo && customFrom <= customTo)

  function pickRange(next: RangeKey) {
    // Entering custom mode starts from a sensible window instead of blank inputs.
    if (next === 'custom' && !customFrom) {
      const from = new Date()
      from.setDate(from.getDate() - 6)
      setCustomFrom(localIso(from))
      setCustomTo(todayIso)
    }
    setRange(next)
  }

  const earnings = useQuery(() => earningApi.getEarnings(), [])
  const stats = useQuery(
    () => {
      if (range === 'custom') {
        const from = new Date(customFrom + 'T00:00:00')
        const to = new Date(customTo + 'T23:59:59.999')
        return sourceApi.getDailyStatistics(from, to)
      }
      const { from, to } = dateRange(days)
      return sourceApi.getDailyStatistics(from, to)
    },
    [range, days, customFrom, customTo],
    { enabled: range !== 'custom' || customValid },
  )

  // Roll the per-campaign daily reports up into one row per day: three
  // campaigns earning $1 each on a date show as a single $3 row.
  const rows = useMemo(() => {
    const byDay = new Map<string, DayRow>()
    for (const r of stats.data?.dailyReports ?? []) {
      const day = toDate(r.date)
      const key = day ? day.toISOString().slice(0, 10) : String(r.date)
      const row = byDay.get(key) ?? { date: key, clicks: 0, leads: 0, sold: 0, earnings: 0 }
      row.clicks += r.hits
      row.leads += r.leads
      row.sold += r.leadsSold
      row.earnings += r.hitEarnings + r.leadEarnings
      byDay.set(key, row)
    }
    return [...byDay.values()]
  }, [stats.data])

  // Period totals for the table footer. EPC/EPL are recomputed from the sums —
  // averaging the daily rates would weight quiet days the same as busy ones.
  const totals = useMemo(() => {
    const t = rows.reduce(
      (acc, r) => {
        acc.clicks += r.clicks
        acc.leads += r.leads
        acc.sold += r.sold
        acc.earnings += r.earnings
        return acc
      },
      { clicks: 0, leads: 0, sold: 0, earnings: 0 },
    )
    return {
      ...t,
      epc: t.clicks === 0 ? 0 : t.earnings / t.clicks,
      epl: t.leads === 0 ? 0 : t.earnings / t.leads,
    }
  }, [rows])

  const columns: Array<Column<DayRow>> = [
    {
      key: 'date',
      title: 'Date',
      sortValue: (r) => r.date,
      // Noon anchors the day so the label can't slip a day in any timezone.
      render: (r) => formatDate(r.date + 'T12:00:00'),
    },
    {
      key: 'clicks',
      title: 'Clicks',
      align: 'right',
      sortValue: (r) => r.clicks,
      render: (r) => number(r.clicks),
    },
    {
      key: 'leads',
      title: 'Leads',
      align: 'right',
      sortValue: (r) => r.leads,
      render: (r) => number(r.leads),
    },
    {
      key: 'sold',
      title: <span title="Sold leads">Sold</span>,
      align: 'right',
      sortValue: (r) => r.sold,
      render: (r) => number(r.sold),
    },
    {
      key: 'epc',
      title: <span title="Earnings per click">EPC</span>,
      align: 'right',
      sortValue: (r) => (r.clicks === 0 ? 0 : r.earnings / r.clicks),
      render: (r) => money(r.clicks === 0 ? 0 : r.earnings / r.clicks),
    },
    {
      key: 'epl',
      title: <span title="Earnings per lead">EPL</span>,
      align: 'right',
      sortValue: (r) => (r.leads === 0 ? 0 : r.earnings / r.leads),
      render: (r) => money(r.leads === 0 ? 0 : r.earnings / r.leads),
    },
    {
      key: 'earnings',
      title: 'Earnings',
      align: 'right',
      sortValue: (r) => r.earnings,
      render: (r) => <strong>{money(r.earnings)}</strong>,
    },
  ]

  return (
    <AppShell>
      <PageHeader
        title="Earnings"
        actions={
          <Segmented
            value={range}
            onChange={pickRange}
            options={ranges.map((r) => ({ label: r.label, value: r.value }))}
          />
        }
      />

      {range === 'custom' && (
        <div className={s.customRange}>
          <Input
            type="date"
            aria-label="From date"
            value={customFrom}
            max={customTo || todayIso}
            onChange={(e) => setCustomFrom(e.target.value)}
          />
          <span className={s.customRangeArrow}>→</span>
          <Input
            type="date"
            aria-label="To date"
            value={customTo}
            min={customFrom || undefined}
            max={todayIso}
            onChange={(e) => setCustomTo(e.target.value)}
          />
          {!customValid && <span className={s.customRangeHint}>Pick both dates</span>}
        </div>
      )}

      <div className={s.cards}>
        <Card>
          {earnings.loading ? (
            <Skeleton rows={2} />
          ) : (
            <Stat label="Paid" value={money(earnings.data?.paidAmount)} />
          )}
        </Card>
        <Card>
          {earnings.loading ? (
            <Skeleton rows={2} />
          ) : (
            <Stat label="Pending" value={money(earnings.data?.pendingAmount)} />
          )}
        </Card>
        <Card>
          {earnings.loading ? (
            <Skeleton rows={2} />
          ) : (
            <Stat label="Paid through" value={formatDate(earnings.data?.paidTill)} />
          )}
        </Card>
      </div>

      {Boolean(stats.error) && (
        <Alert type="error" style={{ marginBottom: 16 }}>
          Could not load the daily report.
        </Alert>
      )}

      {range === 'custom' ? (
        // A custom period answers "what did this window make?" — one set of
        // aggregated numbers, no daily breakdown.
        <Card
          title="Period totals"
          extra={
            customValid ? (
              <span className={s.summaryRange}>
                {formatDate(customFrom + 'T12:00:00')} – {formatDate(customTo + 'T12:00:00')} ·{' '}
                {rows.length} day{rows.length === 1 ? '' : 's'} · all campaigns
              </span>
            ) : undefined
          }
        >
          {!customValid ? (
            <Empty>Pick both dates to see the totals</Empty>
          ) : stats.loading ? (
            <Skeleton rows={3} />
          ) : rows.length === 0 ? (
            <Empty>No earnings in this period</Empty>
          ) : (
            <div className={s.summary}>
              <Stat label="Clicks" value={number(totals.clicks)} />
              <Stat label="Leads" value={number(totals.leads)} />
              <Stat label="Sold Leads" value={number(totals.sold)} />
              <Stat label={<span title="Earnings per click">EPC</span>} value={money(totals.epc)} />
              <Stat label={<span title="Earnings per lead">EPL</span>} value={money(totals.epl)} />
              <Stat label="Earnings" value={money(totals.earnings)} />
            </div>
          )}
        </Card>
      ) : (
        <Card flush>
          <Table
            columns={columns}
            rows={rows}
            rowKey={(r) => r.date}
            loading={stats.loading}
            empty="No earnings in this period"
            pageSize={15}
            defaultSort={{ key: 'date', direction: 'desc' }}
            footer={[
              `Total — ${rows.length} day${rows.length === 1 ? '' : 's'}`,
              number(totals.clicks),
              number(totals.leads),
              number(totals.sold),
              money(totals.epc),
              money(totals.epl),
              money(totals.earnings),
            ]}
          />
        </Card>
      )}
    </AppShell>
  )
}
