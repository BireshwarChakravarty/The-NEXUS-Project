# NEXUS platform (Phase 1 MVP)

An AI-native workspace for commercial real estate tenant-rep brokers. It covers the deal pipeline, market surveys with a white-label client portal, lease proposal comparisons and AI lease abstraction. Research, design decisions and next steps are in [`../docs/RESEARCH.md`](../docs/RESEARCH.md).

## Run it locally

Requires Node 20.9+.

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:3000 and create a workspace. With no `DATABASE_URL`, data goes to an embedded Postgres (PGlite) in `.data/pglite`, with nothing else to install. Migrations run automatically.

### Turn on the Claude features

The pipeline, surveys, client portal and financial modeler work without Claude. Lease abstraction, survey commentary, comparison narratives and the deal copilot need an Anthropic API key on the server:

```bash
cp .env.example .env.local
```

Then set `ANTHROPIC_API_KEY` in `.env.local` (get a key from the Claude Console) and restart. To demo the AI screens with no key, set `NEXUS_AI_FAKE=1`. You get placeholder output labelled "[Test mode]".

## Configuration

| Variable | Purpose |
|---|---|
| `ANTHROPIC_API_KEY` | Enables the Claude features |
| `NEXUS_AI_MODEL` | Model override (default `claude-opus-5-5`) |
| `NEXUS_AI_FAKE` | `1` = deterministic placeholder AI output, no API calls |
| `DATABASE_URL` | Postgres connection string. If unset, embedded PGlite is used |
| `PGLITE_DIR` | PGlite location (default `.data/pglite`; `memory://` for throwaway) |
| `NEXUS_PUBLIC_URL` | Base URL used in client share links (default: the request's host) |
| `NEXUS_INSECURE_COOKIES` | `1` allows session cookies over plain http in production mode (local testing only) |

## Tests

```bash
npm test
```

Unit and integration tests: the lease engine against the CCIM reference, the CSV parser, the data layer on in-memory Postgres (including tenant isolation), and the Claude client with the API stubbed.

```bash
npm run build && npm run e2e
```

End-to-end Playwright tests run against the production build with an in-memory DB and test-mode AI.

```bash
npm run typecheck && npm run lint
```

## Deploying

Any Node host works: Vercel, Render, Fly or a container. Set `DATABASE_URL` to a managed Postgres (Neon, Supabase, RDS) and `ANTHROPIC_API_KEY`. Migrations in `drizzle/` apply on first request. After changing `src/db/schema.ts`, run `npm run db:generate` to add a migration. Lease abstraction can take a few minutes on long leases, so the route allows up to 300 s; make sure your host's function timeout allows it.

### Netlify + Neon

`netlify.toml` in this folder holds the build settings.

1. In Neon, create a project and copy the **pooled** connection string (it contains `-pooler` and ends with `?sslmode=require`).
2. In Netlify, choose **Add new project → Import an existing project**, pick this repository, and set **Base directory** to `platform`. Leave the build command and publish directory as `netlify.toml` sets them.
3. Before the first deploy, add environment variables: `DATABASE_URL` (the Neon string) and `ANTHROPIC_API_KEY`. Mark both as secret.
4. Deploy. The first request creates the tables.

Netlify serverless limits apply. Very large lease PDF uploads and the longest AI lease abstractions can exceed the request size and time limits on Netlify's plans. If they do, host the app on a long-running Node server instead.

## Layout

```
src/
  app/                 routes (App Router)
    (auth)/            login, signup
    (app)/             signed-in workspace: dashboard, deals, contacts, properties,
                       surveys, analyses, leases, settings
    s/[token]/         public, white-labelled client survey
    actions/           server actions (form handlers)
    api/leases/…/file  authenticated PDF download
  db/                  Drizzle schema + connection (Postgres or PGlite)
  lib/
    auth/              sessions, passwords, roles
    dal/               data access: every function is scoped to the caller's org
    finance/           lease comparison engine (pure, tested)
    ai/                Claude client, prompts, output schemas, test-mode fakes
  components/          shared UI
e2e/                   Playwright tests
drizzle/               SQL migrations
```
