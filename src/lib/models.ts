// Request and response shapes for Portal.Api, written to match how each endpoint
// actually answers. Field casing mirrors the API exactly — do not "tidy" it.

// Plain const objects rather than TS enums: the build runs with `erasableSyntaxOnly`,
// which rejects any syntax that emits runtime code from a type position.
export const EnvironmentNames = {
  Unknown: 0,
  Development: 1,
  Staging: 2,
  Production: 3,
} as const

export type EnvironmentName = (typeof EnvironmentNames)[keyof typeof EnvironmentNames]

export interface EnumType {
  id: number
  name: string
}

export type MarketingMethod = EnumType

export interface SignInCommand {
  email: string
  password: string
  returnUrl?: string
}

export interface SignUpCommand {
  email: string
  password: string
  firstName: string
  lastName: string
  companyName: string
  phoneNumber: string
  instantMessageTypeId: number
  instantMessageId: string
  address: string
  zipCode: string
  country: string
  city: string
  state: string
  mainWebsiteUrl: string
  marketingMethodIds: number[]
  businessDescription: string
  recaptcha: string
  returnUrl?: string
  isExternalLogin?: boolean
}

/**
 * GET /user/account/publisher — GetPublisherDTO, serialised camelCase.
 * Watch the casing: the read model says `firstname`/`zipcode`/`company`, while the
 * update command below wants `FirstName`/`ZipCode`. They are NOT the same shape.
 */
export interface Publisher {
  id: number
  userid: number
  username: string
  email: string
  firstname: string
  lastname: string
  company: string
  phone: string
  city: string
  state: string
  country: string
  zipcode: string
  website: string
  imId: string
  imTypeId: number
  marketMethods: string
  marketDescription: string
  paidAmount: number
  paidTill: string | null
  emailConfirmed: boolean | null
  displayNameFull: string
}

/** PUT /user/account/setting — UpdateSetting. Only these seven fields are accepted. */
export interface UpdateSettingCommand {
  firstName: string
  lastName: string
  phoneNumber: string
  zipCode: string
  country: string
  city: string
  state: string
}

/** PUT /user/account/password — ResetPasswordCheckingCurrentPass. */
export interface ResetPasswordCommand {
  currentPassword: string
  newPassword: string
}

/** One row of /publisher/statistics and /campaign/statistics/:id. */
export interface DailyReport {
  offertypeid: number
  date: string
  offerId: number
  campId: number
  campaignName: string
  subId: string | null
  host: string
  hits: number
  leads: number
  leadsSold: number
  hitEarnings: number
  leadEarnings: number
}

export interface DailyStatistics {
  dailyReports: DailyReport[]
}

/** How often a publisher's commission period closes. */
export type PayoutFrequency = 'Weekly' | 'Biweekly' | 'Monthly'

/**
 * Payout terms are per-publisher contract data (one is on Weekly Net 7, another
 * on Monthly Net 30), so the front end cannot derive the next payout date — the
 * API owns both the terms and the resulting date.
 *
 * Pending Portal.Api support: add this to /publisher/getEarnings.
 */
export interface PayoutTerms {
  frequency: PayoutFrequency
  /** Days after the period closes before payment is sent — the "net" in Net 7. */
  netDays: number
  /** Computed server-side from this publisher's own terms. */
  nextPayoutDate: string | null
}

/** Human label for a set of terms, e.g. "Weekly, Net 7". */
export function payoutTermsLabel(terms: PayoutTerms | null | undefined): string {
  if (!terms) return ''
  return `${terms.frequency}, Net ${terms.netDays}`
}

/** /publisher/getEarnings */
export interface EarningsInfo {
  paidAmount: number
  pendingAmount: number
  paidTill: string | null
  payoutTerms?: PayoutTerms | null
}

/** /payment/load */
export interface PaymentInfo {
  paidAmount: number
  pendingAmount: number
  [key: string]: unknown
}

/** /source/payments */
export interface PaymentRow {
  paymentDate: string
  status: number
  comissionDates: string
  totalEarnings: number
  paymentAccount: string
}

/**
 * /campaign/topEarnings/:amount — CampaignEarningsInfoDTO.
 * The DTO carries paidAmount/pendingAmount; some responses also send `totalAmount`,
 * which is accepted and preferred when present.
 */
export interface TopEarning {
  offerId: number
  campId: number
  campTypeId: number | null
  campaignName: string
  paidAmount: number
  pendingAmount: number
  totalAmount?: number
}

export interface TopEarnings {
  campEarnings: TopEarning[]
}

export interface TopLandingEarning {
  landingId: number
  offerId: number
  landingName: string
  url: string
  paidAmount: number
  pendingAmount: number
  totalAmount?: number
}

export interface TopLandingEarnings {
  landingEarnings: TopLandingEarning[]
}

/** Sum used on the dashboard when the API does not send an explicit total. */
export function topEarningTotal(row: {
  totalAmount?: number
  paidAmount?: number
  pendingAmount?: number
}): number {
  return row.totalAmount ?? (row.paidAmount ?? 0) + (row.pendingAmount ?? 0)
}

export interface Campaign {
  id: number
  name: string
  channel: number
  offerid: number
  statusid: number
  postkey: string
  /** Per-campaign token carried on every tracking link. Pending Portal.Api support. */
  affiliateToken?: string
  hitSubIdField: string
  /** Extra sub id params, integration type and publisher postback. Pending Portal.Api support. */
  hitSubId2Field?: string | null
  hitSubId3Field?: string | null
  hitSubId4Field?: string | null
  integrationType?: string | null
  postbackUrl?: string | null
  landingId: number
  landingUrl: string
}

export type CampaignListItem = Campaign

/** /campaigns/allWithOffer — carries the offer alongside each campaign. */
export interface CampaignWithOffer {
  id: number
  name: string
  channel: number
  offerName: string
  offerId: number
  offerType: number
  statusId: number
  postKey: string
  hitSubIdField: string
  landingUrl: string
}

/** What create/update return (AddCompaignDTO / UpdateCampaignDTO). */
export type CampaignSaved = CampaignWithOffer

/**
 * What /offers actually returns. Note the response is wrapped in `{ offers: [...] }`
 * and uses `name`/`description`/`payShareShow` — not the `offerName`/`details`
 * naming used by the view model layered on top of it.
 */
export interface Offer {
  id: number
  name: string
  description: string
  leadtypeid: number
  methods: string
  offertypeid: number
  payShare: number
  payShareShow: number
  payTypeId: number
  rdate: string
  redirecturl: string
  statusid: number
}

export interface OffersResponse {
  offers: Offer[]
}

export interface LandingsResponse {
  landings: Landing[]
}

/** Pay types as rendered by the campaigns screen. */
export const PayoutType = {
  CPA: 1,
  RevShare: 2,
} as const

export interface Landing {
  id: number
  uid: string
  rdate: string
  statusid: number
  offerid: number
  rank: number
  name: string
  url: string
  thumbMediaid: number
  mediaContent: string
}

export interface Postback {
  id: number
  campId: number | null
  sourceId: number | null
  methodId: number
  statusId: number
  typeId: number
  cdate: string
  ddate: string
  rdate: string
  v1: string
  v2: string
  v3: string
  v4: string
  link: string
}

/** The API declares these as free-form strings, so status is compared loosely. */
export const SourcePaymentStatuses = {
  Paid: 'Paid',
  PendingPayment: 'Pending Payment',
} as const

export const PostbackMethod = { Unknown: 0, HttpGet: 1, HttpPost: 2 } as const
export const PostbackLeadStatus = { Unknown: 0, Accepted: 1, Declined: 2, Whatever: 3 } as const
export const PostbackRuleType = { Unknown: 0, Templated: 1, LeadCycl: 2 } as const

export const OfferTypes = {
  Unknown: 0,
  Subprime: 2,
  AutoInsurance: 4,
  PersonalLoanUs: 41,
} as const

export const SourcePaymentMethod = {
  Unknown: 0,
  WireInternational: 1,
  DirectDeposit: 2,
  Check: 3,
  WireDomestic: 4,
  Epese: 5,
  WebMoney: 6,
  PayPal: 7,
  Capitalist: 8,
  Bitcoin: 9,
  USDT: 10,
  ACH: 11,
  Invoice: 12,
} as const

/** POST /campaign/create and PUT /campaign/update — AddCampaignRequest. */
export interface AddCampaignRequest {
  Name: string
  /** subID 1 — the legacy hitSubIdField param. */
  SubId: string
  /** Extra sub ids, integration type and publisher postback. Pending Portal.Api support. */
  SubId2?: string
  SubId3?: string
  SubId4?: string
  IntegrationType?: string
  PostbackUrl?: string
  OfferId: number
  Channel: string
  landingId: number
  LandingUrl: string
  postKey: string
  campId?: number
}

/** PUT /postback — UpdatePostbackRequest. */
export interface UpdatePostbackRequest {
  PreviousCampaignId: number | null
  PreviousSourceId: number | null
  NewCampaignId: number | null
  NewSourceId: number | null
  MethodId: number
  Link: string
  StatusId: number
}

/** POST /payment/update — PaymentCommand. Every key is PascalCase on the wire. */
export interface PaymentCommand {
  Id: number
  Rdate: string
  Sourceid: number
  Userid: number
  PaymentMethod: number
  BenefName: string
  BenefAddress: string
  BenefCity: string
  BenefState: string
  BenefPostal: string
  BenefCountry: string
  AccType: string
  AccAba: string
  AccNumber: string
  BankName: string
  BankAddress: string
  BankCity: string
  BankState: string
  BankPostal: string
  BankCountry: string
  IntermedAba: string
  IntermedName: string
  Instructions: string
  BankIban: string
}
