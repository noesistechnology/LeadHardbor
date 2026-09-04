// Demo mode: serves the whole app from canned data so the front-end can be
// deployed and clicked through without Portal.Api behind it.
//
// ON BY DEFAULT in this repository, because this repository exists to be deployed
// without a back-end. Turn it off with NEXT_PUBLIC_MOCK_API=0 once a real API is
// reachable on the same origin.
//
// It must be a NEXT_PUBLIC_ variable: this is a static export, so the value is
// inlined during `next build` — there is no server to read it at runtime.
//
// Nothing here grants access to anything real. The client-side guard was always
// cosmetic — the API enforces authorisation itself — so this only unlocks the UI
// and the numbers below, which are invented. The banner it switches on says so on
// every page, which is the safeguard against demo figures being read as real.

export const MOCK_ENABLED = process.env.NEXT_PUBLIC_MOCK_API !== '0'

/** The only credentials demo mode accepts. */
const DEMO_EMAIL = 'Test@Publisher.com'
const DEMO_PASSWORD = 'Test@Publisher.com0'

/** Demo mode pre-fills the sign-in form with these so nobody has to retype them. */
export const DEMO_CREDENTIALS = { email: DEMO_EMAIL, password: DEMO_PASSWORD }

// All demo campaigns promote the single live offer (Personal Loans US),
// differing only by traffic channel.
const CAMPAIGN_NAMES = [
  'Newsletter — Personal Loans US',
  'Search — Personal Loans US',
  'Display — Personal Loans US',
  'Email Blast — Weekend',
]

/** Deterministic pseudo-random so the demo looks the same on every reload. */
function seeded(seed: number): number {
  const x = Math.sin(seed) * 10000
  return x - Math.floor(x)
}

/** ~13 months of plausible daily rows across four campaigns — enough to cover YTD from any date. */
function buildDailyReports() {
  const rows = []
  const today = new Date()

  for (let day = 0; day < 400; day++) {
    const date = new Date(today)
    date.setDate(date.getDate() - day)
    date.setHours(12, 0, 0, 0)

    for (let c = 0; c < CAMPAIGN_NAMES.length; c++) {
      const r = seeded(day * 7 + c * 13)
      // Weekends run quieter, which makes the chart look like real traffic.
      const weekend = date.getDay() === 0 || date.getDay() === 6
      const scale = weekend ? 0.55 : 1

      const hits = Math.round((120 + r * 900) * scale)
      const leads = Math.round(hits * (0.04 + seeded(day + c) * 0.06))
      const leadsSold = Math.round(leads * (0.35 + seeded(day * 3 + c) * 0.4))

      rows.push({
        offertypeid: 41,
        date: date.toISOString(),
        offerId: 100 + c,
        campId: 1 + c,
        campaignName: CAMPAIGN_NAMES[c],
        subId: null,
        host: 'demo',
        hits,
        leads,
        leadsSold,
        hitEarnings: Math.round(hits * 0.012 * 100) / 100,
        leadEarnings: Math.round(leadsSold * (6 + seeded(c) * 9) * 100) / 100,
      })
    }
  }

  return rows
}

const ALL_REPORTS = buildDailyReports()

/** Filters the canned rows by the from/to the caller asked for. */
function reportsBetween(query: Record<string, string> | undefined) {
  const from = query?.from ? new Date(query.from) : null
  const to = query?.to ? new Date(query.to) : null

  return ALL_REPORTS.filter((r) => {
    const d = new Date(r.date)
    if (from && d < from) return false
    if (to && d > to) return false
    return true
  })
}

const CAMPAIGNS = CAMPAIGN_NAMES.map((name, i) => ({
  id: i + 1,
  name,
  channel: ['email', 'search', 'display', 'email'][i],
  offerid: 100,
  statusid: i === 3 ? 1 : 2,
  postkey: `demo-postkey-${1000 + i}`,
  affiliateToken: 'test',
  hitSubIdField: 'subid1',
  hitSubId2Field: 'subid2',
  hitSubId3Field: '',
  hitSubId4Field: '',
  integrationType: 'Link',
  postbackUrl: '',
  landingId: [200, 201, 202, 200][i],
  landingUrl: [
    'https://eazycash.online',
    'https://lendtrust.net',
    'https://quicklyfunds.net',
    'https://eazycash.online',
  ][i],
}))

const OFFERS = [
  {
    id: 100,
    name: 'Personal Loans US',
    description:
      'Nationwide personal loan offer. Accepts email and search traffic; payout on sold leads.',
    leadtypeid: 1,
    offertypeid: 41,
    payShare: 0.62,
    payShareShow: 0.62,
    payTypeId: 2,
    rdate: '2026-01-14T00:00:00Z',
    redirecturl: 'https://offers.example.com/pl-us',
    statusid: 2,
  },
]

// One offer, many landing pages: each LP is a separate domain running the
// same personal-loans funnel. Publishers pick the LP they want to promote.
const LANDINGS = [
  {
    id: 200,
    uid: 'demo-1',
    rdate: '2026-01-20T00:00:00Z',
    statusid: 2,
    offerid: 100,
    rank: 1,
    name: 'eazycash.online',
    url: 'https://eazycash.online',
    thumbMediaid: 0,
    mediaContent: '',
  },
  {
    id: 201,
    uid: 'demo-2',
    rdate: '2026-01-22T00:00:00Z',
    statusid: 2,
    offerid: 100,
    rank: 2,
    name: 'lendtrust.net',
    url: 'https://lendtrust.net',
    thumbMediaid: 0,
    mediaContent: '',
  },
  {
    id: 202,
    uid: 'demo-3',
    rdate: '2026-02-05T00:00:00Z',
    statusid: 2,
    offerid: 100,
    rank: 3,
    name: 'quicklyfunds.net',
    url: 'https://quicklyfunds.net',
    thumbMediaid: 0,
    mediaContent: '',
  },
]

const POSTBACKS = [
  {
    id: 1,
    campId: 1,
    sourceId: null,
    methodId: 1,
    statusId: 1,
    typeId: 1,
    cdate: '2026-04-01T00:00:00Z',
    ddate: '2026-04-01T00:00:00Z',
    rdate: '2026-04-01T00:00:00Z',
    v1: '',
    v2: '',
    v3: '',
    v4: '',
    link: 'https://tracker.example.com/postback?subid={subid}&payout={payout}',
  },
]

const PUBLISHER = {
  id: 4821,
  userid: 4821,
  username: DEMO_EMAIL,
  email: DEMO_EMAIL,
  firstname: 'Test',
  lastname: 'Publisher',
  company: 'Demo Media LLC',
  phone: '+1 (315) 555-0142',
  city: 'Austin',
  state: 'TX',
  country: 'United States',
  zipcode: '78701',
  website: 'https://demo-media.example.com',
  imId: 'demo.publisher',
  imTypeId: 9,
  marketMethods: 'Email, Search',
  marketDescription: 'Demo account',
  paidAmount: 18420.55,
  paidTill: '2026-08-01T00:00:00Z',
  emailConfirmed: true,
  displayNameFull: 'Test Publisher',
}

/**
 * Weekly periods close Sunday; payment follows `netDays` later. Computed from
 * today so the demo keeps looking live instead of pinning a stale date.
 */
function nextWeeklyPayout(netDays: number): string {
  const close = new Date()
  close.setUTCHours(0, 0, 0, 0)
  // 0 = Sunday. Always move to the next close, never today's.
  close.setUTCDate(close.getUTCDate() + ((7 - close.getUTCDay()) % 7 || 7))
  close.setUTCDate(close.getUTCDate() + netDays)
  return close.toISOString()
}

const PAYMENTS = [
  {
    paymentDate: '2026-08-01T00:00:00Z',
    status: 'Paid',
    comissionDates: 'Jul 1 – Jul 31',
    totalEarnings: 6240.18,
    paymentAccount: 'Wire •••• 4471',
  },
  {
    paymentDate: '2026-07-01T00:00:00Z',
    status: 'Paid',
    comissionDates: 'Jun 1 – Jun 30',
    totalEarnings: 5810.44,
    paymentAccount: 'Wire •••• 4471',
  },
  {
    paymentDate: '2026-06-01T00:00:00Z',
    status: 'Paid',
    comissionDates: 'May 1 – May 31',
    totalEarnings: 6369.93,
    paymentAccount: 'Wire •••• 4471',
  },
  {
    paymentDate: '2026-09-01T00:00:00Z',
    status: 'Pending Payment',
    comissionDates: 'Aug 1 – Aug 31',
    totalEarnings: 3127.6,
    paymentAccount: 'Wire •••• 4471',
  },
]

/** Thrown by the mock to mimic the API's own error envelope. */
export class MockError extends Error {
  constructor(
    readonly status: number,
    readonly payload: { succeeded: boolean; errors: Array<{ code: string; description: string }> },
  ) {
    super(payload.errors[0]?.description ?? 'Mock error')
  }
}

function invalidLogin() {
  return new MockError(400, {
    succeeded: false,
    errors: [{ code: 'InvalidLogin', description: 'Invalid login attempt.' }],
  })
}

/**
 * Returns the canned response for a request, or `undefined` when the path is not
 * mocked — in that case the caller lets the request go to the network as usual.
 */
export function mockResponse(
  method: string,
  path: string,
  body: unknown,
  query: Record<string, string> | undefined,
): unknown {
  const post = method === 'POST'

  if (path === '/environment') return { environmentName: 1 }

  if (post && path === '/user/account/signin') {
    const creds = body as { email?: string; password?: string } | undefined
    const ok =
      creds?.email?.trim().toLowerCase() === DEMO_EMAIL.toLowerCase() &&
      creds?.password === DEMO_PASSWORD
    if (!ok) throw invalidLogin()
    return { succeeded: true, errors: [] }
  }

  if (post && path === '/user/account/signout') return { succeeded: true }
  if (post && path === '/user/account/insight') return { succeeded: true }
  if (post && path === '/user/externalLogin') {
    // Social sign-in cannot be faked meaningfully; say so rather than pretend.
    throw new MockError(400, {
      succeeded: false,
      errors: [
        { code: 'InvalidLogin', description: 'Google sign-in is unavailable in demo mode.' },
      ],
    })
  }

  if (path === '/user/account/publisher') return PUBLISHER
  if (path === '/user/account/checkEmailDistinct') return true
  if (path === '/publisher/getInstantMessageTypes') {
    return [
      { id: 9, name: 'Telegram' },
      { id: 10, name: 'Teams' },
    ]
  }
  if (path === '/marketing/getMarketingMethods') {
    return [
      { id: 1, name: 'Email' },
      { id: 2, name: 'Search' },
      { id: 3, name: 'Display' },
      { id: 4, name: 'Social' },
    ]
  }

  if (path === '/publisher/statistics') return { dailyReports: reportsBetween(query) }

  if (path.startsWith('/campaign/statistics/')) {
    const id = Number(path.split('/').pop())
    return { dailyReports: reportsBetween(query).filter((r) => r.campId === id) }
  }

  if (path === '/publisher/getEarnings') {
    return {
      sourceId: 4821,
      paidAmount: 18420.55,
      pendingAmount: 3127.6,
      paidTill: '2026-09-01T00:00:00Z',
      // The real API computes this from the publisher's own contract; the demo
      // publisher is on Weekly Net 7.
      payoutTerms: {
        frequency: 'Weekly',
        netDays: 7,
        nextPayoutDate: nextWeeklyPayout(7),
      },
    }
  }

  if (path.startsWith('/landing/topEarnings/')) {
    return {
      landingEarnings: LANDINGS.map((l, i) => ({
        landingId: l.id,
        offerId: l.offerid,
        landingName: l.name,
        url: l.url,
        paidAmount: Math.round((2150 - i * 520) * 100) / 100,
        pendingAmount: Math.round((560 - i * 130) * 100) / 100,
      })),
    }
  }

  if (path.startsWith('/campaign/topEarnings/')) {
    return {
      campEarnings: CAMPAIGNS.slice(0, 4).map((c, i) => ({
        offerId: c.offerid,
        campId: c.id,
        campTypeId: 41,
        campaignName: c.name,
        paidAmount: Math.round((2400 - i * 480) * 100) / 100,
        pendingAmount: Math.round((610 - i * 120) * 100) / 100,
      })),
    }
  }

  if (path === '/campaigns/all') return { campaigns: CAMPAIGNS }
  if (path === '/campaigns/allWithOffer') return { campaigns: CAMPAIGNS }
  if (path === '/campaign/check') return false
  if (path.startsWith('/api/campaign/')) {
    const id = Number(path.split('/').pop())
    return CAMPAIGNS.find((c) => c.id === id) ?? CAMPAIGNS[0]
  }
  if (path === '/campaign/create' || path === '/campaign/update') {
    throw new MockError(400, {
      succeeded: false,
      errors: [{ code: 'DemoMode', description: 'Saving is disabled in demo mode.' }],
    })
  }

  if (path === '/offers') return { offers: OFFERS }
  if (path.startsWith('/landingsByOfferId/')) {
    const offerId = Number(path.split('/').pop())
    return { landings: LANDINGS.filter((l) => l.offerid === offerId) }
  }

  if (path === '/postback') {
    if (method === 'GET') return { postbacks: POSTBACKS }
    throw new MockError(400, {
      succeeded: false,
      errors: [{ code: 'DemoMode', description: 'Saving is disabled in demo mode.' }],
    })
  }

  if (path === '/payment/load') {
    return {
      Id: 1,
      Rdate: '2026-01-01T00:00:00Z',
      Sourceid: 4821,
      Userid: 4821,
      PaymentMethod: 1,
      BenefName: 'Demo Media LLC',
      BenefAddress: '600 Congress Ave',
      BenefCity: 'Austin',
      BenefState: 'TX',
      BenefPostal: '78701',
      BenefCountry: 'United States',
      AccType: 'Checking',
      AccAba: '123456789',
      AccNumber: '558200194471',
      BankName: 'Demo Bank',
      BankAddress: '1 Demo Plaza',
      BankCity: 'Austin',
      BankState: 'TX',
      BankPostal: '78701',
      BankCountry: 'United States',
      IntermedAba: '',
      IntermedName: '',
      Instructions: '',
      BankIban: '',
    }
  }
  if (path === '/source/payments') return { sourcePayments: PAYMENTS }

  // Anything that changes state is refused rather than silently "succeeding".
  if (method !== 'GET') {
    throw new MockError(400, {
      succeeded: false,
      errors: [{ code: 'DemoMode', description: 'This action is disabled in demo mode.' }],
    })
  }

  return undefined
}
