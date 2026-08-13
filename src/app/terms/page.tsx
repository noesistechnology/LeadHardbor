import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import LegalPage from '@/components/LegalPage'

export default function TermsPage() {
  const html = readFileSync(join(process.cwd(), 'src/legal/terms.html'), 'utf8')
  return <LegalPage title="Terms of Use" html={html} />
}
