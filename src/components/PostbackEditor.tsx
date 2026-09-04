'use client'

import { useState } from 'react'
import Table from './Table'
import type { Column } from './Table'
import { Button, Card, Field, Input, Select, Tag } from './ui'
import { useToast } from './Toast'
import { postbackApi } from '@/lib/api'
import type { Postback } from '@/lib/models'
import { PostbackLeadStatus, PostbackMethod } from '@/lib/models'
import { useMutation, useQuery } from '@/lib/useQuery'
import { errorMessage } from '@/lib/http'
import s from './PostbackEditor.module.css'

const methodOptions = [
  { label: 'HTTP GET', value: PostbackMethod.HttpGet },
  { label: 'HTTP POST', value: PostbackMethod.HttpPost },
]

const statusOptions = [
  { label: 'Accepted', value: PostbackLeadStatus.Accepted },
  { label: 'Declined', value: PostbackLeadStatus.Declined },
  { label: 'Any', value: PostbackLeadStatus.Whatever },
]

const statusLabels: Record<number, string> = {
  [PostbackLeadStatus.Unknown]: 'Unknown',
  [PostbackLeadStatus.Accepted]: 'Accepted',
  [PostbackLeadStatus.Declined]: 'Declined',
  [PostbackLeadStatus.Whatever]: 'Any',
}

const methodLabels: Record<number, string> = {
  [PostbackMethod.Unknown]: '—',
  [PostbackMethod.HttpGet]: 'GET',
  [PostbackMethod.HttpPost]: 'POST',
}

/** Omit campaignId for account-level rules; pass one to scope them to a campaign. */
export default function PostbackEditor({ campaignId }: { campaignId?: number }) {
  const toast = useToast()
  const [editing, setEditing] = useState<Postback | null>(null)
  const [link, setLink] = useState('')
  const [methodId, setMethodId] = useState<number>(PostbackMethod.HttpGet)
  const [statusId, setStatusId] = useState<number>(PostbackLeadStatus.Accepted)
  const [touched, setTouched] = useState(false)

  const postbacks = useQuery(
    () => (campaignId ? postbackApi.getByCampaignId(campaignId) : postbackApi.getBySourceId()),
    [campaignId],
  )

  function reset() {
    setEditing(null)
    setLink('')
    setMethodId(PostbackMethod.HttpGet)
    setStatusId(PostbackLeadStatus.Accepted)
    setTouched(false)
  }

  const save = useMutation(
    () =>
      postbackApi.update({
        // On a new rule both "previous" ids are null; when editing they identify
        // the rule being replaced, which is how the API models an update.
        PreviousCampaignId: editing ? (editing.campId ?? null) : null,
        PreviousSourceId: editing ? (editing.sourceId ?? null) : null,
        NewCampaignId: campaignId ?? null,
        NewSourceId: null,
        MethodId: methodId,
        Link: link,
        StatusId: statusId,
      }),
    {
      onSuccess: () => {
        toast.success(editing ? 'Postback updated' : 'Postback added')
        reset()
        postbacks.refresh()
      },
      onError: (e) => toast.error(errorMessage(e, 'Could not save the postback')),
    },
  )

  const remove = useMutation(
    (row: Postback) =>
      postbackApi.clear({ campId: row.campId, sourceId: row.sourceId, statusId: row.statusId }),
    {
      onSuccess: () => {
        toast.success('Postback removed')
        postbacks.refresh()
      },
      onError: (e) => toast.error(errorMessage(e, 'Could not remove the postback')),
    },
  )

  const columns: Array<Column<Postback>> = [
    { key: 'link', title: 'Link', render: (r) => <span className={s.link}>{r.link}</span> },
    {
      key: 'methodId',
      title: 'Method',
      width: 90,
      render: (r) => methodLabels[r.methodId] ?? r.methodId,
    },
    {
      key: 'statusId',
      title: 'Fires on',
      width: 120,
      render: (r) => <Tag>{statusLabels[r.statusId] ?? r.statusId}</Tag>,
    },
    {
      key: 'actions',
      title: '',
      width: 170,
      render: (row) => (
        <div className={s.rowActions}>
          <Button
            size="small"
            onClick={() => {
              setEditing(row)
              setLink(row.link ?? '')
              setMethodId(row.methodId)
              setStatusId(row.statusId)
            }}
          >
            Edit
          </Button>
          <Button
            size="small"
            variant="danger"
            loading={remove.pending}
            onClick={() => {
              if (window.confirm('Remove this postback?')) void remove.run(row)
            }}
          >
            Remove
          </Button>
        </div>
      ),
    },
  ]

  const linkError = touched && !link.trim() ? 'Enter the URL to call' : undefined

  return (
    <Card title="Postbacks">
      <div className={s.table}>
        <Table
          columns={columns}
          rows={postbacks.data}
          rowKey={(r) => String(r.id)}
          loading={postbacks.loading}
          empty="No postbacks configured"
        />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          setTouched(true)
          if (!link.trim()) return
          void save.run(undefined as never)
        }}
      >
        <div className={s.form}>
          <Field label={editing ? 'Edit postback URL' : 'New postback URL'} error={linkError}>
            <Input
              placeholder="https://your-tracker.example/postback?id={subid}"
              value={link}
              invalid={Boolean(linkError)}
              onChange={(e) => setLink(e.target.value)}
            />
          </Field>

          <Field label="Method">
            <Select
              options={methodOptions}
              value={methodId}
              onChange={(e) => setMethodId(Number(e.target.value))}
            />
          </Field>

          <Field label="Fires on">
            <Select
              options={statusOptions}
              value={statusId}
              onChange={(e) => setStatusId(Number(e.target.value))}
            />
          </Field>
        </div>

        <div className={s.rowActions}>
          <Button type="submit" variant="primary" loading={save.pending}>
            {editing ? 'Save postback' : 'Add postback'}
          </Button>
          {editing && <Button onClick={reset}>Cancel</Button>}
        </div>
      </form>
    </Card>
  )
}
