'use client'

import { Suspense } from 'react'
import AppShell from '@/components/AppShell'
import CampaignForm from '@/components/CampaignForm'
import { Spinner } from '@/components/ui'

export default function EditCampaignPage() {
  return (
    <AppShell>
      <Suspense fallback={<Spinner />}>
        <CampaignForm mode="edit" />
      </Suspense>
    </AppShell>
  )
}
