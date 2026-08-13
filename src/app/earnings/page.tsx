'use client'

import { useState } from 'react'
import AppShell, { PageHeader } from '@/components/AppShell'
import Table from '@/components/Table'
import type { Column } from '@/components/Table'
import { Alert, Card, Segmented, Skeleton, Stat } from '@/components/ui'
import { earningApi, sourceApi } from '@/lib/api'
import type { DailyReport } from '@/lib/models'
import { useQuery } from '@/lib/useQuery'
import { dateRange, formatDate, money, number, toDate } from '@/lib/format'
import s from './earnings.module.css'

type RangeKey = 'week' | 'month' | 'quarter'

const ranges: Array<{ label: string; value: RangeKey; days: number }> = [
  { label: 'This Week', value: 'week', days: 7 },
  { label: 'This Month', value: 'month', days: 30 },
  { label: 'Last 90 Days', value: 'quarter', days: 90 },
]

export default function EarningsPage() {
  const [range, setRange] = useState<RangeKey>('month')
  const days = ranges.find((r) => r.value === range)!.days

  const earnings = useQuery(() => earningApi.getEarnings(), [])
  const stats = useQuery(() => {
    const { from, to } = dateRange(days)
    return sourceApi.getDailyStatistics(from, to)
  }, [days])

  const rows = stats.data?.dailyReports ?? []

  const columns: Array<Column<DailyReport>> = [
    {
      key: 'date',
      title: 'Date',
      sortValue: (r) => toDate(r.date)?.getTime() ?? 0,
      render: (r) => formatDate(r.date),
    },
    {
      key: 'campaignName',
      title: 'Campaign',
      sortValue: (r) => r.campaignName ?? '',
      render: (r) => r.campaignName || '—',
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
    <AppShell>
      <PageHeader
        title="Earnings"
        actions={
          <Segmented
            value={range}
            onChange={setRange}
            options={ranges.map((r) => ({ label: r.label, value: r.value }))}
          />
        }
      />

      <div className={s.cards}>
        <Card>
          {earnings.loading ? <Skeleton rows={2} /> : <Stat label="Paid" value={money(earnings.data?.paidAmount)} />}
        </Card>
        <Card>
          {earnings.loading ? <Skeleton rows={2} /> : <Stat label="Pending" value={money(earnings.data?.pendingAmount)} />}
        </Card>
        <Card>
          {earnings.loading ? (
            <Skeleton rows={2} />
          ) : (
            <Stat label="Paid till" value={formatDate(earnings.data?.paidTill)} />
          )}
        </Card>
      </div>

      {Boolean(stats.error) && (
        <Alert type="error" style={{ marginBottom: 16 }}>
          Could not load the daily report.
        </Alert>
      )}

      <Card flush>
        <Table
          columns={columns}
          rows={rows}
          rowKey={(r, i) => `${r.date}-${r.campId}-${i}`}
          loading={stats.loading}
          empty="No earnings in this period"
          pageSize={15}
          defaultSort={{ key: 'date', direction: 'desc' }}
        />
      </Card>
    </AppShell>
  )
}
