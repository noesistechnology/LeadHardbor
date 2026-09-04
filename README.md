# Portal — front-end

The publisher-facing front-end of Portal, built with Next.js (App Router) and TypeScript.

## What this is

A **static export**. `next build` produces plain HTML/CSS/JS in `out/`; there is no Node
process in production. Those files are served by the ASP.NET back-end (`Portal.Api`)
from its `wwwroot`.

There are no UI or data-fetching libraries. The only runtime dependencies are
`next`, `react` and `react-dom`. Everything else is local:

| Concern                 | Implementation                                     |
| ----------------------- | -------------------------------------------------- |
| Components              | `src/components/ui.tsx` + CSS Modules              |
| Tables (sort, paging)   | `src/components/Table.tsx`                         |
| Data fetching / caching | `src/lib/useQuery.ts`                              |
| HTTP                    | `fetch`, wrapped in `src/lib/http.ts`              |
| Charts                  | hand-drawn SVG, `src/components/EarningsChart.tsx` |
| Dates / numbers         | `Intl`, via `src/lib/format.ts`                    |

## It does not run on its own

Every request goes to the back-end using a **relative** path (`/user/account/signin`,
`/publisher/statistics`, …). That means the app expects to be served from the same
origin as the API. Open it without a back-end and the pages render, but nothing loads
and signing in fails.

## Demo mode (no back-end)

Demo mode is **on by default**: the app serves itself from canned data in
`src/lib/mock.ts` and no request reaches the network. That is what makes a Vercel
deployment of this repository usable while there is no public API.

Sign in with **Test@Publisher.com** / **Test@Publisher.com0**. Any other credentials
are rejected the same way the real API rejects them.

Nothing on screen marks the site as a demo — that was removed deliberately, so the
preview looks like the real product. Writes (creating a campaign, saving settings,
editing a postback) are still refused rather than pretended, and Google sign-in says
it is unavailable instead of faking a session.

**Turn it off** once a real API is reachable — otherwise the app keeps showing
invented data instead of talking to it:

```bash
NEXT_PUBLIC_MOCK_API=0 npm run build
```

On Vercel that is an environment variable, and the project must be redeployed after
changing it: the value is baked in at build time, not read at runtime.

## Local development

```bash
npm install
npm run dev          # http://localhost:3000 — demo mode, no back end needed
```

`npm run dev` needs nothing but Node. It runs against the canned data in
`src/lib/mock.ts`, which is what you want for front-end work.

To work against a real Portal.Api, use the second script:

```bash
npm run dev:api      # https://localhost:44496
```

That one serves over HTTPS on purpose: the auth cookie is issued with
`SameSite=None`, which browsers only accept together with `Secure`. It reuses the
ASP.NET development certificate from `~/.aspnet/https/`, so it only works on a
machine that runs the back end.

API calls are proxied to `http://localhost:5286` (see `rewrites` in `next.config.ts`).
Override with `API_URL` if the back-end listens elsewhere:

```bash
API_URL=http://localhost:5000 npm run dev:api
```

The proxy targets plain HTTP because Node rejects the self-signed ASP.NET development
certificate; the browser still talks HTTPS to the dev server, which is what the cookie
needs. The proxy is registered only when `NODE_ENV` is `development` — declaring
`rewrites` at all in a production build makes Next warn on every build and writes the
rules into `routes-manifest.json`, where a host would try to honour them.

## Build and checks

```bash
npm run build        # writes out/
npm run preview      # serves out/ on http://localhost:3000, as the real host would

npm run check        # typecheck + lint + format check, in that order
npm run typecheck    # tsc --noEmit
npm run lint         # oxlint
npm run format       # prettier --write .
```

There is no `start` script: a static export has no server of its own. In production
`out/` is copied into Portal.Api's `wwwroot`; `npm run preview` is the local stand-in.

### Why oxlint and not ESLint

`eslint-config-next` depends on `typescript-eslint`, which declares a peer range of
`typescript >=4.8.4 <6.1.0` and refuses to load at all against the TypeScript 7 this
project builds on. oxlint parses TypeScript itself, has the Next and React Hooks rules
built in, and has no opinion about the compiler version. Swap back once
typescript-eslint supports TS 7.

Eleven warnings are open on purpose (`react/set-state-in-effect` and `react/refs`).
They mark props-into-state effects and the latest-ref idiom in `useQuery` — real debt,
not false positives, but each one needs a behavioural change rather than a rename.

### Configuration

Copy `.env.example` to `.env.local`. Every value there is `NEXT_PUBLIC_*` or build-time
only, so changing one requires a rebuild — nothing is read at runtime.

## Hosting requirements

1. **Same origin as the API.** Relative paths go wherever the page came from; hosting
   the export separately breaks every request.
2. **HTTPS.** Without it the browser drops the `SameSite=None` auth cookie, and every
   call after a "successful" sign-in returns 401.
3. **Directory index resolution.** Routes export with a trailing slash, so the server
   must map `/login/` to `/login/index.html` (ASP.NET: `UseDefaultFiles()`).
4. **Google sign-in** requires the origin to be an authorised JavaScript origin on the
   OAuth client.

## Notes

- Authentication is a server-issued HttpOnly cookie. The `lgns` cookie this app sets is
  only a client-side marker used for routing — it is not security. The API rejects
  unauthenticated requests on its own, and a 401 clears the marker.
- Campaign detail and edit take the id as a query parameter (`/campaign/?id=5`) rather
  than a path segment: a static export cannot generate routes for ids unknown at build
  time.
- `AGENTS.md` and `CLAUDE.md` are generated by `next dev`, not written by hand.
