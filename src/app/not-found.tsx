'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

/** The Angular app redirected every unknown path to /home; this keeps that. */
export default function NotFound() {
  const router = useRouter()

  useEffect(() => {
    router.replace('/home')
  }, [router])

  return null
}
