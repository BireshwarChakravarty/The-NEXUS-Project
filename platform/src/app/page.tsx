import Link from "next/link";
import type { ReactNode } from "react";
import { getCurrentUser } from "@/lib/auth/session";
import { Arrow, Wordmark } from "@/components/brand";
import { AbstractVisual, EconomicsVisual, HeroVisual, PipelineVisual, PortalVisual } from "@/components/marketing-visuals";

const NAV = [
  ["Platform", "#platform"],
  ["Client portal", "#portal"],
  ["Lease economics", "#economics"],
  ["AI", "#ai"],
];

function Chapter({
  id,
  n,
  kicker,
  title,
  body,
  points,
  visual,
  flip = false,
}: {
  id?: string;
  n: string;
  kicker: string;
  title: ReactNode;
  body: ReactNode;
  points: string[];
  visual: ReactNode;
  flip?: boolean;
}) {
  return (
    <section id={id} className="container-site py-24 md:py-36">
      <div className={`grid items-center gap-14 lg:gap-20 ${flip ? "lg:grid-cols-[1.15fr_1fr]" : "lg:grid-cols-[1fr_1.15fr]"}`}>
        <div className={`reveal ${flip ? "lg:order-2" : ""}`}>
          <p className="flex items-center gap-4">
            <span className="kicker-num">{n}</span>
            <span className="h-px w-10 bg-white/20" />
            <span className="eyebrow">{kicker}</span>
          </p>
          <h2 className="h-display mt-7 text-[2.9rem] md:text-[4rem]">{title}</h2>
          <p className="lede mt-6 max-w-xl">{body}</p>
          <ul className="mt-10 max-w-xl border-t border-line">
            {points.map((p) => (
              <li key={p} className="flex gap-4 border-b border-line py-4 text-[0.95rem] text-muted">
                <span className="mt-[0.6rem] size-1.5 shrink-0 rounded-full bg-lime" />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div className={`reveal ${flip ? "lg:order-1" : ""}`}>{visual}</div>
      </div>
    </section>
  );
}

export default async function Home() {
  const user = await getCurrentUser();

  return (
    <div className="overflow-x-clip">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <header className="site-header">
        <div className="container-site flex h-[72px] items-center gap-10">
          <Wordmark className="text-[1.75rem]" />
          <nav className="hidden flex-1 justify-center gap-9 md:flex" aria-label="Sections">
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
                  Get started <Arrow />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* ── Hero ───────────────────────────────────────────────────────── */}
        <section className="container-site relative pt-20 pb-28 md:pt-32 md:pb-40">
          <div className="mx-auto max-w-5xl text-center">
            <p className="eyebrow rise inline-flex items-center gap-3 rounded-full border border-line bg-white/[0.03] px-4 py-2">
              <span className="dot text-lime shadow-[0_0_10px_rgba(168,255,0,.9)]" />
              <span className="hidden sm:inline">The operating system for tenant-rep brokers</span>
              <span className="sm:hidden">For tenant-rep brokers</span>
            </p>
            <h1 className="h-display rise d1 mt-10 text-[3.4rem] leading-[0.95] sm:text-[4.6rem] md:text-[6.4rem] lg:text-[7.6rem]">
              Tenant rep,
              <br />
              <em>finally connected.</em>
            </h1>
            <p className="lede rise d2 mx-auto mt-9 max-w-2xl">
              NEXUS brings your pipeline, branded market surveys, lease economics and AI lease abstraction into one
              place, so you spend less time assembling decks and more time advising clients.
            </p>
            <div className="rise d3 mt-11 flex flex-wrap justify-center gap-3">
              <Link href={user ? "/dashboard" : "/signup"} className="btn btn-primary btn-lg">
                {user ? "Open your workspace" : "Start your workspace"} <Arrow />
              </Link>
              <a href="#platform" className="btn btn-lg">
                See how it works
              </a>
            </div>
          </div>
          <div className="rise d5 mx-auto mt-24 max-w-[1080px] md:mt-28">
            <HeroVisual />
          </div>
        </section>

        {/* ── The problem ────────────────────────────────────────────────── */}
        <section className="border-y border-line bg-white/[0.012]">
          <div className="container-site py-28 md:py-40">
            <p className="eyebrow reveal mb-10">The problem</p>
            <p className="h-display reveal max-w-[1100px] text-[2.3rem] leading-[1.12] md:text-[3.6rem]">
              Today one tenant requirement lives in four places:{" "}
              <span className="strike">a survey tool</span>, <span className="strike">a mapping app</span>,{" "}
              <span className="strike">a CRM</span> and <span className="strike">a spreadsheet</span> nobody trusts.{" "}
              <span className="text-muted">NEXUS is</span> <em>one place.</em>
            </p>
          </div>
        </section>

        <div id="platform" />
        <Chapter
          n="01"
          kicker="Pipeline"
          title={
            <>
              Every requirement, <em>from first call to signature.</em>
            </>
          }
          body="Capture the brief once: size, budget, submarkets, move date. Every tour, proposal and client reaction then lands on the same deal record."
          points={[
            "A board from prospect to closed, one card per requirement",
            "Deals quiet for 14 days are flagged before clients notice",
            "Activity history your whole team can pick up",
          ]}
          visual={<PipelineVisual />}
        />

        <Chapter
          id="portal"
          n="02"
          kicker="White-label client portal"
          flip
          title={
            <>
              Surveys your clients <em>actually answer.</em>
            </>
          }
          body="Publish a market survey under your brokerage's name, colours and logo. Clients shortlist, pass or comment on each option from a private link, and their response appears on the deal immediately."
          points={[
            "Your brand only, with no NEXUS badge anywhere in front of the client",
            "Claude drafts a crisp headline and commentary for every option",
            "Unpublish or reset the link at any time",
          ]}
          visual={<PortalVisual />}
        />

        <Chapter
          id="economics"
          n="03"
          kicker="Lease economics"
          title={
            <>
              Compare proposals <em>the way CFOs do.</em>
            </>
          }
          body="Model up to six landlord proposals side by side: escalations, free rent, TI against fit-out, NNN or full-service with expense stops. NEXUS ranks them by net present cost and net effective rent, live as you type."
          points={[
            "CCIM comparative lease method, annual or monthly discounting",
            "Year-by-year cash flows you can print straight into a client deck",
            "Claude explains the result in plain English for the client",
          ]}
          visual={<EconomicsVisual />}
        />

        <Chapter
          id="ai"
          n="04"
          kicker="AI lease abstraction"
          flip
          title={
            <>
              A 40-page lease, <em>abstracted in minutes.</em>
            </>
          }
          body="Upload the PDF and Claude reads every page, including tables and exhibits. Each key term comes back with the page it came from, and the risks are flagged for review."
          points={[
            "Dates, rent schedule, options, operating expenses, assignment and more",
            "Every term cited to its page, so it can be checked in seconds",
            "Missing terms are marked “not found” instead of guessed",
          ]}
          visual={<AbstractVisual />}
        />

        {/* ── Proof ──────────────────────────────────────────────────────── */}
        <section className="border-y border-line bg-white/[0.012]">
          <div className="container-site py-28 md:py-36">
            <p className="eyebrow reveal">Why it matters</p>
            <h2 className="h-display reveal mt-7 max-w-3xl text-[2.6rem] md:text-[3.6rem]">
              The hours brokers spend <em>assembling</em>, given back.
            </h2>
            <div className="mt-16 grid gap-px overflow-hidden rounded-[22px] border border-line bg-white/[0.07] md:grid-cols-3">
              {[
                ["4–8 hrs", "to abstract a single lease by hand", "¹"],
                ["$150–350", "per lease for manual abstraction", "¹"],
                ["$6,594,835", "CCIM reference case, reproduced to the dollar by the NEXUS lease engine", "²"],
              ].map(([v, l, fn]) => (
                <div key={v} className="reveal bg-[#070714] p-8 md:p-10">
                  <p className="h-num text-[3.4rem] text-lime md:text-[4.2rem]">{v}</p>
                  <p className="mt-4 max-w-[260px] text-muted">
                    {l}
                    <sup className="ml-0.5 text-faint">{fn}</sup>
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-6 text-xs leading-relaxed text-faint">
              ¹ Industry estimate citing CBRE research, via{" "}
              <a className="link-quiet" href="https://www.codiste.com/best-ai-tools-commercial-real-estate" target="_blank" rel="noopener noreferrer">
                Codiste
              </a>
              . ² Worked example in the{" "}
              <a
                className="link-quiet"
                href="https://open-exam-prep.com/study-guides/ccim/ch10-expense-stops-comparative/comparative-lease-analysis"
                target="_blank"
                rel="noopener noreferrer"
              >
                CCIM comparative lease analysis study guide
              </a>
              ; verified in NEXUS&apos;s automated tests.
            </p>
          </div>
        </section>

        {/* ── Principles ─────────────────────────────────────────────────── */}
        <section className="container-site py-28 md:py-36">
          <div className="grid gap-14 lg:grid-cols-[1fr_1.6fr]">
            <div className="reveal">
              <p className="eyebrow">Principles</p>
              <h2 className="h-display mt-7 text-[2.6rem] md:text-[3.4rem]">
                AI you can put <em>in front of a client.</em>
              </h2>
            </div>
            <div className="grid gap-x-12 sm:grid-cols-2">
              {[
                ["Shows its sources", "Every abstracted term carries its page number, so a broker can check it before a client relies on it."],
                ["Says “not found”", "When a lease is silent, NEXUS says so. It never fills the gap with a plausible guess."],
                ["Keeps a record", "Every AI run is logged with model, time and cost, visible to the brokerage's admins."],
                ["Stays yours", "Each brokerage's deals, clients and leases are walled off from every other workspace."],
              ].map(([t, d], i) => (
                <div key={t} className="reveal border-t border-line py-8">
                  <p className="kicker-num">{String(i + 1).padStart(2, "0")}</p>
                  <p className="mt-4 font-serif text-[1.65rem] leading-tight">{t}</p>
                  <p className="mt-3 leading-relaxed text-muted">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── How it works ───────────────────────────────────────────────── */}
        <section className="border-t border-line">
          <div className="container-site py-28 md:py-36">
            <p className="eyebrow reveal text-center">Day one</p>
            <h2 className="h-display reveal mx-auto mt-7 max-w-3xl text-center text-[2.6rem] md:text-[3.6rem]">
              Up and running <em>before your next tour.</em>
            </h2>
            <ol className="mt-20 grid gap-10 md:grid-cols-3 md:gap-8">
              {[
                ["Bring your listings", "Import any CSV export of availabilities. NEXUS maps the columns for you."],
                ["Publish a survey", "Pick options for the deal, let Claude draft the commentary, share your branded link."],
                ["Close with confidence", "Compare the proposals that come back and abstract the lease before signing."],
              ].map(([t, d], i) => (
                <li key={t} className="reveal relative">
                  <div className="flex items-center gap-4">
                    <span className="grid size-11 place-items-center rounded-full border border-lime/40 font-mono text-xs text-lime">
                      {i + 1}
                    </span>
                    {i < 2 ? <span className="hidden h-px flex-1 bg-gradient-to-r from-white/20 to-transparent md:block" /> : null}
                  </div>
                  <p className="mt-7 font-serif text-[1.75rem] leading-tight">{t}</p>
                  <p className="mt-3 max-w-sm leading-relaxed text-muted">{d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ── CTA ────────────────────────────────────────────────────────── */}
        <section className="container-site pb-28 md:pb-36">
          <div className="reveal relative overflow-hidden rounded-[32px] border border-line bg-gradient-to-b from-white/[0.05] to-white/[0.01] px-6 py-24 text-center md:py-32">
            <div className="glow top-[-40%] left-1/2 h-[480px] w-[70%] -translate-x-1/2 opacity-50" />
            <p className="eyebrow relative">Your brokerage, elevated</p>
            <h2 className="h-display relative mx-auto mt-8 max-w-4xl text-[3rem] leading-[0.98] md:text-[5.6rem]">
              Advise more.
              <br />
              <em>Assemble less.</em>
            </h2>
            <div className="relative mt-12 flex flex-wrap justify-center gap-3">
              <Link href={user ? "/dashboard" : "/signup"} className="btn btn-primary btn-lg">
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

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <footer className="border-t border-line">
        <div className="container-site grid gap-12 py-16 md:grid-cols-[1.6fr_1fr_1fr]">
          <div>
            <Wordmark className="text-[2.2rem]" />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted">
              Commercial real estate intelligence for tenant-rep brokers. Pipeline, surveys, lease economics and AI
              abstraction in one place.
            </p>
          </div>
          <div>
            <p className="kicker-num">PLATFORM</p>
            <ul className="mt-5 space-y-3 text-sm text-muted">
              {NAV.map(([label, href]) => (
                <li key={href}>
                  <a href={href} className="link-quiet hover:text-text">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="kicker-num">ACCOUNT</p>
            <ul className="mt-5 space-y-3 text-sm text-muted">
              <li>
                <Link href="/signup" className="link-quiet hover:text-text">
                  Create a workspace
                </Link>
              </li>
              <li>
                <Link href="/login" className="link-quiet hover:text-text">
                  Sign in
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-line">
          <div className="container-site flex flex-wrap justify-between gap-3 py-6 text-xs text-faint">
            <p>© {new Date().getFullYear()} NEXUS</p>
            <p>Lease analysis follows the CCIM comparative method · AI by Claude</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
