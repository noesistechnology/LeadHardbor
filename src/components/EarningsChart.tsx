'use client'

import { useId, useMemo, useState } from 'react'
import { money } from '@/lib/format'

interface Props {
  labels: string[]
  values: number[]
  height?: number
}

const PAD = { top: 16, right: 16, bottom: 28, left: 64 }

/**
 * Hand-drawn SVG area chart — replaces chart.js. It only has to do one job:
 * one series, hover read-out, responsive width via viewBox.
 */
export default function EarningsChart({ labels, values, height = 300 }: Props) {
  const gradientId = useId()
  const [hover, setHover] = useState<number | null>(null)

  const width = 800
  const plotWidth = width - PAD.left - PAD.right
  const plotHeight = height - PAD.top - PAD.bottom

  const { points, ticks, max } = useMemo(() => {
    const peak = Math.max(...values, 0)
    // Round the axis up to something readable instead of ending on a raw maximum.
    const niceMax = peak <= 0 ? 1 : roundUpNice(peak)

    const step = values.length > 1 ? plotWidth / (values.length - 1) : 0
    const pts = values.map((value, i) => ({
      x: PAD.left + (values.length > 1 ? i * step : plotWidth / 2),
      y: PAD.top + plotHeight - (value / niceMax) * plotHeight,
      value,
      label: labels[i] ?? '',
    }))

    const tickCount = 4
    const tickList = Array.from({ length: tickCount + 1 }, (_, i) => {
      const value = (niceMax / tickCount) * i
      return { value, y: PAD.top + plotHeight - (value / niceMax) * plotHeight }
    })

    return { points: pts, ticks: tickList, max: niceMax }
  }, [values, labels, plotWidth, plotHeight])

  if (!points.length) return null

  const line = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ')
  const area = `${line} L${points[points.length - 1].x.toFixed(1)},${(PAD.top + plotHeight).toFixed(1)} L${points[0].x.toFixed(1)},${(PAD.top + plotHeight).toFixed(1)} Z`

  // Show at most ~8 x labels so they never collide.
  const labelStep = Math.max(1, Math.ceil(points.length / 8))
  // Point markers help on a week or a month; on YTD they smother the line,
  // so dense series only mark the hovered point.
  const showDots = points.length <= 31

  return (
    <div style={{ position: 'relative' }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        // No fixed pixel height: the viewBox aspect ratio sizes the chart, so
        // on a phone it shrinks with the card instead of floating in a 300px box.
        style={{ display: 'block', height: 'auto' }}
        role="img"
        aria-label={`Earnings chart, maximum ${money(max)}`}
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--green-500)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--green-500)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {ticks.map((t) => (
          <g key={t.value}>
            <line
              x1={PAD.left}
              y1={t.y}
              x2={width - PAD.right}
              y2={t.y}
              stroke="var(--line)"
              strokeWidth="1"
            />
            <text
              x={PAD.left - 10}
              y={t.y + 4}
              textAnchor="end"
              fontSize="11"
              fill="var(--ink-400)"
            >
              {money(t.value)}
            </text>
          </g>
        ))}

        <path d={area} fill={`url(#${gradientId})`} />
        <path
          d={line}
          fill="none"
          stroke="var(--green-500)"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {hover !== null && points[hover] && (
          <line
            x1={points[hover].x}
            y1={PAD.top}
            x2={points[hover].x}
            y2={PAD.top + plotHeight}
            stroke="var(--line-strong)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        )}

        {points.map((p, i) => (
          <g key={`${p.label}-${i}`}>
            {i % labelStep === 0 && (
              <text x={p.x} y={height - 8} textAnchor="middle" fontSize="11" fill="var(--ink-400)">
                {p.label}
              </text>
            )}
            {(showDots || hover === i) && (
              <circle
                cx={p.x}
                cy={p.y}
                r={hover === i ? 5 : 3}
                fill="var(--surface)"
                stroke="var(--green-500)"
                strokeWidth="2"
              />
            )}
            {/* Invisible wide target so hovering does not demand pixel accuracy. */}
            <rect
              x={p.x - Math.max(plotWidth / points.length / 2, 6)}
              y={PAD.top}
              width={Math.max(plotWidth / points.length, 12)}
              height={plotHeight}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
            />
          </g>
        ))}
      </svg>

      {hover !== null && points[hover] && (
        <div
          style={{
            position: 'absolute',
            left: `${(points[hover].x / width) * 100}%`,
            top: 0,
            transform: 'translate(-50%, -8px)',
            background: 'var(--ink-900)',
            color: '#fff',
            padding: '6px 10px',
            borderRadius: 6,
            fontSize: 12,
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
          }}
        >
          {points[hover].label}: {money(points[hover].value)}
        </div>
      )}
    </div>
  )
}

/** 1, 2 or 5 times a power of ten — the classic readable axis maximum. */
function roundUpNice(value: number): number {
  const magnitude = 10 ** Math.floor(Math.log10(value))
  const normalised = value / magnitude
  const step = normalised <= 1 ? 1 : normalised <= 2 ? 2 : normalised <= 5 ? 5 : 10
  return step * magnitude
}
