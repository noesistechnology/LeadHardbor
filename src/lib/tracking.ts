/**
 * Tracking-link construction, shared by the campaign form (where the publisher
 * is choosing their subID names) and the campaign page (where they copy the
 * finished link). One implementation so the two can never disagree.
 */

/** Our click parameters, in order. A publisher's subID N maps to vN. */
export const INTERNAL_PARAMS = ['v1', 'v2', 'v3', 'v4'] as const

export interface TrackingLinkParts {
  /** Landing URL the traffic lands on. */
  baseUrl: string | null | undefined
  /** Per-campaign token, generated when the campaign is created. */
  affiliateToken: string
  /** The publisher's parameter names for subID 1–4; blanks are skipped. */
  subIds: Array<string | null | undefined>
}

export function buildTrackingLink({ baseUrl, affiliateToken, subIds }: TrackingLinkParts): string {
  const base = (baseUrl ?? '').trim().replace(/\/+$/, '')
  if (!base) return ''

  const query = [
    `affiliate_token=${affiliateToken}`,
    ...subIds.slice(0, INTERNAL_PARAMS.length).map((param, i) => {
      const clean = (param ?? '').trim()
      // The {token} form is what trackers substitute at click time.
      return clean ? `${INTERNAL_PARAMS[i]}={${clean}}` : null
    }),
  ].filter(Boolean)

  return `${base}/?${query.join('&')}`
}
