'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { markerExists } from '@/components/AuthProvider'

/** Entry point: straight to the dashboard when signed in, otherwise to sign-in. */
export default function IndexPage() {
  const router = useRouter()

  useEffect(() => {
    router.replace(markerExists() ? '/home' : '/login')
  }, [router])

  return null
}
