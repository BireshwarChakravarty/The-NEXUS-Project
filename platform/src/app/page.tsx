import Link from "next/link";
import type { ReactNode } from "react";
import { getCurrentUser } from "@/lib/auth/session";
import { Arrow, Check, Wordmark } from "@/components/brand";
import {
  AbstractVisual,
  AuditVisual,
  EconomicsVisual,
  HeroProduct,
  ImportVisual,
  PipelineVisual,
  SurveyCard,
} from "@/components/marketing-visuals";

const NAV = [
  ["Product", "#product"],
  ["Client portal", "#portal"],
  ["Lease analysis", "#analysis"],
  ["AI", "#ai"],
  ["Security", "#security"],
];

function Icon({ d }: { d: string }) {
  return (
    <span className="grid size-9 place-items-center rounded-[10px] border border-line bg-white shadow-[var(--shadow-sm)]">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={d} />
      </svg>
    </span>
  );
}

function SectionHead({ eyebrow, title, body, center = false }: { eyebrow: string; title: ReactNode; body?: string; center?: boolean }) {
  return (
    <div className={`reveal max-w-3xl ${center ? "mx-auto text-center" : ""}`}>
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="h-display mt-3 text-[2.1rem] md:text-[2.9rem]">{title}</h2>
      {body ? <p className={`lede mt-4 max-w-2xl ${center ? "mx-auto" : ""}`}>{body}</p> : null}
    </div>
  );
}

function DeepDive({
  id,
  eyebrow,
  title,
  body,
  points,
  visual,
  flip = false,
}: {
  id: string;
  eyebrow: string;
  title: ReactNode;
  body: string;
  points: string[];
  visual: ReactNode;
  flip?: boolean;
}) {
  return (
    <section id={id} className="container-site py-16 md:py-24">
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className={`reveal ${flip ? "lg:order-2" : ""}`}>
          <p className="eyebrow">{eyebrow}</p>
          <h2 className="h-display mt-3 text-[2rem] md:text-[2.6rem]">{title}</h2>
          <p className="lede mt-4 max-w-xl">{body}</p>
          <ul className="mt-7 space-y-3">
            {points.map((p) => (
              <li key={p} className="flex items-start gap-2.5 text-[0.95rem]">
                <Check className="mt-0.5 shrink-0 text-accent" />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div className={`reveal canvas-dots rounded-[20px] border border-line p-6 md:p-10 ${flip ? "lg:order-1" : ""}`}>{visual}</div>
      </div>
    </section>
  );
}

export default async function Home() {
  const user = await getCurrentUser();
  const primaryHref = user ? "/dashboard" : "/signup";

  return (
    <div className="overflow-x-clip bg-white">
      <a href="#ai" className="block bg-ink py-2 text-center text-[13px] text-white/85 transition-colors hover:text-white">
        <span className="mr-2 rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-medium text-white">New</span>
        AI lease abstraction with page-level citations <span aria-hidden>→</span>
      </a>

      <header className="site-header">
        <div className="container-site flex h-16 items-center gap-8">
          <Wordmark />
          <nav className="hidden flex-1 gap-1 md:flex" aria-label="Sections">
            {NAV.map(([label, href]) => (
              <a key={href} href={href} className="nav-link">
                {label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2 md:ml-0">
            {user ? (
              <Link href="/dashboard" className="btn btn-primary">
                Open workspace <Arrow />
              </Link>
            ) : (
              <>
                <Link href="/login" className="btn btn-ghost hidden sm:inline-flex">
                  Sign in
                </Link>
                <Link href="/signup" className="btn btn-primary">
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* ── Hero ───────────────────────────────────────────────────────── */}
        <section className="relative">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-[640px]"
            style={{ background: "radial-gradient(60% 70% at 50% 0%, #eef2ff 0%, rgba(255,255,255,0) 70%)" }}
          />
          <div className="container-site relative pt-16 pb-14 text-center md:pt-24 md:pb-16">
            <a
              href="#product"
              className="rise inline-flex items-center gap-2 rounded-full border border-line bg-white py-1 pr-3 pl-1 text-[13px] text-muted shadow-[var(--shadow-sm)] transition-colors hover:border-line-strong"
            >
              <span className="whitespace-nowrap rounded-full bg-accent-soft px-2 py-0.5 text-[12px] font-medium text-accent">For tenant rep</span>
              <span className="whitespace-nowrap">
                <span className="hidden sm:inline">One workspace for every requirement</span>
                <span className="sm:hidden">See the product</span>
              </span>
              <span aria-hidden>→</span>
            </a>
            <h1 className="h-display rise d1 mx-auto mt-7 max-w-4xl text-[2.75rem] leading-[1.02] sm:text-[3.6rem] md:text-[4.5rem]">
              The deal platform for tenant-rep brokers
            </h1>
            <p className="lede rise d2 mx-auto mt-6 max-w-2xl">
              Run the pipeline, publish branded market surveys, compare lease proposals and abstract leases with AI, all
              in one place your whole team works from.
            </p>
            {user ? (
              <div className="rise d3 mt-9 flex justify-center gap-3">
                <Link href="/dashboard" className="btn btn-primary btn-lg">
                  Open your workspace <Arrow />
                </Link>
              </div>
            ) : (
              <form action="/signup" method="get" className="rise d3 mx-auto mt-9 flex max-w-md flex-col gap-2 sm:flex-row">
                <label className="sr-only" htmlFor="hero-email">
                  Work email
                </label>
                <input id="hero-email" name="email" type="email" placeholder="Work email" className="input h-[2.875rem] flex-1" />
                <button type="submit" className="btn btn-primary btn-lg">
                  Get started <Arrow />
                </button>
              </form>
            )}
            <ul className="rise d4 mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[13px] text-muted">
              {["White-label client portal", "CCIM-standard lease math", "AI by Claude"].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <Check className="text-accent" />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="container-site rise d5 relative pb-20 md:pb-28">
            <div className="canvas-dots rounded-[24px] border border-line p-3 sm:p-6 md:p-12">
              <div className="mx-auto max-w-[1000px]">
                <HeroProduct />
              </div>
            </div>
          </div>
        </section>

        {/* ── Replaces ───────────────────────────────────────────────────── */}
        <section className="border-y border-line bg-[#fbfbfc]">
          <div className="container-site flex flex-col items-center gap-5 py-8 md:flex-row md:justify-between">
            <p className="text-sm font-medium">One workspace instead of</p>
            <ul className="flex flex-wrap justify-center gap-x-8 gap-y-2 text-sm text-faint">
              {["Survey software", "Mapping tools", "A generic CRM", "Lease spreadsheets", "Email threads"].map((t) => (
                <li key={t} className="line-through decoration-line-strong">
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── Bento ──────────────────────────────────────────────────────── */}
        <section id="product" className="container-site py-20 md:py-28">
          <SectionHead
            eyebrow="Product"
            title={
              <>
                Everything a tenant-rep deal needs. <em>From first call to signed lease, on one record.</em>
              </>
            }
          />
          <div className="mt-12 grid gap-4 md:grid-cols-6">
            <div className="bento reveal flex flex-col md:col-span-4">
              <div className="p-7 pb-0">
                <h3 className="text-[1.05rem] font-semibold tracking-tight">Pipeline built for requirements</h3>
                <p className="mt-1.5 max-w-md text-[0.95rem] text-muted">
                  Every requirement from prospect to closed. Deals quiet for 14 days are flagged before clients notice.
                </p>
              </div>
              <div className="mt-6 px-7 pb-7">
                <PipelineVisual />
              </div>
            </div>
            <div className="bento reveal flex flex-col md:col-span-2">
              <div className="p-7 pb-0">
                <h3 className="text-[1.05rem] font-semibold tracking-tight">Bring your listings</h3>
                <p className="mt-1.5 text-[0.95rem] text-muted">Import any availability CSV. Columns are mapped for you.</p>
              </div>
              <div className="mt-auto p-7">
                <ImportVisual />
              </div>
            </div>
            <div className="bento reveal flex flex-col md:col-span-2">
              <div className="p-7 pb-0">
                <h3 className="text-[1.05rem] font-semibold tracking-tight">Every AI run on the record</h3>
                <p className="mt-1.5 text-[0.95rem] text-muted">Model, time and outcome logged for your admins.</p>
              </div>
              <div className="mt-auto p-7">
                <AuditVisual />
              </div>
            </div>
            <div className="bento reveal flex flex-col md:col-span-4">
              <div className="grid flex-1 gap-6 p-7 md:grid-cols-[0.9fr_1.1fr]">
                <div>
                  <h3 className="text-[1.05rem] font-semibold tracking-tight">A copilot that writes the update</h3>
                  <p className="mt-1.5 text-[0.95rem] text-muted">
                    Claude reads the requirement, activity and client feedback, then drafts this week&apos;s client email
                    with next steps and risks for you to review.
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-white p-4 text-[12px] shadow-[var(--shadow-sm)]">
                  <p className="text-faint">To: Jane Smith · Globex</p>
                  <p className="mt-1 font-semibold">Weekly update: HQ relocation</p>
                  <p className="mt-2 leading-relaxed text-muted">
                    Hi Jane, great to hear Congress Tower is your front-runner. I&apos;ve asked the landlord for Tuesday
                    tour slots and a revised TI number…
                  </p>
                  <div className="mt-3 flex gap-1.5">
                    <span className="badge badge-green text-[10.5px]">On track</span>
                    <span className="badge text-[10.5px]">2 next steps</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="container-site">
          <div className="rule" />
        </div>

        <DeepDive
          id="portal"
          eyebrow="White-label client portal"
          title={
            <>
              Surveys clients answer. <em>Under your name, not ours.</em>
            </>
          }
          body="Publish a market survey with your brokerage's name, colours and logo. Clients shortlist, pass or comment on each option from a private link, and their response lands on the deal immediately."
          points={[
            "Your brand only, with no Nexus badge in front of the client",
            "Claude drafts a crisp headline and commentary for every option",
            "Private links you can unpublish or reset at any time",
          ]}
          visual={
            <div className="mx-auto max-w-[420px]">
              <SurveyCard />
              <div className="mt-4 flex items-center justify-center gap-2 text-[12px] text-muted">
                Your colours
                {["#0f6b5c", "#2b50d9", "#9a3412", "#0a0c10", "#7c5c2e"].map((c) => (
                  <span key={c} className="size-4 rounded-full ring-2 ring-white" style={{ background: c }} />
                ))}
              </div>
            </div>
          }
        />

        <DeepDive
          id="analysis"
          flip
          eyebrow="Lease analysis"
          title={
            <>
              Compare proposals the way CFOs do. <em>Live, as you type.</em>
            </>
          }
          body="Model up to six landlord proposals side by side, with escalations, free rent, TI against fit-out, and NNN or full-service with expense stops. Nexus ranks them by net present cost and net effective rent."
          points={[
            "CCIM comparative lease method, annual or monthly discounting",
            "Year-by-year cash flows, print-ready for the client deck",
            "A plain-English explanation of the result, drafted by Claude",
          ]}
          visual={
            <div className="mx-auto max-w-[480px]">
              <EconomicsVisual />
            </div>
          }
        />

        <DeepDive
          id="ai"
          eyebrow="AI lease abstraction"
          title={
            <>
              A 40-page lease, abstracted in minutes. <em>Every term cited.</em>
            </>
          }
          body="Upload the PDF and Claude reads every page, including tables and exhibits. Key terms come back with the page they came from, and the risks are flagged for review."
          points={[
            "Dates, rent schedule, options, expenses, assignment and more",
            "Page citations on every term, so it can be checked in seconds",
            "Missing terms are marked “not found” instead of guessed",
          ]}
          visual={
            <div className="mx-auto max-w-[480px]">
              <AbstractVisual />
            </div>
          }
        />

        {/* ── Metrics ────────────────────────────────────────────────────── */}
        <section className="bg-ink text-white">
          <div className="container-site py-20 md:py-24">
            <div className="reveal max-w-2xl">
              <p className="text-[0.8125rem] font-medium text-[#9db0ff]">Why it matters</p>
              <h2 className="h-display mt-3 text-[2.1rem] md:text-[2.75rem]">
                Hours of assembly, <span className="text-white/45">given back to advising.</span>
              </h2>
            </div>
            <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 md:grid-cols-3">
              {[
                ["4–8 hrs", "to abstract a single lease by hand", "¹"],
                ["$150–350", "per lease in manual abstraction cost", "¹"],
                ["$6,594,835", "CCIM reference case, reproduced to the dollar by the Nexus lease engine", "²"],
              ].map(([v, l, fn]) => (
                <div key={v} className="reveal bg-ink p-8">
                  <p className="h-num text-[2.6rem] md:text-[3rem]">{v}</p>
                  <p className="mt-3 max-w-[260px] text-[0.95rem] text-white/60">
                    {l}
                    <sup className="ml-0.5">{fn}</sup>
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-6 text-xs leading-relaxed text-white/40">
              ¹ Industry estimate citing CBRE research, via{" "}
              <a className="underline underline-offset-2 hover:text-white/70" href="https://www.codiste.com/best-ai-tools-commercial-real-estate" target="_blank" rel="noopener noreferrer">
                Codiste
              </a>
              . ² Worked example in the{" "}
              <a
                className="underline underline-offset-2 hover:text-white/70"
                href="https://open-exam-prep.com/study-guides/ccim/ch10-expense-stops-comparative/comparative-lease-analysis"
                target="_blank"
                rel="noopener noreferrer"
              >
                CCIM comparative lease analysis study guide
              </a>
              , verified in Nexus&apos;s automated tests.
            </p>
          </div>
        </section>

        {/* ── Security ───────────────────────────────────────────────────── */}
        <section id="security" className="container-site py-20 md:py-28">
          <SectionHead
            eyebrow="Security & trust"
            title={
              <>
                Built for client confidentiality. <em>AI you can put in front of a client.</em>
              </>
            }
          />
          <div className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6L12 3Z", "Isolated workspaces", "Every query is scoped to your brokerage. Deals, clients and leases are never visible to another firm."],
              ["M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 8 0 0 1 16 0", "Role-based access", "Admins, brokers and read-only viewers. Only admins manage branding and the team."],
              ["M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1", "Private client links", "Surveys are shared by unguessable links that you can unpublish or reset at any time."],
              ["M9 12h6M9 16h6M9 8h2M6 3h9l4 4v14H6z", "Cited, logged AI", "Abstracts cite their pages, say “not found” instead of guessing, and every run is logged."],
            ].map(([d, t, b]) => (
              <div key={t} className="reveal">
                <Icon d={d} />
                <h3 className="mt-5 text-[1rem] font-semibold tracking-tight">{t}</h3>
                <p className="mt-1.5 text-[0.95rem] leading-relaxed text-muted">{b}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── CTA ────────────────────────────────────────────────────────── */}
        <section className="container-site pb-20 md:pb-28">
          <div className="reveal canvas-dots relative overflow-hidden rounded-[24px] border border-line px-6 py-16 text-center md:py-20">
            <h2 className="h-display mx-auto max-w-2xl text-[2.25rem] md:text-[3rem]">
              Run your next deal on Nexus.
            </h2>
            <p className="lede mx-auto mt-4 max-w-lg">Set up your brokerage in minutes. Bring your listings and invite your team.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href={primaryHref} className="btn btn-primary btn-lg">
                {user ? "Open your workspace" : "Create your workspace"} <Arrow />
              </Link>
              {user ? null : (
                <Link href="/login" className="btn btn-lg">
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-[#fbfbfc]">
        <div className="container-site grid gap-10 py-14 md:grid-cols-[2fr_1fr_1fr]">
          <div>
            <Wordmark />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
              The deal platform for commercial real estate tenant-rep brokers.
            </p>
          </div>
          <div>
            <p className="text-sm font-medium">Product</p>
            <ul className="mt-4 space-y-2.5 text-sm text-muted">
              {NAV.map(([label, href]) => (
                <li key={href}>
                  <a href={href} className="hover:text-text">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-sm font-medium">Account</p>
            <ul className="mt-4 space-y-2.5 text-sm text-muted">
              <li>
                <Link href="/signup" className="hover:text-text">
                  Create a workspace
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-text">
                  Sign in
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-line">
          <div className="container-site flex flex-wrap justify-between gap-3 py-5 text-xs text-faint">
            <p>© {new Date().getFullYear()} Nexus</p>
            <p>Lease analysis follows the CCIM comparative method · AI by Claude</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
