'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import type { ReactNode } from 'react'
import { useAuth, useRequireAuth } from './AuthProvider'
import { Spinner } from './ui'
import s from './AppShell.module.css'

/* Inline 16px line icons (no icon package): stroke follows the nav text colour. */
const iconProps = {
  width: 16,
  height: 16,
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

const icons = {
  home: (
    <svg {...iconProps}>
      <path d="M2.5 7.5 8 3l5.5 4.5V13a.8.8 0 0 1-.8.8H3.3a.8.8 0 0 1-.8-.8z" />
      <path d="M6.3 13.8V9.6h3.4v4.2" />
    </svg>
  ),
  campaigns: (
    <svg {...iconProps}>
      <path d="M2.5 6.5v3h2.2l4.8 3V3.5l-4.8 3z" />
      <path d="M11.8 5.8a3 3 0 0 1 0 4.4" />
    </svg>
  ),
  earnings: (
    <svg {...iconProps}>
      <path d="M2.5 11.5 6.5 7.5l2.5 2.5 4.5-5" />
      <path d="M10.5 5h3v3" />
    </svg>
  ),
  payments: (
    <svg {...iconProps}>
      <rect x="2" y="3.5" width="12" height="9" rx="1.5" />
      <path d="M2 7h12" />
    </svg>
  ),
  settings: (
    <svg {...iconProps}>
      <path d="M3 4.5h10M3 8h10M3 11.5h10" />
      <circle cx="6" cy="4.5" r="1.4" fill="var(--surface)" />
      <circle cx="10.5" cy="8" r="1.4" fill="var(--surface)" />
      <circle cx="7" cy="11.5" r="1.4" fill="var(--surface)" />
    </svg>
  ),
  logout: (
    <svg {...iconProps}>
      <path d="M6.5 3H3.5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h3" />
      <path d="M10 5.5 12.5 8 10 10.5" />
      <path d="M6.5 8h6" />
    </svg>
  ),
}

// Tools / Referrals / Notifications are deliberately absent: in the previous portal
// they were placeholder links pointing at '#', with nothing behind them.
const nav = [
  { href: '/home', label: 'Home', icon: icons.home },
  { href: '/campaigns', label: 'Campaigns', icon: icons.campaigns },
  { href: '/earnings', label: 'Earnings', icon: icons.earnings },
  { href: '/payments', label: 'Payments', icon: icons.payments },
  { href: '/settings', label: 'Settings', icon: icons.settings },
] as const

/** Wraps every signed-in page: guards the route and draws the chrome. */
export default function AppShell({ children }: { children: ReactNode }) {
  const { allowed } = useRequireAuth()
  const { signOut } = useAuth()
  const pathname = usePathname()
  const router = useRouter()

  async function handleSignOut() {
    await signOut()
    router.replace('/login')
  }

  if (!allowed) {
    return (
      <div className={s.loading}>
        <Spinner />
      </div>
    )
  }

  return (
    <div className={s.shell}>
      <aside className={s.sider}>
        <Link href="/home" className={s.brand}>
          {/* Plain <img>: next/image needs a server, and static export has none. */}
          <img src="/leadharbor-logo.svg" alt="" />
          <span className={s.brandName}>Lead Harbor</span>
        </Link>

        <nav className={s.nav}>
          {nav.map((item) => {
            // /campaign/… keeps the Campaigns entry lit.
            const active =
              pathname === item.href ||
              (item.href === '/campaigns' && pathname.startsWith('/campaign'))

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${s.navItem} ${active ? s.navItemActive : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                <span className={s.navIcon} aria-hidden>
                  {item.icon}
                </span>
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className={s.spacer} />

        <button type="button" className={s.logout} onClick={handleSignOut}>
          <span className={s.navIcon} aria-hidden>
            {icons.logout}
          </span>
          Log Out
        </button>
      </aside>

      <main className={s.main}>{children}</main>
    </div>
  )
}

export function PageHeader({ title, actions }: { title: ReactNode; actions?: ReactNode }) {
  return (
    <div className={s.pageHeader}>
      <h1>{title}</h1>
      {actions}
    </div>
  )
}
