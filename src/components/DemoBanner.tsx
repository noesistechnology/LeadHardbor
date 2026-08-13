'use client'

import { MOCK_ENABLED } from '@/lib/mock'

/**
 * Makes it impossible to mistake demo numbers for real ones. Renders nothing
 * unless the build was made with NEXT_PUBLIC_MOCK_API=1.
 */
export default function DemoBanner() {
  if (!MOCK_ENABLED) return null

  return (
    <div
      style={{
        background: '#fdf6e7',
        borderBottom: '1px solid #efe0bd',
        color: '#8a5d12',
        padding: '8px 16px',
        fontSize: 13,
        textAlign: 'center',
      }}
    >
      <strong>Demo mode</strong> — no back-end connected. All figures on this site are
      invented and nothing you change is saved.
    </div>
  )
}
