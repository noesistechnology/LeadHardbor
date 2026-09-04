'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

// A very small stand-in for a data-fetching library: enough for this app
// (load on mount, expose loading/error, allow a manual refresh) and nothing more.

export interface QueryState<T> {
  data: T | undefined
  loading: boolean
  error: unknown
  refresh: () => void
}

/**
 * Runs `fetcher` on mount and whenever `deps` change.
 *
 * `fetcher` is intentionally NOT part of the dependency list — callers pass inline
 * arrows, which are new on every render and would loop forever. `deps` is the
 * explicit contract instead, exactly like a query key.
 */
export function useQuery<T>(
  fetcher: () => Promise<T>,
  deps: readonly unknown[] = [],
  options: { enabled?: boolean } = {},
): QueryState<T> {
  const enabled = options.enabled ?? true

  const [data, setData] = useState<T | undefined>(undefined)
  const [loading, setLoading] = useState(enabled)
  const [error, setError] = useState<unknown>(null)
  const [tick, setTick] = useState(0)

  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher

  useEffect(() => {
    if (!enabled) {
      setLoading(false)
      return
    }

    // Guards against a slow earlier request overwriting a newer result.
    let active = true
    setLoading(true)
    setError(null)

    fetcherRef
      .current()
      .then((result) => {
        if (active) setData(result)
      })
      .catch((e) => {
        if (active) setError(e)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, tick, ...deps])

  const refresh = useCallback(() => setTick((t) => t + 1), [])

  return { data, loading, error, refresh }
}

export interface MutationState<TArgs> {
  run: (args: TArgs) => Promise<void>
  pending: boolean
  error: unknown
}

/** The write-side counterpart: tracks pending state and routes success/failure. */
export function useMutation<TArgs, TResult>(
  action: (args: TArgs) => Promise<TResult>,
  handlers: {
    onSuccess?: (result: TResult, args: TArgs) => void
    onError?: (error: unknown) => void
  } = {},
): MutationState<TArgs> {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<unknown>(null)

  const handlersRef = useRef(handlers)
  handlersRef.current = handlers

  const actionRef = useRef(action)
  actionRef.current = action

  const run = useCallback(async (args: TArgs) => {
    setPending(true)
    setError(null)
    try {
      const result = await actionRef.current(args)
      handlersRef.current.onSuccess?.(result, args)
    } catch (e) {
      setError(e)
      handlersRef.current.onError?.(e)
    } finally {
      setPending(false)
    }
  }, [])

  return { run, pending, error }
}
