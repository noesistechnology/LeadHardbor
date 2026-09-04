import Link from 'next/link'

/**
 * Renders the legal copy exactly as written. The source files are byte-for-byte
 * copies of the published legal templates (verified by checksum) and are static markup
 * with no bindings, so injecting them is safe: nothing here comes from user
 * input or from the network.
 */
export default function LegalPage({ title, html }: { title: string; html: string }) {
  return (
    <div style={{ background: 'var(--canvas)', minHeight: '100vh', padding: '40px 24px' }}>
      <article
        style={{
          maxWidth: 900,
          margin: '0 auto',
          background: 'var(--surface)',
          border: '1px solid var(--line)',
          borderRadius: 'var(--radius)',
          padding: '40px',
        }}
      >
        <h1 style={{ marginBottom: 24 }}>{title}</h1>
        <div className="legal" dangerouslySetInnerHTML={{ __html: html }} />
        <p style={{ marginTop: 32 }}>
          <Link href="/login">Back to sign in</Link>
        </p>
      </article>
    </div>
  )
}
