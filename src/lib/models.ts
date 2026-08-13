// Shapes copied from ClientApp/src/app/Models/** and from how the Angular
// components actually read each response. Field casing matches the API exactly.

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

/** /publisher/getEarnings */
export interface EarningsInfo {
  paidAmount: number
  pendingAmount: number
  paidTill: string | null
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
 * The DTO carries paidAmount/pendingAmount; `totalAmount` is what the old Angular
 * component read, so it is accepted too and preferred when present.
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

/** Sum used on the dashboard when the API does not send an explicit total. */
export function topEarningTotal(row: TopEarning): number {
  return row.totalAmount ?? (row.paidAmount ?? 0) + (row.pendingAmount ?? 0)
}

export interface Campaign {
  id: number
  name: string
  channel: number
  offerid: number
  statusid: number
  postkey: string
  hitSubIdField: string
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
 * naming of the view model the Angular components built on top of it.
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

/** The Angular model declares these as strings, so status is compared loosely. */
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
  SubId: string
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
