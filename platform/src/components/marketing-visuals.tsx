/**
 * Product visuals for the marketing site, drawn in HTML/CSS rather than
 * screenshots so they stay crisp at any size and match the live product.
 * The deal, buildings and figures are the same illustrative case used in the
 * end-to-end test.
 */

function Chrome({ url }: { url: string }) {
  return (
    <div className="flex items-center gap-3 border-b border-line bg-white/[0.02] px-4 py-3">
      <span className="flex gap-1.5">
        <span className="size-2.5 rounded-full bg-white/15" />
        <span className="size-2.5 rounded-full bg-white/15" />
        <span className="size-2.5 rounded-full bg-white/15" />
      </span>
      <span className="mx-auto rounded-full border border-line bg-black/30 px-4 py-1 font-mono text-[10.5px] text-faint">
        {url}
      </span>
      <span className="w-[42px]" />
    </div>
  );
}

const STAGES = ["Prospect", "Requirements", "Touring", "Proposals", "Negotiation", "Lease review", "Closed"];

const OPTIONS = [
  { n: "01", name: "Congress Tower", meta: "CBD · 12,400 RSF · $52.00 FSG", status: "Shortlisted", tone: "lime" },
  { n: "02", name: "Domain Point", meta: "Domain · 15,000 RSF · $46.00 FSG", status: "Maybe", tone: "amber" },
  { n: "03", name: "Eastline Lofts", meta: "East Austin · 9,800 RSF · $41.50 NNN", status: "Pass", tone: "faint" },
] as const;

const TONE_TEXT = { lime: "text-lime", amber: "text-amber", faint: "text-faint" } as const;

export function HeroVisual() {
  return (
    <div className="relative">
      <div className="glow top-[8%] left-1/2 h-[420px] w-[70%] -translate-x-1/2 opacity-40" />
      <div className="window relative">
        <Chrome url="summit.nexus.app / deals / globex-hq" />
        <div className="grid gap-6 p-6 md:grid-cols-[1.35fr_1fr] md:p-8">
          <div className="md:col-span-2">
            <p className="eyebrow text-[10px]">Globex Corp · 60 heads · 10–15k RSF</p>
            <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
              <p className="h-display text-[1.9rem] md:text-[2.4rem]">Globex — HQ relocation</p>
              <span className="badge badge-blue">Proposals</span>
            </div>
            <div className="mt-5 grid grid-cols-7 gap-1.5">
              {STAGES.map((s, i) => (
                <div key={s}>
                  <div className={`h-1 rounded-full ${i < 4 ? "bg-lime" : "bg-white/10"} ${i === 3 ? "shadow-[0_0_12px_rgba(168,255,0,.7)]" : ""}`} />
                  <p className={`mt-2 hidden truncate text-[10px] md:block ${i === 3 ? "text-text" : "text-faint"}`}>{s}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="panel p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">Market survey · Round 1</p>
              <span className="flex items-center gap-1.5 text-[11px] text-lime">
                <span className="dot" /> Live with client
              </span>
            </div>
            <ul className="hairline-list mt-4">
              {OPTIONS.map((o) => (
                <li key={o.n} className="flex items-center gap-4 py-3">
                  <span className="kicker-num">{o.n}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-serif text-[1.15rem] leading-tight">{o.name}</p>
                    <p className="truncate text-[11px] text-faint">{o.meta}</p>
                  </div>
                  <span className={`text-[11px] font-medium ${TONE_TEXT[o.tone]}`}>{o.status}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="panel flex flex-col p-5">
            <p className="text-sm font-medium">Proposal comparison</p>
            <p className="mt-1 text-[11px] text-faint">Net present cost · 8% · 84 months</p>
            <div className="mt-5 space-y-4">
              <div>
                <div className="flex justify-between text-[11px]">
                  <span>Option A</span>
                  <span className="font-mono text-lime">$3,603,827</span>
                </div>
                <div className="mt-1.5 h-1.5 rounded-full bg-white/5">
                  <div className="h-full w-[85%] rounded-full bg-lime" />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[11px]">
                  <span>Option B</span>
                  <span className="font-mono text-muted">$4,241,278</span>
                </div>
                <div className="mt-1.5 h-1.5 rounded-full bg-white/5">
                  <div className="h-full w-full rounded-full bg-blue/80" />
                </div>
              </div>
            </div>
            <p className="mt-auto pt-5 text-[11px] text-muted">
              Net effective rent <span className="text-text">$46.15</span> vs <span className="text-text">$54.31</span> /RSF
            </p>
          </div>
        </div>
      </div>

      <div className="float-card floaty absolute -bottom-10 -left-4 hidden w-[300px] p-4 md:block lg:-left-12">
        <p className="flex items-center gap-2 text-[11px] text-lime">
          <span className="dot" /> Client feedback · just now
        </p>
        <p className="mt-2 font-serif text-[1.15rem] leading-snug">
          “Love the views. Can we tour Tuesday?”
        </p>
        <p className="mt-2 text-[11px] text-faint">Jane Smith shortlisted Congress Tower</p>
      </div>
      <div className="float-card floaty absolute -top-8 -right-4 hidden w-[250px] p-4 [animation-delay:-3.5s] md:block lg:-right-10">
        <p className="font-mono text-[10px] tracking-[0.14em] text-faint uppercase">Claude · lease abstract</p>
        <p className="mt-2 text-sm">42 pages read · 18 terms cited</p>
        <p className="mt-1 text-[11px] text-amber">2 risk flags for review</p>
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
    <div className="window">
      <Chrome url="summit.nexus.app / deals" />
      <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3">
        {BOARD.map((col) => (
          <div key={col.stage} className="rounded-2xl bg-white/[0.02] p-2.5">
            <p className="flex justify-between px-1.5 pb-2.5 text-[11px] text-muted">
              {col.stage} <span className="text-faint">{col.deals.length}</span>
            </p>
            <div className="space-y-2">
              {col.deals.map((d) => (
                <div
                  key={d.name}
                  className={`rounded-xl border p-3 ${"active" in d ? "border-lime/40 bg-lime/[0.05]" : "border-line bg-white/[0.025]"}`}
                >
                  <p className="text-[12.5px] leading-snug font-medium">{d.name}</p>
                  <p className="mt-1 text-[10.5px] text-faint">{d.meta}</p>
                  {"quiet" in d ? <span className="badge badge-coral mt-2 text-[10px]">{d.quiet}d quiet</span> : null}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PortalVisual() {
  const brand = "#5b97ff";
  return (
    <div className="relative">
      <div className="window" style={{ ["--brand" as string]: brand }}>
        <div className="h-1" style={{ background: brand }} />
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <span className="font-serif text-xl">Summit Advisors</span>
          <span className="font-mono text-[10px] tracking-[0.14em] text-faint uppercase">Market survey</span>
        </div>
        <div className="p-6">
          <p className="font-mono text-[10px] tracking-[0.16em] uppercase" style={{ color: brand }}>
            Option 01
          </p>
          <p className="h-display mt-2 text-[2.2rem]">Congress Tower</p>
          <p className="text-sm text-muted">500 Congress Ave, Fl 14 · Austin · CBD</p>
          <p className="mt-4 border-l-2 pl-4 font-serif text-lg leading-snug italic" style={{ borderColor: brand }}>
            Trophy views and walkability. The strongest fit for a 60-person HQ.
          </p>
          <div className="mt-5 grid grid-cols-3 border-t border-line pt-4 text-sm">
            {[
              ["Available", "12,400 RSF"],
              ["Asking", "$52.00 FSG"],
              ["Class", "A · 2019"],
            ].map(([k, v]) => (
              <div key={k}>
                <p className="text-[10.5px] text-faint">{k}</p>
                <p className="mt-0.5">{v}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 grid grid-cols-3 gap-2">
            {["Shortlist", "Maybe", "Pass"].map((l, i) => (
              <span
                key={l}
                className="rounded-full border py-2 text-center text-xs font-medium"
                style={i === 0 ? { background: brand, borderColor: brand, color: "#040409" } : { borderColor: "var(--line-strong)" }}
              >
                {l}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="float-card absolute -right-3 -bottom-8 flex items-center gap-3 p-3 pr-4 md:-right-8">
        <span className="text-[11px] text-muted">Your colours</span>
        {["#5b97ff", "#a8ff00", "#ff5a3c", "#f2efe6", "#c9a86a"].map((c) => (
          <span key={c} className="size-5 rounded-full ring-1 ring-white/20" style={{ background: c }} />
        ))}
      </div>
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
      <Chrome url="summit.nexus.app / analyses / round-1" />
      <div className="p-6 md:p-8">
        <div className="flex items-baseline justify-between">
          <p className="h-display text-2xl">Proposal round 1</p>
          <span className="badge badge-lime">#1 Option A</span>
        </div>
        <table className="table mt-5 text-[13px]">
          <thead>
            <tr>
              <th />
              <th className="num">Option A</th>
              <th className="num">Option B</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([k, a, b]) => (
              <tr key={k}>
                <td className="text-muted">{k}</td>
                <td className="num text-lime">{a}</td>
                <td className="num">{b}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-6 rounded-2xl border border-lime/25 bg-lime/[0.05] p-5">
          <p className="text-[11px] text-lime">In today&apos;s dollars, Option A saves</p>
          <p className="h-num mt-1 text-5xl text-lime">$637,451</p>
        </div>
      </div>
    </div>
  );
}

const TERMS = [
  ["Commencement", "March 1, 2027", "p. 3"],
  ["Term", "84 months", "p. 3"],
  ["Base rent", "$46.00 /RSF, +3% yearly", "p. 5"],
  ["Free rent", "3 months, net", "p. 6"],
  ["Renewal", "1 × 5 yrs at 95% of FMV", "p. 18"],
] as const;

export function AbstractVisual() {
  return (
    <div className="relative grid gap-4 md:grid-cols-[0.62fr_1.38fr]">
      <div className="window relative hidden p-6 md:block">
        <p className="truncate font-mono text-[10px] text-faint">Globex_lease.pdf</p>
        <p className="font-mono text-[10px] text-faint">p. 5 of 42</p>
        <div className="mt-5 space-y-2.5">
          {[92, 100, 84, 97, 60].map((w, i) => (
            <div key={i} className="doc-line" style={{ width: `${w}%` }} />
          ))}
          <div className="doc-line !bg-lime/50 shadow-[0_0_14px_rgba(168,255,0,.35)]" style={{ width: "88%" }} />
          <div className="doc-line !bg-lime/50" style={{ width: "54%" }} />
          {[96, 90, 100, 72, 94, 85, 99, 64, 91, 80].map((w, i) => (
            <div key={`b${i}`} className="doc-line" style={{ width: `${w}%` }} />
          ))}
          <div className="doc-line !bg-coral/50" style={{ width: "77%" }} />
          {[98, 88, 70].map((w, i) => (
            <div key={`c${i}`} className="doc-line" style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>
      <div className="window p-6">
        <div className="flex items-center justify-between">
          <p className="font-mono text-[10px] tracking-[0.14em] text-faint uppercase">Lease abstract</p>
          <span className="badge badge-lime">Cited</span>
        </div>
        <dl className="hairline-list mt-4">
          {TERMS.map(([k, v, pg]) => (
            <div key={k} className="grid grid-cols-[104px_1fr_auto] items-baseline gap-3 py-2.5 text-[13px]">
              <dt className="text-faint">{k}</dt>
              <dd>{v}</dd>
              <dd className="font-mono text-[10px] text-lime">{pg}</dd>
            </div>
          ))}
          <div className="grid grid-cols-[104px_1fr_auto] items-baseline gap-3 py-2.5 text-[13px]">
            <dt className="text-faint">Termination</dt>
            <dd className="text-amber">Not found in lease</dd>
            <dd className="font-mono text-[10px] text-faint">—</dd>
          </div>
        </dl>
        <div className="mt-4 rounded-xl border border-coral/30 bg-coral/[0.06] p-3.5 text-[12.5px]">
          <p className="font-medium text-coral">Risk flag · p. 22</p>
          <p className="mt-1 text-muted">Landlord may relocate tenant to comparable space on 60 days&apos; notice.</p>
        </div>
      </div>
    </div>
  );
}
