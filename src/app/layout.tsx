import type { Metadata } from 'next'
import { AuthProvider } from '@/components/AuthProvider'
import { ToastProvider } from '@/components/Toast'
import DemoBanner from '@/components/DemoBanner'
import '@/styles/globals.css'

export const metadata: Metadata = {
  title: 'Portal',
  description: 'Portal publisher dashboard',
  icons: { icon: '/favicon.ico' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <ToastProvider>
            <DemoBanner />
            {children}
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
