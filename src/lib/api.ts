import { http } from './http'
import type {
  AddCampaignRequest,
  Campaign,
  CampaignListItem,
  CampaignSaved,
  CampaignWithOffer,
  DailyStatistics,
  EarningsInfo,
  Landing,
  MarketingMethod,
  Offer,
  PaymentCommand,
  PaymentInfo,
  PaymentRow,
  Postback,
  Publisher,
  ResetPasswordCommand,
  SignInCommand,
  SignUpCommand,
  TopEarnings,
  TopLandingEarnings,
  UpdatePostbackRequest,
  UpdateSettingCommand,
} from './models'

// URLs mirror Portal.Api one for one. Several endpoints wrap their payload in an
// envelope — those are unwrapped here so callers always get the plain shape.

export const configApi = {
  getEnvironment: () => http.get<{ environmentName: number }>('/environment'),
}

export const authApi = {
  signIn: (command: SignInCommand) =>
    http.post<{ succeeded: boolean }>('/user/account/signin', command, { returnUrl: 'home' }),

  signInAsUser: (command: { sessionId: string }) =>
    http.post<{ succeeded: boolean }>('/user/account/insight', command, { returnUrl: 'home' }),

  signOut: () => http.post<unknown>('/user/account/signout'),

  /** ExternalSignIn { IdToken, AuthToken }. */
  externalSignIn: (tokens: { idToken: string; authToken?: string }) =>
    http.post<{ succeeded: boolean }>('/user/externalLogin', tokens),
}

export const registerApi = {
  signUp: (command: SignUpCommand) =>
    http.post<unknown>('/user/account/signup', command, { returnUrl: 'account' }),

  getMarketingMethods: () => http.get<MarketingMethod[]>('/marketing/getMarketingMethods'),

  getInstantMessageTypes: () => http.get<MarketingMethod[]>('/publisher/getInstantMessageTypes'),

  /** Returns true when the address is still free. */
  emailExists: (email: string) => http.get<boolean>('/user/account/checkEmailDistinct', { email }),

  validatePassword: (password: string) =>
    http.post<unknown>('/user/account/passwordValidation', { password }),

  verifyExternalRegistration: (externalUserId: string) =>
    http.post<unknown>('/user/externalUser/register', { ExternalUserId: externalUserId }),
}

export const accountApi = {
  getPublisher: () => http.get<Publisher>('/user/account/publisher'),

  updateSetting: (command: UpdateSettingCommand) =>
    http.put<unknown>('/user/account/setting', command),

  resetPassword: (command: ResetPasswordCommand) =>
    http.put<unknown>('/user/account/password', command),

  sendConfirmationCode: (payload: unknown) =>
    http.post<unknown>('/user/sendConfirmationCode', payload),

  checkVerificationCode: (payload: unknown) =>
    http.post<unknown>('/user/checkVerificationCode', payload),

  resetPass: (payload: unknown) => http.post<unknown>('/user/resetPass', payload),

  contactUs: (payload: unknown) => http.post<unknown>('/user/contactUs', payload),
}

export const campaignApi = {
  getAll: () =>
    http.get<{ campaigns: CampaignListItem[] }>('/campaigns/all').then((r) => r?.campaigns ?? []),

  getAllWithOffer: () =>
    http
      .get<{ campaigns: CampaignWithOffer[] }>('/campaigns/allWithOffer')
      .then((r) => r?.campaigns ?? []),

  getById: (campaignId: number) => http.get<Campaign>(`/api/campaign/${campaignId}`),

  create: (request: AddCampaignRequest) => http.post<CampaignSaved>('/campaign/create', request),

  update: (request: AddCampaignRequest) => http.put<CampaignSaved>('/campaign/update', request),

  /** Soft delete — the API models it as a PATCH, not a DELETE. */
  remove: (campaignId: number) => http.patch<unknown>(`/api/campaign/${campaignId}`, {}),

  getChannels: () => http.get<unknown>('/campaign/channels'),

  exists: (name: string) => http.get<boolean>('/campaign/check', { name }),

  getTopEarnings: (amount: number) => http.get<TopEarnings>(`/campaign/topEarnings/${amount}`),

  /** Dates go over the wire US-formatted, the shape the API parses. */
  getStatistics: (id: number, from: Date, to: Date) =>
    http.get<DailyStatistics>(`/campaign/statistics/${id}`, { from: usDate(from), to: usDate(to) }),
}

export const sourceApi = {
  getDailyStatistics: (from: Date, to: Date) =>
    http.get<DailyStatistics>('/publisher/statistics', { from: usDate(from), to: usDate(to) }),

  getEarningsInfo: () => http.get<EarningsInfo>('/publisher/getEarnings'),
}

export const earningApi = {
  getEarnings: () => http.get<EarningsInfo>('/publisher/getEarnings'),
}

export const paymentApi = {
  load: () => http.get<PaymentInfo>('/payment/load'),

  update: (command: PaymentCommand) => http.post<unknown>('/payment/update', command),

  getBySourceId: () =>
    http
      .get<{ sourcePayments: PaymentRow[] }>('/source/payments')
      .then((r) => r?.sourcePayments ?? []),
}

export const offerApi = {
  getOffers: () => http.get<{ offers: Offer[] }>('/offers').then((r) => r?.offers ?? []),

  /** Unlike the others this returns a SINGLE landing plus the campaign's post key. */
  getLandingByCampaignId: (campaignId: number) =>
    http.get<{ landing: Landing | null; postKey: string }>(`/campaign/landing/${campaignId}`),

  getLandingsByOfferId: (offerId: number) =>
    http
      .get<{ landings: Landing[] }>(`/landingsByOfferId/${offerId}`)
      .then((r) => r?.landings ?? []),

  /** Top-earning landing pages for the dashboard. Mirrors /campaign/topEarnings — needs a matching Portal.Api endpoint. */
  getTopLandingEarnings: (amount: number) =>
    http.get<TopLandingEarnings>(`/landing/topEarnings/${amount}`),
}

export const postbackApi = {
  getBySourceId: () =>
    http.get<{ postbacks: Postback[] }>('/postback').then((r) => r?.postbacks ?? []),

  getByCampaignId: (campaignId: number) =>
    http
      .get<{ postbacks: Postback[] }>('/postback', { campaignId })
      .then((r) => r?.postbacks ?? []),

  update: (request: UpdatePostbackRequest) => http.put<unknown>('/postback', request),

  clear: (request: { campId?: number | null; sourceId?: number | null; statusId: number }) =>
    http.del<unknown>('/postback', {
      campId: request.campId ?? undefined,
      sourceId: request.sourceId ?? undefined,
      statusId: request.statusId,
    }),
}

function usDate(date: Date): string {
  return date.toLocaleString('en-US')
}
