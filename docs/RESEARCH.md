# NEXUS: research and build plan

This document records what was researched before building the NEXUS Phase 1 MVP in [`/platform`](../platform), the decisions that came out of it, and what remains. Figures from vendor blogs and sponsored articles are labelled as such; treat them as indicative, not audited.

## 1. What the deck promised

The pitch deck ([`/deck`](../deck/index.html)) proposes an AI-native platform for commercial real estate (CRE) tenant-rep brokers. It would replace a typical stack of a survey/tour tool (AnthemIQ), a mapping tool, a CRM and spreadsheets with one product. Phase 1 covered:

| Deck Phase 1 item | Status in this MVP |
|---|---|
| Deal pipeline / CRM | **Built.** Deals with stages, kanban, requirements, activity log, stalled-deal detection, contacts |
| Digital market surveys | **Built.** Property library (CSV import + manual), surveys, publish/share link |
| White-label client portal | **Built.** Per-brokerage name, colours and logo; tokenised client link with no NEXUS branding; clients shortlist, pass and comment |
| Lease financial modeler | **Built.** CCIM-method comparison: NPC, NER, free rent, TI, NNN/FSG, escalations; verified against a published worked example |
| AI lease abstraction | **Built.** PDF upload → Claude reads the whole PDF → structured abstract with page citations and risk flags |
| AI copilot | **Built (narrow).** Weekly client update drafts from deal activity, AI survey commentary, plain-English explanations of lease comparisons |
| Maps / geospatial | **Not yet.** Lat/long are stored and "View on map" links out; an embedded map is next |
| Email/calendar sync, mobile app, MLS/CoStar feeds | **Not yet.** See §7 |

## 2. Market and competitors

### AnthemIQ (the incumbent the deck positions against)
- Plans are priced **per user per month**: Base **$29**, Growth **$79** (adds custom logo/branding), Pro **$129** (adds "Unlimited AI Doc Assist Runs For Lease Contracts", labelled beta), plus Enterprise. Source: [AnthemIQ pricing](https://www.anthemiq.com/plans-pricing).
- **The deck's claim that AnthemIQ has "zero native AI" is out of date.** Its Pro tier now sells AI lease-document runs. NEXUS has to differentiate on depth and integration, not on AI versus no AI.
- AnthemIQ raised a **$10M Series A** led by Staubach Capital ([Built In Austin](https://www.builtinaustin.com/articles/anthemiq-raises-10m-series-a-austin-hiring); [CB Insights](https://www.cbinsights.com/company/anthemiq)). A *sponsored* Bisnow article says about **4,500 brokers** use it ([Bisnow, sponsored](https://www.bisnow.com/studio-b/national/technology/how-one-cre-broker-created-a-software-platform-to-digitize-the-sector-110137)).
- AnthemIQ sells digital surveys on speed to close ([AnthemIQ blog](https://www.anthemiq.com/tenant-rep-blog/digital-market-surveys-faster-deal-closes)). This confirms the survey → client feedback loop is the core workflow to get right first.

### Mapping and CRM tools
- Searches found no product called **"SiteMap CRE"**. Before the deck is shown again, confirm which tool the client actually uses. Comparable tools: DealNav, a map-first deal tool ([G2](https://www.g2.com/products/dealnav/reviews), [GetApp](https://www.getapp.com/all-software/a/dealnav/)); LightBox ClientLook, a CRE CRM ([LightBox](https://lightboxre.com/product/clientlook/)); Buildout; and AscendixRE.

### AI lease abstraction is already a crowded category
- Named vendors include Prophia, LeaseLens (≈$25/lease) and Elysium (≈$5–20/lease) ([Codiste](https://www.codiste.com/best-ai-tools-commercial-real-estate), [AI Tools Bakery](https://aitoolsbakery.com/blog/best-ai-tools-for-commercial-real-estate/)).
- VTS launched AI lease abstraction on April 1, 2026 ([Perspective](https://s.getperspective.ai/blog/ai-in-commercial-real-estate-2026-use-cases-for-brokers-owners-and-property-managers)). JLL reportedly uses Cadastral, which Legora later acquired ([Blits](https://www.blits.ai/ai-use-cases/lease-abstraction)).
- Manual abstraction is quoted at **4–8 hours and $150–350 per lease**, and vendors claim **90–99% AI accuracy** ([Codiste](https://www.codiste.com/best-ai-tools-commercial-real-estate), [Fast.io](https://fast.io/resources/ai-in-commercial-real-estate/)). These are vendor/consultant figures.
- **Implication:** abstraction alone is a commodity. The NEXUS advantage is that the abstract, the deal, the survey and the financial comparison live in one record. Every AI output is reviewable, cites its source pages and is logged.

## 3. The financial method (and an erratum in the reference)

Tenant-side proposals are compared with the standard **CCIM comparative lease analysis** ([Open Exam Prep, CCIM §10.3](https://open-exam-prep.com/study-guides/ccim/ch10-expense-stops-comparative/comparative-lease-analysis); also see the [CoStar Lease Analysis FAQ](https://property.costar.com/LeaseDcf/Help/Default/Lease_Analysis_FAQs/Lease_Analysis_FAQs.htm) and [Colliers](https://knowledge-leader.colliers.com/coy-davidson/financial-analysis-as-a-lease-negotiation-tool/)):

```
Up-front outlay (t=0) = max(0, fit-out − TI allowance) × RSF + other up-front costs
Net present cost      = outlay + Σ_t  outflow_t / (1+k)^t       (k = tenant's cost of capital)
Net effective rent    = NPC / annuity factor(k, term)             (level rent with the same PV)
```

- **Outflows** = base rent after free rent + the tenant's share of opex. Under NNN the tenant pays all opex. Under FSG the tenant pays only opex above the expense stop.
- **Free rent** can be *gross* (rent and opex abated) or *net* (base rent only).
- **Escalations** and opex growth can be a % or a fixed $/RSF per year.
- **Discounting** defaults to annual year-end, as in CCIM. A monthly option is available for brokers who model that way.

**Verification.** The engine ([`lease-model.ts`](../platform/src/lib/finance/lease-model.ts)) reproduces the reference's Proposal A exactly: **NPC $6,594,835**. The reference prints **$6,999,310** for Proposal B, but its own annual rows add up to **$6,799,310**. The printed total is off by exactly $200,000. The tests pin the row sum and document the erratum ([`lease-model.test.ts`](../platform/src/lib/finance/lease-model.test.ts)). Either way the conclusion holds: A is cheaper.

## 4. Claude API design

The AI features use the official TypeScript SDK (`@anthropic-ai/sdk`). Every Claude call goes through one function, `runStructured` in [`src/lib/ai/client.ts`](../platform/src/lib/ai/client.ts), which works as follows.

- **Model.** Defaults to `claude-opus-5-5`, overridable with `NEXUS_AI_MODEL`. The deck named `claude-sonnet-4-20250514` / `claude-opus-4`, which are now older generations.
- **Structured outputs.** Calls use `client.beta.messages.parse` with a Zod schema (`betaZodOutputFormat`), so every response is schema-validated JSON. There is no regex parsing of prose.
- **Effort per task.** Lease abstraction runs at `high` (16k max tokens, long legal PDFs); copilot updates and narratives at `medium`; survey commentary at `low`.
- **Reliability.**
  - Server-side fallback is enabled (`fallbacks: "default"`), so an overloaded model fails over instead of erroring.
  - Refusals and `max_tokens` truncation become typed errors with user-facing messages.
  - API errors map to clear messages: auth, rate limit, overloaded, too large.
- **Prompt-injection hygiene.** Lease PDFs, client comments and broker notes are passed as *data*. The system prompts tell the model to ignore any instructions inside them.
- **PDFs.** PDFs are sent to Claude whole, as a base64 `document` block, so the model sees the actual pages, tables and exhibits. The abstract cites page numbers for every key term and lists risk flags and "not found" items rather than guessing.
- **Audit.** Every run is logged to `ai_runs` with model, tokens, latency and status. The log is visible in Settings so a brokerage can see what the AI did and what it cost.
- **Test mode.** With `NEXUS_AI_FAKE=1`, deterministic placeholder outputs labelled "[Test mode]" replace API calls. CI and demos need no API key.

## 5. Stack decision

The deck proposed **Next.js + FastAPI (Python) + PostgreSQL + Pinecone**. The MVP uses a single **TypeScript full-stack** app instead:

| Choice | Why |
|---|---|
| **Next.js 16 (App Router, server actions)** | One deployable; server-rendered pages; no separate API service to secure and version in Phase 1 |
| **PostgreSQL via Drizzle ORM** | Typed schema and migrations; runs on any managed Postgres (Neon, Supabase, RDS) |
| **Embedded PGlite when `DATABASE_URL` is unset** | Zero-setup local dev and tests on real Postgres semantics, with no Docker needed |
| **No vector DB yet** | Phase 1 retrieval needs (one lease, one deal) fit in Claude's context window. Pinecone adds cost and a sync problem without improving any Phase 1 feature. Revisit for portfolio-wide search |
| **Custom session auth (scrypt + hashed session tokens)** | Small, auditable, no third-party dependency. Swap for SSO (Okta/Entra) when enterprise customers ask |
| **Zod everywhere** | The same schemas validate forms, API inputs and Claude's structured outputs |

**Multi-tenancy.** Every row carries `org_id`. Every data-access function takes the caller's `{userId, orgId, role}` and filters by it. The tests check that one brokerage cannot read or write another's deals, contacts, properties, surveys, analyses or leases. There are three roles: admin, broker and viewer (read-only).

## 6. How it was verified

- **Unit/integration (Vitest, 28 tests).**
  - The lease engine is checked against the CCIM reference, plus edge cases.
  - The CSV parser is checked against messy broker exports.
  - The data layer is tested on a real in-memory Postgres for accounts, tenant isolation, viewer read-only access, the survey → feedback loop, analyses and documents.
  - Claude request shape, logging and error mapping are tested with the SDK call stubbed.
- **End to end (Playwright, against the production build).** One test walks the whole flow:
  - sign up and set branding;
  - import a CSV, create a deal and log a note;
  - build a survey, add AI commentary and publish it;
  - the client (a separate, signed-out browser) shortlists and comments, and the broker sees it on the deal;
  - draft a copilot update;
  - build and save a lease comparison and generate a narrative;
  - reject a fake PDF, then upload and abstract a real one;
  - check the audit log.

  A second test checks that a different brokerage sees none of it.
- **Not yet verified:** live Claude output quality on real leases. That needs an API key and a set of real leases with hand-made abstracts to grade against. See §7.

## 7. What comes next (in priority order)

1. **Evaluate lease abstraction on real leases.** Collect 20–30 of the client's executed leases, hand-abstract the key terms and measure field-level accuracy before claiming a number to customers.
2. **Hardening for production.**
   - Postgres row-level security as a second tenant-isolation layer.
   - Move lease PDFs from the database to object storage (S3/R2) with signed URLs.
   - Rate limits on login and on the public survey endpoint.
   - Password reset and email verification.
3. **Maps.** An embedded map (Mapbox or Google) on surveys and the property library, plus geocoding on import.
4. **Email.** Send the share link and weekly update from the app, and record the email in the deal history.
5. **Custom domains** for the white-label portal (`surveys.brokerage.com`).
6. **Data feeds.** CoStar / CompStak are licensed and need the client's subscription. AnthemIQ already partners with CompStak ([CompStak](https://compstak.com/blog/anthemiq-partners)).
7. **Portfolio-wide Q&A** over all of a brokerage's leases and deals. This is where a retrieval index earns its place.

## 8. Corrections the deck needs before it is shown again
- "AnthemIQ has zero native AI" is no longer true (§2).
- "SiteMap CRE" could not be found; confirm the name.
- Update the Claude model names (§4).
- Statistics and competitor claims in the deck have no sources; cite them or soften them.
