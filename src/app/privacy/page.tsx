import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import LegalPage from '@/components/LegalPage'

/**
 * Server component: the file is read once at build time and inlined into the
 * exported HTML, so no filesystem access happens in the browser.
 */
export default function PrivacyPage() {
  const html = readFileSync(join(process.cwd(), 'src/legal/privacy.html'), 'utf8')
  return <LegalPage title="Privacy Policy" html={html} />
}
