'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import type { ReactNode } from 'react'
import { useAuth, useRequireAuth } from './AuthProvider'
import { Spinner } from './ui'
import s from './AppShell.module.css'

// Mirrors the Angular left nav. Tools / Referrals / Notifications are deliberately
// absent: in the old markup they were routerLink="['#']" — dead placeholders.
const nav = [
  { href: '/home', label: 'Home', icon: '⌂' },
  { href: '/campaigns', label: 'Campaigns', icon: '▦' },
  { href: '/earnings', label: 'Earnings', icon: '◈' },
  { href: '/payments', label: 'Payments', icon: '▤' },
  { href: '/settings', label: 'Settings', icon: '⚙' },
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
          <img src="/portal-logo.svg" alt="Portal" />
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
            ⇥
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
