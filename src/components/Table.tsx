'use client'

import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Button, Empty, Skeleton, ui as s } from './ui'

export interface Column<T> {
  key: string
  title: ReactNode
  /** Cell renderer; falls back to the raw value when omitted. */
  render?: (row: T) => ReactNode
  /** Return a comparable value to make the column sortable. */
  sortValue?: (row: T) => string | number
  align?: 'left' | 'right'
  width?: number | string
}

interface Props<T> {
  columns: Array<Column<T>>
  rows: T[] | undefined
  rowKey: (row: T, index: number) => string
  loading?: boolean
  empty?: ReactNode
  /** Rows per page; omit to render everything without pagination. */
  pageSize?: number
  defaultSort?: { key: string; direction: 'asc' | 'desc' }
  /**
   * Totals row, one cell per column (aligned like its column). Covers the FULL
   * result set, not the visible page — compute it from the same rows you pass in.
   */
  footer?: ReactNode[]
}

/**
 * Sorting and paging happen in the browser over the full result set — the API
 * returns whole periods at once, so there is nothing to page on the server.
 */
export default function Table<T>({
  columns,
  rows,
  rowKey,
  loading,
  empty,
  pageSize,
  defaultSort,
  footer,
}: Props<T>) {
  const [sort, setSort] = useState(defaultSort ?? null)
  const [page, setPage] = useState(0)

  const sorted = useMemo(() => {
    if (!rows) return []
    if (!sort) return rows

    const column = columns.find((c) => c.key === sort.key)
    if (!column?.sortValue) return rows

    const factor = sort.direction === 'asc' ? 1 : -1
    // Copy first: sorting the prop array in place would mutate the caller's data.
    return [...rows].sort((a, b) => {
      const left = column.sortValue!(a)
      const right = column.sortValue!(b)
      if (left === right) return 0
      return (left > right ? 1 : -1) * factor
    })
  }, [rows, sort, columns])

  const pageCount = pageSize ? Math.max(1, Math.ceil(sorted.length / pageSize)) : 1
  const current = Math.min(page, pageCount - 1)
  const visible = pageSize
    ? sorted.slice(current * pageSize, current * pageSize + pageSize)
    : sorted

  function toggleSort(key: string) {
    setPage(0)
    setSort((prev) =>
      prev?.key === key
        ? { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: 'asc' },
    )
  }

  if (loading) {
    return (
      <div style={{ padding: 20 }}>
        <Skeleton rows={5} />
      </div>
    )
  }

  if (!sorted.length) {
    return <Empty>{empty ?? 'No records'}</Empty>
  }

  return (
    <>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  style={{ width: c.width }}
                  className={[c.sortValue && s.sortable, c.align === 'right' && s.alignRight]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={c.sortValue ? () => toggleSort(c.key) : undefined}
                  aria-sort={
                    sort?.key === c.key
                      ? sort.direction === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : undefined
                  }
                >
                  {c.title}
                  {sort?.key === c.key && (
                    <span className={s.sortArrow}>{sort.direction === 'asc' ? '↑' : '↓'}</span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((row, index) => (
              <tr key={rowKey(row, index)}>
                {columns.map((c) => (
                  <td key={c.key} className={c.align === 'right' ? s.alignRight : undefined}>
                    {c.render
                      ? c.render(row)
                      : String((row as Record<string, unknown>)[c.key] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          {footer && (
            <tfoot>
              <tr>
                {columns.map((c, i) => (
                  <td key={c.key} className={c.align === 'right' ? s.alignRight : undefined}>
                    {footer[i]}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {pageSize && pageCount > 1 && (
        <div className={s.pagination}>
          <span>
            {current * pageSize + 1}–{Math.min((current + 1) * pageSize, sorted.length)} of{' '}
            {sorted.length}
          </span>
          <Button size="small" disabled={current === 0} onClick={() => setPage(current - 1)}>
            Previous
          </Button>
          <Button
            size="small"
            disabled={current >= pageCount - 1}
            onClick={() => setPage(current + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </>
  )
}
