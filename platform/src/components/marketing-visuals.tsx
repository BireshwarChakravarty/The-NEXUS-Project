/**
 * Product visuals for the marketing site and auth pages, drawn in HTML/CSS so
 * they stay crisp at any size and match the live product's styling. The deal,
 * buildings and figures are the illustrative case used in the end-to-end test.
 */
import { LogoMark } from "./brand";

function Chrome({ url }: { url: string }) {
  return (
    <div className="flex items-center gap-3 border-b border-line bg-[#fbfbfc] px-4 py-2.5">
      <span className="flex gap-1.5">
        <span className="size-2.5 rounded-full bg-[#ff5f57]" />
        <span className="size-2.5 rounded-full bg-[#febc2e]" />
        <span className="size-2.5 rounded-full bg-[#28c840]" />
      </span>
      <span className="mx-auto flex items-center gap-1.5 rounded-md border border-line bg-white px-3 py-1 text-[11px] text-faint">
        <svg width="9" height="10" viewBox="0 0 9 10" fill="none" aria-hidden>
          <rect x=".5" y="4" width="8" height="5.5" rx="1.2" stroke="currentColor" />
          <path d="M2.2 4V2.8a2.3 2.3 0 0 1 4.6 0V4" stroke="currentColor" />
        </svg>
        {url}
      </span>
      <span className="w-[46px]" />
    </div>
  );
}

const STAGES = ["Prospect", "Requirements", "Touring", "Proposals", "Negotiation", "Lease review", "Closed"];

const OPTIONS = [
  { n: 1, name: "Congress Tower", sub: "500 Congress Ave · CBD", rsf: "12,400", rent: "$52.00", type: "FSG", status: "Shortlisted", cls: "badge-green" },
  { n: 2, name: "Domain Point", sub: "11000 Domain Dr · Domain", rsf: "15,000", rent: "$46.00", type: "FSG", status: "Maybe", cls: "badge-amber" },
  { n: 3, name: "Eastline Lofts", sub: "1200 E 6th St · East Austin", rsf: "9,800", rent: "$41.50", type: "NNN", status: "Passed", cls: "" },
];

/** The hero image: a deal record in the live product, at desktop width. */
export function HeroProduct() {
  return (
    <div className="relative">
      <div className="window">
        <Chrome url="app.nexus.co/deals/globex-hq" />
        {/* App header */}
        <div className="flex items-center gap-5 border-b border-line px-5 py-2.5 text-[12px]">
          <span className="flex items-center gap-1.5 font-semibold tracking-tight">
            <LogoMark size={16} /> Nexus
          </span>
          <span className="text-line-strong">/</span>
          <span className="text-muted">Summit Tenant Advisors</span>
          <span className="ml-4 hidden gap-1 md:flex">
            {["Overview", "Deals", "Contacts", "Properties", "Leases"].map((l) => (
              <span key={l} className={`rounded-md px-2 py-1 ${l === "Deals" ? "bg-card-2 font-medium text-text" : "text-muted"}`}>
                {l}
              </span>
            ))}
          </span>
          <span className="ml-auto grid size-6 place-items-center rounded-full bg-ink text-[9px] font-semibold text-white">RB</span>
        </div>

        <div className="grid bg-[#fafafa] md:grid-cols-[1fr_260px]">
          <div className="p-5 md:p-6">
            <p className="text-[11px] text-muted">Deals / Globex Corp</p>
            <div className="mt-1 flex items-center justify-between gap-3">
              <p className="text-[19px] font-semibold tracking-tight">Globex — HQ relocation</p>
              <span className="badge badge-blue">Proposals</span>
            </div>
            <div className="mt-4 grid grid-cols-7 gap-1">
              {STAGES.map((s, i) => (
                <div key={s}>
                  <div className={`h-1 rounded-full ${i < 4 ? "bg-accent" : "bg-card-2"}`} />
                  <p className={`mt-1.5 hidden truncate text-[9.5px] lg:block ${i === 3 ? "font-medium text-text" : "text-faint"}`}>{s}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                ["Size", "10–15k RSF"],
                ["Budget", "$48 /RSF"],
                ["Market", "CBD · Domain"],
                ["Move-in", "Mar 2027"],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg border border-line bg-white px-3 py-2">
                  <p className="text-[10px] text-faint">{k}</p>
                  <p className="mt-0.5 truncate text-[12px] font-medium">{v}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-xl border border-line bg-white">
              <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
                <p className="text-[12.5px] font-semibold">Market survey · Round 1</p>
                <span className="flex items-center gap-1.5 text-[11px] text-green">
                  <span className="dot" /> Shared with client
                </span>
              </div>
              <table className="w-full text-[11.5px]">
                <thead>
                  <tr className="text-left text-[10.5px] text-faint">
                    <th className="px-4 py-2 font-medium">Building</th>
                    <th className="px-2 py-2 text-right font-medium">RSF</th>
                    <th className="hidden px-2 py-2 text-right font-medium sm:table-cell">Asking</th>
                    <th className="px-4 py-2 text-right font-medium">Client</th>
                  </tr>
                </thead>
                <tbody>
                  {OPTIONS.map((o) => (
                    <tr key={o.n} className="border-t border-line">
                      <td className="px-4 py-2.5">
                        <p className="font-medium">{o.name}</p>
                        <p className="text-[10.5px] text-faint">{o.sub}</p>
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums">{o.rsf}</td>
                      <td className="hidden px-2 py-2.5 text-right tabular-nums sm:table-cell">
                        {o.rent} <span className="text-faint">{o.type}</span>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <span className={`badge ${o.cls} text-[10.5px]`}>{o.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 rounded-xl border border-line bg-white p-4">
              <div className="flex items-center justify-between">
                <p className="text-[12.5px] font-semibold">Proposal comparison</p>
                <p className="text-[10.5px] text-faint">NPC · 8% · 84 mo</p>
              </div>
              {[
                ["Option A · Congress Tower", "$3,603,827", "85%", "bg-accent"],
                ["Option B · Domain Point", "$4,241,278", "100%", "bg-[#c3cbe0]"],
              ].map(([l, v, w, c]) => (
                <div key={l} className="mt-3">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-muted">{l}</span>
                    <span className="font-medium tabular-nums">{v}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-card-2">
                    <div className={`h-full rounded-full ${c}`} style={{ width: w }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="hidden border-l border-line bg-white p-5 md:block">
            <p className="text-[12.5px] font-semibold">Activity</p>
            <ul className="mt-3 space-y-3.5 text-[11.5px]">
              {[
                ["badge-green", "Client", "Jane shortlisted Congress Tower: “Love the views. Can we tour Tuesday?”", "2m"],
                ["badge-blue", "AI", "Lease abstract ready: 18 terms cited, 2 risk flags", "1h"],
                ["", "Note", "Proposal B received from Domain Point landlord", "3h"],
                ["", "Note", "Survey “Round 1” shared with client", "1d"],
              ].map(([c, t, b, when], i) => (
                <li key={i}>
                  <p className="flex items-center gap-1.5">
                    <span className={`badge ${c} px-1.5 py-0 text-[10px]`}>{t}</span>
                    <span className="text-[10px] text-faint">{when}</span>
                  </p>
                  <p className="mt-1 leading-snug text-muted">{b}</p>
                </li>
              ))}
            </ul>
            <div className="mt-5 rounded-lg border border-[#d5ddfb] bg-accent-soft p-3">
              <p className="text-[10.5px] font-medium text-accent">Claude · Deal copilot</p>
              <p className="mt-1 text-[11px] leading-snug text-[#1f3fae]">Weekly client update drafted. 2 next steps, 1 risk.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="float-card absolute -bottom-8 -right-3 hidden w-[290px] p-4 lg:-right-8 lg:block">
        <div className="flex items-center gap-2.5">
          <span className="grid size-7 place-items-center rounded-full bg-[#e7f6ef] text-[10px] font-semibold text-green">JS</span>
          <div>
            <p className="text-[12px] font-medium">Jane Smith · Globex</p>
            <p className="text-[10.5px] text-faint">Shortlisted Congress Tower</p>
          </div>
        </div>
        <p className="mt-2.5 text-[12.5px] leading-snug">“Love the views. Can we tour Tuesday?”</p>
      </div>
    </div>
  );
}

/** A client-facing survey option, in the brokerage's colours. */
export function SurveyCard({ brand = "#0f6b5c", brandName = "Summit Advisors" }: { brand?: string; brandName?: string }) {
  return (
    <div className="window">
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <span className="flex items-center gap-2 text-[13px] font-semibold">
          <span className="size-4 rounded" style={{ background: brand }} />
          {brandName}
        </span>
        <span className="text-[11px] text-faint">Market survey · Round 1</span>
      </div>
      <div className="p-5">
        <p className="text-[11px] font-medium" style={{ color: brand }}>
          Option 1 of 3
        </p>
        <p className="mt-1 text-[20px] font-semibold tracking-tight">Congress Tower</p>
        <p className="text-[12.5px] text-muted">500 Congress Ave, Fl 14 · Austin · CBD</p>
        <p className="mt-3 text-[13px] leading-snug">Trophy views and walkability. The strongest fit for a 60-person HQ.</p>
        <div className="mt-4 grid grid-cols-3 gap-2 text-[12px]">
          {[
            ["Available", "12,400 RSF"],
            ["Asking", "$52.00 FSG"],
            ["Class", "A · 2019"],
          ].map(([k, v]) => (
            <div key={k} className="rounded-lg bg-surface px-3 py-2">
              <p className="text-[10.5px] text-faint">{k}</p>
              <p className="mt-0.5 font-medium">{v}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-1 rounded-[10px] border border-line bg-surface p-1">
          {["Shortlist", "Maybe", "Pass"].map((l, i) => (
            <span
              key={l}
              className="rounded-[7px] py-1.5 text-center text-[12px] font-medium"
              style={i === 0 ? { background: brand, color: "#fff" } : { color: "var(--muted)" }}
            >
              {l}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

const BOARD = [
  {
    stage: "Touring",
    deals: [
      { name: "Northwind — expansion", meta: "22k RSF · Domain" },
      { name: "Initech — sublease exit", meta: "8k RSF · CBD", quiet: 16 },
    ],
  },
  { stage: "Proposals", deals: [{ name: "Globex — HQ relocation", meta: "15k RSF · CBD", active: true }] },
  {
    stage: "Negotiation",
    deals: [
      { name: "Umbrella Labs", meta: "31k RSF · North" },
      { name: "Stark Design Co.", meta: "6k RSF · East" },
    ],
  },
];

export function PipelineVisual() {
  return (
    <div className="grid grid-cols-3 gap-2.5">
      {BOARD.map((col) => (
        <div key={col.stage} className="rounded-xl border border-line bg-white/70 p-2">
          <p className="flex justify-between px-1.5 pt-0.5 pb-2 text-[11.5px] font-semibold">
            {col.stage} <span className="font-normal text-faint">{col.deals.length}</span>
          </p>
          <div className="space-y-2">
            {col.deals.map((d) => (
              <div
                key={d.name}
                className={`rounded-lg border bg-white p-2.5 shadow-[var(--shadow-sm)] ${"active" in d ? "border-accent/50 ring-2 ring-accent/10" : "border-line"}`}
              >
                <p className="text-[11.5px] leading-snug font-medium">{d.name}</p>
                <p className="mt-0.5 text-[10.5px] text-faint">{d.meta}</p>
                {"quiet" in d ? <span className="badge badge-coral mt-1.5 px-1.5 py-0 text-[10px]">{d.quiet}d quiet</span> : null}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function EconomicsVisual() {
  const rows = [
    ["Net present cost", "$3,603,827", "$4,241,278"],
    ["Net effective rent", "$46.15", "$54.31"],
    ["Up-front outlay", "$150,000", "$300,000"],
    ["Free-rent value", "$112,500", "$135,000"],
  ];
  return (
    <div className="window">
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <p className="text-[13px] font-semibold">Proposal round 1</p>
        <span className="text-[11px] text-faint">8% discount rate · annual</span>
      </div>
      <table className="w-full text-[12.5px]">
        <thead>
          <tr className="text-[11px] text-faint">
            <th className="px-5 py-2.5 text-left font-medium" />
            <th className="px-3 py-2.5 text-right font-medium">
              Option A <span className="badge badge-green ml-1 px-1.5 py-0 text-[10px]">Best</span>
            </th>
            <th className="px-5 py-2.5 text-right font-medium">Option B</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([k, a, b]) => (
            <tr key={k} className="border-t border-line">
              <td className="px-5 py-2.5 text-muted">{k}</td>
              <td className="px-3 py-2.5 text-right font-medium tabular-nums">{a}</td>
              <td className="px-5 py-2.5 text-right tabular-nums text-muted">{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="border-t border-line bg-[#fbfbfc] px-5 py-4">
        <p className="text-[11.5px] text-muted">Option A saves, in today&apos;s dollars</p>
        <p className="h-num mt-1 text-[28px] text-green">$637,451</p>
      </div>
    </div>
  );
}

const TERMS = [
  ["Commencement", "March 1, 2027", "p. 3"],
  ["Term", "84 months", "p. 3"],
  ["Base rent", "$46.00/RSF, +3% yearly", "p. 5"],
  ["Free rent", "3 months, net", "p. 6"],
  ["Renewal", "1 × 5 yrs at 95% FMV", "p. 18"],
] as const;

export function AbstractVisual() {
  return (
    <div className="window">
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <p className="flex items-center gap-2 text-[13px] font-semibold">
          <span className="grid size-5 place-items-center rounded bg-[#fdf1ee] text-[8px] font-bold text-coral">PDF</span>
          Globex_lease.pdf
        </p>
        <span className="badge badge-green text-[10.5px]">Abstracted · 42 pages</span>
      </div>
      <dl className="px-5 py-1">
        {TERMS.map(([k, v, pg]) => (
          <div key={k} className="grid grid-cols-[112px_1fr_auto] items-baseline gap-3 border-b border-line py-2.5 text-[12.5px] last:border-0">
            <dt className="text-muted">{k}</dt>
            <dd className="font-medium">{v}</dd>
            <dd>
              <span className="rounded bg-accent-soft px-1.5 py-0.5 text-[10.5px] font-medium text-accent">{pg}</span>
            </dd>
          </div>
        ))}
        <div className="grid grid-cols-[112px_1fr_auto] items-baseline gap-3 py-2.5 text-[12.5px]">
          <dt className="text-muted">Termination</dt>
          <dd className="font-medium text-amber">Not found in lease</dd>
          <dd className="text-[10.5px] text-faint">—</dd>
        </div>
      </dl>
      <div className="mx-5 mb-5 rounded-lg border border-[#f5cdc4] bg-[#fdf1ee] p-3 text-[12px]">
        <p className="font-semibold text-coral">Risk flag · p. 22</p>
        <p className="mt-0.5 text-[#7a2a1c]">Landlord may relocate tenant to comparable space on 60 days&apos; notice.</p>
      </div>
    </div>
  );
}

export function AuditVisual() {
  return (
    <div className="space-y-1.5 text-[11.5px]">
      {[
        ["Lease abstract", "42 pages", "1m 52s", "ok"],
        ["Survey commentary", "3 options", "9s", "ok"],
        ["Client update", "Globex", "14s", "ok"],
      ].map(([t, d, ms, s]) => (
        <div key={t} className="flex items-center gap-3 rounded-lg border border-line bg-white px-3 py-2 shadow-[var(--shadow-sm)]">
          <span className={`dot ${s === "ok" ? "text-green" : "text-coral"}`} />
          <span className="font-medium">{t}</span>
          <span className="text-faint">{d}</span>
          <span className="ml-auto tabular-nums text-faint">{ms}</span>
        </div>
      ))}
    </div>
  );
}

export function ImportVisual() {
  return (
    <div className="rounded-xl border border-line bg-white p-3 text-[11.5px] shadow-[var(--shadow-sm)]">
      <div className="flex items-center gap-2 border-b border-line pb-2">
        <span className="grid size-5 place-items-center rounded bg-[#e7f6ef] text-[8px] font-bold text-green">CSV</span>
        <span className="font-medium">availabilities_q4.csv</span>
        <span className="ml-auto text-green">3 imported</span>
      </div>
      {[
        ["Building", "→", "Name"],
        ["Available SF", "→", "Available RSF"],
        ["Asking Rent", "→", "Asking $/RSF/yr"],
      ].map(([a, , b]) => (
        <div key={a} className="flex items-center gap-2 pt-2 text-muted">
          <span className="rounded bg-surface px-1.5 py-0.5">{a}</span>
          <span className="text-faint">→</span>
          <span className="rounded bg-accent-soft px-1.5 py-0.5 text-accent">{b}</span>
        </div>
      ))}
    </div>
  );
}
