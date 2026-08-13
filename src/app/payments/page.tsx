'use client'

import AppShell, { PageHeader } from '@/components/AppShell'
import Table from '@/components/Table'
import type { Column } from '@/components/Table'
import { Card, Skeleton, Stat, Tag } from '@/components/ui'
import { earningApi, paymentApi } from '@/lib/api'
import type { PaymentRow } from '@/lib/models'
import { SourcePaymentStatuses } from '@/lib/models'
import { useQuery } from '@/lib/useQuery'
import { formatDate, money, toDate } from '@/lib/format'
import s from './payments.module.css'

export default function PaymentsPage() {
  const earnings = useQuery(() => earningApi.getEarnings(), [])
  const history = useQuery(() => paymentApi.getBySourceId(), [])

  const columns: Array<Column<PaymentRow>> = [
    {
      key: 'paymentDate',
      title: 'Payment date',
      sortValue: (r) => toDate(r.paymentDate)?.getTime() ?? 0,
      render: (r) => formatDate(r.paymentDate),
    },
    { key: 'comissionDates', title: 'Commission period', render: (r) => r.comissionDates || '—' },
    { key: 'paymentAccount', title: 'Account', render: (r) => r.paymentAccount || '—' },
    {
      key: 'status',
      title: 'Status',
      width: 120,
      // The API may send this as the string 'Paid' or as a numeric enum depending
      // on how Data.SourcePayment declares it — accept both rather than guess.
      render: (r) => {
        const paid = (r.status as unknown) === SourcePaymentStatuses.Paid || (r.status as unknown) === 2
        return paid ? <Tag tone="green">Paid</Tag> : <Tag tone="amber">Pending</Tag>
      },
    },
    {
      key: 'totalEarnings',
      title: 'Total',
      align: 'right',
      sortValue: (r) => r.totalEarnings ?? 0,
      render: (r) => money(r.totalEarnings),
    },
  ]

  return (
    <AppShell>
      <PageHeader title="Payments" />

      <div className={s.cards}>
        <Card>
          {earnings.loading ? (
            <Skeleton rows={2} />
          ) : (
            <Stat label="Paid to date" value={money(earnings.data?.paidAmount)} />
          )}
        </Card>
        <Card>
          {earnings.loading ? (
            <Skeleton rows={2} />
          ) : (
            <Stat label="Pending balance" value={money(earnings.data?.pendingAmount)} />
          )}
        </Card>
      </div>

      <Card title="Payment history" flush>
        <Table
          columns={columns}
          rows={history.data}
          rowKey={(r, i) => `${r.paymentDate}-${i}`}
          loading={history.loading}
          empty="No payments yet"
          pageSize={10}
          defaultSort={{ key: 'paymentDate', direction: 'desc' }}
        />
      </Card>
    </AppShell>
  )
}
