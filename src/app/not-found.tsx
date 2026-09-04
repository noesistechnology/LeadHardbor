'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

/** Every unknown path redirects to /home — the behaviour this portal has always had. */
export default function NotFound() {
  const router = useRouter()

  useEffect(() => {
    router.replace('/home')
  }, [router])

  return null
}
