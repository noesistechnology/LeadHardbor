import type { NextConfig } from 'next'

// Paths that belong to Portal.Api. In development the Next server proxies them;
// in production the same ASP.NET host serves both the static export and the API,
// so no proxying is involved at all.
//
// These are PREFIXES, so they must stay narrow enough not to swallow a page route:
//   /campaigns/*  (API) vs /campaigns  (page)
//   /campaign/*   (API) vs /campaign   (page)
//   /payment/*    (API) vs /payments   (page)
const apiPaths = [
  '/environment',
  '/offers',
  '/landingsByCampaignId',
  '/landingsByOfferId',
  '/landing/topEarnings',
  '/postback',
  '/metrics',
  '/api/campaign',
  '/campaigns/all',
  '/campaigns/allWithOffer',
  '/campaign/channels',
  '/campaign/check',
  '/campaign/create',
  '/campaign/update',
  '/campaign/statistics',
  '/campaign/topEarnings',
  '/campaign/landing',
  '/marketing/getMarketingMethods',
  '/publisher/getInstantMessageTypes',
  '/publisher/statistics',
  '/publisher/getEarnings',
  '/source/payments',
  '/payment',
  '/user',
  '/_configuration',
  '/.well-known',
  '/Identity',
  '/connect',
]

// Plain HTTP on purpose: Node refuses the ASP.NET dev certificate (a self-signed
// leaf, not a CA), so proxying over HTTPS fails with DEPTH_ZERO_SELF_SIGNED_CERT.
// The browser still talks HTTPS to this dev server, which is what the Secure
// cookie needs; only this hop is plain.
const apiTarget = process.env.API_URL ?? 'http://localhost:5286'

const isDev = process.env.NODE_ENV === 'development'

// Two entries per path: the bare endpoint (/environment) and anything below it
// (/campaign/statistics/5). A single ':path*' rule would not match the bare form.
const apiRewrites = apiPaths.flatMap((path) => [
  { source: path, destination: `${apiTarget}${path}` },
  { source: `${path}/:path*`, destination: `${apiTarget}${path}/:path*` },
])

const nextConfig: NextConfig = {
  // The app ships as plain files served by Portal.Api from wwwroot — no Node
  // process in production. This is why there are no server components or
  // route handlers anywhere in the app.
  output: 'export',

  // Each route exports to <route>/index.html. The trailing slash makes ASP.NET's
  // default-files middleware resolve /login/ to /login/index.html, which is what
  // keeps deep links working without any server-side routing.
  trailingSlash: true,

  // …but that redirect must not apply to the API. Without this the dev server
  // answers /environment with a 308 to /environment/, and the rewrite then asks
  // Portal.Api for a path it does not serve.
  skipTrailingSlashRedirect: true,

  // next/image needs a server to optimise; static export cannot provide one.
  images: { unoptimized: true },

  typedRoutes: true,

  // The proxy is a development-only convenience, and `rewrites` is spelled at all
  // only when it is actually in use. Declaring it unconditionally — even as a
  // function returning [] — makes every production build print "rewrites will not
  // work with output: export", and writes the rules into routes-manifest.json,
  // where Vercel honours them and every API path resolves to localhost.
  ...(isDev ? { rewrites: async () => apiRewrites } : {}),
}

export default nextConfig
