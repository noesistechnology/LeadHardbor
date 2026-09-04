import { configApi } from './api'
import { EnvironmentNames } from './models'

/**
 * Public browser configuration: the reCAPTCHA site key and the social sign-in
 * client ids. None of these are secrets — they ship to the browser by design.
 *
 * Which set applies is decided by the API, not by the build: one static export is
 * deployed to staging and to production unchanged, and `/environment` tells it at
 * runtime which host it landed on.
 */
export interface AppEnvironment {
  production: boolean
  envName: string
  recaptcha: { siteKey: string }
  externalLogin: {
    google: { clientId: string }
    facebook: { appId: string }
    microsoft: { clientId: string }
  }
}

/*
 * NEXT_PUBLIC_* values are inlined at build time, so a deployment overrides these
 * by rebuilding, not by restarting. The literals below are the defaults that keep
 * a checkout working with no .env at all; see .env.example.
 */
const RECAPTCHA_SITE_KEY =
  process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY ?? '6LegjDUiAAAAAG8LGpTZ11GL_-IpklRxn1VNOY4X'

const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ??
  '111149909437-tkpstharvpp8qqk35t1keognb58sdvig.apps.googleusercontent.com'

const MICROSOFT_CLIENT_ID =
  process.env.NEXT_PUBLIC_MICROSOFT_CLIENT_ID ?? '111145ec-1aeb-48e0-b0ea-05acd0855ae0'

/** Facebook is the one id that genuinely differs per environment. */
const FACEBOOK_APP_ID = process.env.NEXT_PUBLIC_FACEBOOK_APP_ID

function build(envName: string, production: boolean, facebookAppId: string): AppEnvironment {
  return {
    production,
    envName,
    recaptcha: { siteKey: RECAPTCHA_SITE_KEY },
    externalLogin: {
      google: { clientId: GOOGLE_CLIENT_ID },
      facebook: { appId: FACEBOOK_APP_ID ?? facebookAppId },
      microsoft: { clientId: MICROSOFT_CLIENT_ID },
    },
  }
}

const development = build('dev', false, '123123123')
const staging = build('staging', true, '5625355847551827')
const production = build('production', true, '111174339858945')

let current: AppEnvironment = development

export function getEnvironment(): AppEnvironment {
  return current
}

/**
 * Resolved once before the app renders. A failure here must not block the UI —
 * the dev settings are a safe fallback and only affect reCAPTCHA/social keys.
 */
export async function loadEnvironment(): Promise<AppEnvironment> {
  try {
    const { environmentName } = await configApi.getEnvironment()
    if (environmentName === EnvironmentNames.Staging) current = staging
    else if (environmentName === EnvironmentNames.Production) current = production
    else current = development
  } catch {
    current = development
  }
  return current
}
