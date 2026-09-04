'use client'

import { useId, useState } from 'react'
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'
import s from './ui.module.css'

const cx = (...parts: unknown[]) => parts.filter((p) => typeof p === 'string' && p).join(' ')

/* -------------------------------------------------------------------- card */

export function Card({
  title,
  extra,
  flush,
  children,
  style,
}: {
  title?: ReactNode
  extra?: ReactNode
  flush?: boolean
  children: ReactNode
  style?: React.CSSProperties
}) {
  return (
    <section className={s.card} style={style}>
      {(title || extra) && (
        <header className={s.cardHeader}>
          <span className={s.cardTitle}>{title}</span>
          {extra}
        </header>
      )}
      <div className={cx(s.cardBody, flush && s.cardBodyFlush)}>{children}</div>
    </section>
  )
}

/* ------------------------------------------------------------------ button */

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  size?: 'small' | 'medium' | 'large'
  block?: boolean
  loading?: boolean
}

export function Button({
  variant = 'secondary',
  size = 'medium',
  block,
  loading,
  disabled,
  children,
  className,
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      className={cx(
        s.button,
        s[variant],
        size === 'small' && s.small,
        size === 'large' && s.large,
        block && s.block,
        className,
      )}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && <span className={s.spinner} style={{ width: 14, height: 14 }} />}
      {children}
    </button>
  )
}

/* ------------------------------------------------------------------- field */

export function Field({
  label,
  error,
  hint,
  children,
  htmlFor,
}: {
  label?: ReactNode
  error?: string
  hint?: ReactNode
  children: ReactNode
  htmlFor?: string
}) {
  return (
    <div className={s.field}>
      {label && (
        <label className={s.label} htmlFor={htmlFor}>
          {label}
        </label>
      )}
      {children}
      {error ? (
        <div className={s.error}>{error}</div>
      ) : hint ? (
        <div className={s.hint}>{hint}</div>
      ) : null}
    </div>
  )
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  invalid?: boolean
  icon?: ReactNode
  inputSize?: 'medium' | 'large'
}

export function Input({ invalid, icon, inputSize = 'medium', className, ...rest }: InputProps) {
  const control = (
    <input
      className={cx(
        s.control,
        inputSize === 'large' && s.controlLarge,
        invalid && s.controlInvalid,
        icon && s.withIcon,
        className,
      )}
      {...rest}
    />
  )

  if (!icon) return control

  return (
    <div className={s.inputWrap}>
      <span className={s.inputIcon}>{icon}</span>
      {control}
    </div>
  )
}

/** Password input with its own show/hide toggle. */
export function PasswordInput({ invalid, icon, inputSize = 'medium', ...rest }: InputProps) {
  const [visible, setVisible] = useState(false)

  return (
    <div className={s.inputWrap}>
      {icon && <span className={s.inputIcon}>{icon}</span>}
      <input
        type={visible ? 'text' : 'password'}
        className={cx(
          s.control,
          inputSize === 'large' && s.controlLarge,
          invalid && s.controlInvalid,
          icon && s.withIcon,
        )}
        style={{ paddingRight: 62 }}
        {...rest}
      />
      <button
        type="button"
        className={s.reveal}
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
      >
        {visible ? 'Hide' : 'Show'}
      </button>
    </div>
  )
}

export function Textarea({
  invalid,
  className,
  rows = 4,
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return (
    <textarea
      rows={rows}
      className={cx(s.control, s.textarea, invalid && s.controlInvalid, className)}
      {...rest}
    />
  )
}

export interface Option {
  label: string
  value: string | number
}

export function Select({
  options,
  placeholder,
  invalid,
  className,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & {
  options: Option[]
  placeholder?: string
  invalid?: boolean
}) {
  return (
    <select className={cx(s.control, invalid && s.controlInvalid, className)} {...rest}>
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}

export function Checkbox({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: ReactNode
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
}) {
  const id = useId()
  return (
    <label className={s.checkbox} htmlFor={id}>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>{label}</span>
    </label>
  )
}

export function CheckboxGroup({
  options,
  value,
  onChange,
}: {
  options: Option[]
  value: Array<string | number>
  onChange: (value: Array<string | number>) => void
}) {
  return (
    <div className={s.checkboxGroup}>
      {options.map((o) => (
        <Checkbox
          key={o.value}
          label={o.label}
          checked={value.includes(o.value)}
          onChange={(checked) =>
            onChange(checked ? [...value, o.value] : value.filter((v) => v !== o.value))
          }
        />
      ))}
    </div>
  )
}

/* ---------------------------------------------------------------- feedback */

export function Alert({
  type = 'info',
  children,
  style,
}: {
  type?: 'error' | 'warning' | 'info' | 'success'
  children: ReactNode
  style?: React.CSSProperties
}) {
  const tone = {
    error: s.alertError,
    warning: s.alertWarning,
    info: s.alertInfo,
    success: s.alertSuccess,
  }[type]

  return (
    <div className={cx(s.alert, tone)} role={type === 'error' ? 'alert' : undefined} style={style}>
      {children}
    </div>
  )
}

export function Empty({ children = 'Nothing here yet' }: { children?: ReactNode }) {
  return <div className={s.empty}>{children}</div>
}

export function Tag({ tone, children }: { tone?: 'green' | 'amber'; children: ReactNode }) {
  return (
    <span className={cx(s.tag, tone === 'green' && s.tagGreen, tone === 'amber' && s.tagAmber)}>
      {children}
    </span>
  )
}

export function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div aria-hidden>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={s.skeleton} style={{ width: i === rows - 1 ? '60%' : '100%' }} />
      ))}
    </div>
  )
}

export function Spinner() {
  return <span className={s.spinner} role="status" aria-label="Loading" />
}

export function Stat({
  label,
  value,
  delta,
  deltaTitle = 'vs yesterday',
  note,
}: {
  label: ReactNode
  value: ReactNode
  /** Fractional change vs a reference period (0.12 = +12%). Omit / non-finite → no delta shown. */
  delta?: number | null
  deltaTitle?: string
  /** Small muted line under the value — the terms behind a date, the basis of a figure. */
  note?: ReactNode
}) {
  const showDelta = typeof delta === 'number' && Number.isFinite(delta)
  const up = (delta ?? 0) >= 0
  return (
    <div className={s.stat}>
      <span className={s.statLabel}>{label}</span>
      <span className={s.statValue}>{value}</span>
      {showDelta && (
        <span
          className={cx(s.statDelta, up ? s.statDeltaUp : s.statDeltaDown)}
          title={deltaTitle}
          aria-label={`${up ? 'up' : 'down'} ${Math.abs((delta as number) * 100).toFixed(1)}% ${deltaTitle}`}
        >
          {up ? '▲' : '▼'} {Math.abs((delta as number) * 100).toFixed(1)}%
        </span>
      )}
      {note && <span className={s.statNote}>{note}</span>}
    </div>
  )
}

/* ------------------------------------------------------------- navigation */

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T
  options: Array<{ label: string; value: T }>
  onChange: (value: T) => void
}) {
  return (
    <div className={s.segmented} role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={o.value === value}
          className={cx(s.segment, o.value === value && s.segmentActive)}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Tabs<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T
  options: Array<{ label: string; value: T }>
  onChange: (value: T) => void
}) {
  return (
    <div className={s.tabs} role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={o.value === value}
          className={cx(s.tab, o.value === value && s.tabActive)}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export { s as ui }
