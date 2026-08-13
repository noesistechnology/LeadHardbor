import { configApi } from './api'
import { EnvironmentNames } from './models'

// Mirrors ClientApp/src/environments/*. The API tells us which set to use, exactly as
// AppConfigService did from Angular's APP_INITIALIZER.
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

const development: AppEnvironment = {
  production: false,
  envName: 'dev',
  recaptcha: { siteKey: '6LegjDUiAAAAAG8LGpTZ11GL_-IpklRxn1VNOY4X' },
  externalLogin: {
    google: { clientId: '111149909437-tkpstharvpp8qqk35t1keognb58sdvig.apps.googleusercontent.com' },
    facebook: { appId: '123123123' },
    microsoft: { clientId: '111145ec-1aeb-48e0-b0ea-05acd0855ae0' },
  },
}

const staging: AppEnvironment = {
  production: true,
  envName: 'staging',
  recaptcha: { siteKey: '1111ijUiAAAAABjt44Pay2ctTBo0pYQEp3XGUePa' },
  externalLogin: {
    google: { clientId: '111149909437-tkpstharvpp8qqk35t1keognb58sdvig.apps.googleusercontent.com' },
    facebook: { appId: '5625355847551827' },
    microsoft: { clientId: '111145ec-1aeb-48e0-b0ea-05acd0855ae0' },
  },
}

const production: AppEnvironment = {
  production: true,
  envName: 'production',
  recaptcha: { siteKey: '6LegjDUiAAAAAG8LGpTZ11GL_-IpklRxn1VNOY4X' },
  externalLogin: {
    google: { clientId: '111149909437-tkpstharvpp8qqk35t1keognb58sdvig.apps.googleusercontent.com' },
    facebook: { appId: '111174339858945' },
    microsoft: { clientId: '111145ec-1aeb-48e0-b0ea-05acd0855ae0' },
  },
}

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
