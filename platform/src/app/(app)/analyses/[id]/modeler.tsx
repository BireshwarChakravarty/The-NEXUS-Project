"use client";

import { useMemo, useState, useTransition } from "react";
import {
  blankProposal,
  compareLeases,
  type AnalysisOptions,
  type LeaseProposal,
} from "@/lib/finance/lease-model";
import { narrateAction, saveAnalysisAction } from "@/app/actions/analyses";
import type { FormState } from "@/app/actions/state";
import type { FinancialNarrative } from "@/lib/ai/schemas";
import { FormMessage } from "@/components/forms";
import { money, psf } from "@/lib/format";

type Inputs = { options: AnalysisOptions; proposals: LeaseProposal[] };

type NumKey = {
  [K in keyof LeaseProposal]: LeaseProposal[K] extends number ? K : never;
}[keyof LeaseProposal];

const NUM_FIELDS: { key: NumKey; label: string; step?: string; hint?: string }[] = [
  { key: "rsf", label: "Rentable SF" },
  { key: "termMonths", label: "Term (months)" },
  { key: "baseRentPsf", label: "Year-1 base rent $/RSF/yr", step: "0.01" },
  { key: "escalationValue", label: "Annual escalation", step: "0.01", hint: "% or $/RSF" },
  { key: "freeRentMonths", label: "Free rent (months)" },
  { key: "opexPsf", label: "Year-1 opex $/RSF/yr", step: "0.01" },
  { key: "opexGrowthValue", label: "Opex growth / yr", step: "0.01", hint: "% or $/RSF" },
  { key: "expenseStopPsf", label: "Expense stop $/RSF (FSG)", step: "0.01" },
  { key: "tiAllowancePsf", label: "TI allowance $/RSF", step: "0.01" },
  { key: "fitOutCostPsf", label: "Fit-out cost $/RSF", step: "0.01" },
  { key: "otherUpfrontCost", label: "Other up-front costs ($)" },
];

export function Modeler({
  id,
  initial,
  initialNarrative,
  canEdit,
  aiEnabled,
}: {
  id: string;
  initial: Inputs;
  initialNarrative: FinancialNarrative | null;
  canEdit: boolean;
  aiEnabled: boolean;
}) {
  const [inputs, setInputs] = useState<Inputs>(initial);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<FormState>(undefined);
  const [narrative, setNarrative] = useState<FinancialNarrative | null>(initialNarrative);
  const [selected, setSelected] = useState(0);
  const [saving, startSave] = useTransition();
  const [narrating, startNarrate] = useTransition();

  const result = useMemo(() => {
    try {
      return { rows: compareLeases(inputs.proposals, inputs.options), error: null };
    } catch {
      return { rows: null, error: "Check the inputs: every proposal needs a positive size and a term of at least one month." };
    }
  }, [inputs]);

  const update = (next: Inputs) => {
    setInputs(next);
    setDirty(true);
    setMsg(undefined);
  };
  const setProposal = (i: number, patch: Partial<LeaseProposal>) =>
    update({ ...inputs, proposals: inputs.proposals.map((p, j) => (j === i ? { ...p, ...patch } : p)) });

  const maxNpc = result.rows ? Math.max(...result.rows.map((r) => r.analysis.netPresentCost)) : 0;
  const sel = result.rows?.[Math.min(selected, (result.rows?.length ?? 1) - 1)];

  return (
    <div className="space-y-5">
      <div className="card no-print flex flex-wrap items-end gap-4 p-4">
        <label className="block w-40">
          <span className="label">Discount rate (% / yr)</span>
          <input
            className="input"
            type="number"
            step="0.25"
            min="0"
            max="100"
            disabled={!canEdit}
            value={+(inputs.options.discountRate * 100).toFixed(4)}
            onChange={(e) => update({ ...inputs, options: { ...inputs.options, discountRate: (Number(e.target.value) || 0) / 100 } })}
          />
        </label>
        <label className="block w-60">
          <span className="label">Discounting</span>
          <select
            className="select"
            disabled={!canEdit}
            value={inputs.options.discounting}
            onChange={(e) => update({ ...inputs, options: { ...inputs.options, discounting: e.target.value as "annual" | "monthly" } })}
          >
            <option value="annual">Annual, year-end (CCIM)</option>
            <option value="monthly">Monthly, end of month</option>
          </select>
        </label>
        <p className="max-w-sm flex-1 text-xs text-faint">
          Use the tenant&apos;s cost of capital (typically 7–10%), not the landlord&apos;s cap rate.
        </p>
        {canEdit ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn"
              disabled={inputs.proposals.length >= 6}
              onClick={() =>
                update({
                  ...inputs,
                  proposals: [
                    ...inputs.proposals,
                    { ...blankProposal(`Option ${String.fromCharCode(65 + inputs.proposals.length)}`), rsf: inputs.proposals[0]?.rsf ?? 10000 },
                  ],
                })
              }
            >
              + Add proposal
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={saving || !dirty || !!result.error}
              onClick={() => startSave(async () => {
                const r = await saveAnalysisAction(id, inputs);
                setMsg(r);
                if (r?.ok) setDirty(false);
              })}
            >
              {saving ? "Saving…" : dirty ? "Save changes" : "Saved"}
            </button>
            <button type="button" className="btn" onClick={() => window.print()}>
              Print / PDF
            </button>
          </div>
        ) : null}
      </div>
      <FormMessage state={msg} />

      <div className="card overflow-x-auto p-4">
        <table className="table min-w-[720px]">
          <thead>
            <tr>
              <th className="w-56">Input</th>
              {inputs.proposals.map((p, i) => (
                <th key={i}>
                  <div className="flex items-center gap-2">
                    <input
                      aria-label={`Proposal ${i + 1} name`}
                      className="input py-1 text-xs font-semibold normal-case"
                      value={p.name}
                      disabled={!canEdit}
                      onChange={(e) => setProposal(i, { name: e.target.value })}
                    />
                    {canEdit && inputs.proposals.length > 1 ? (
                      <button
                        type="button"
                        className="text-faint hover:text-coral"
                        aria-label={`Remove ${p.name}`}
                        onClick={() => update({ ...inputs, proposals: inputs.proposals.filter((_, j) => j !== i) })}
                      >
                        ×
                      </button>
                    ) : null}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Lease type</td>
              {inputs.proposals.map((p, i) => (
                <td key={i}>
                  <select
                    className="select py-1"
                    aria-label={`${p.name} lease type`}
                    disabled={!canEdit}
                    value={p.leaseType}
                    onChange={(e) => setProposal(i, { leaseType: e.target.value as "NNN" | "FSG" })}
                  >
                    <option value="NNN">NNN (tenant pays all opex)</option>
                    <option value="FSG">Full service gross + stop</option>
                  </select>
                </td>
              ))}
            </tr>
            {NUM_FIELDS.map((f) => (
              <tr key={f.key}>
                <td>
                  {f.label}
                  {f.hint ? <span className="block text-xs text-faint">{f.hint}</span> : null}
                </td>
                {inputs.proposals.map((p, i) => (
                  <td key={i}>
                    <div className="flex gap-1">
                      <input
                        className="input py-1 text-right tabular-nums"
                        type="number"
                        aria-label={`${p.name} ${f.label}`}
                        step={f.step ?? "1"}
                        min="0"
                        disabled={!canEdit || (f.key === "expenseStopPsf" && p.leaseType === "NNN")}
                        value={p[f.key]}
                        onChange={(e) => setProposal(i, { [f.key]: Number(e.target.value) || 0 } as Partial<LeaseProposal>)}
                      />
                      {f.key === "escalationValue" || f.key === "opexGrowthValue" ? (
                        <select
                          className="select w-20 py-1"
                          aria-label={`${p.name} ${f.label} unit`}
                          disabled={!canEdit}
                          value={f.key === "escalationValue" ? p.escalationType : p.opexGrowthType}
                          onChange={(e) =>
                            setProposal(
                              i,
                              f.key === "escalationValue"
                                ? { escalationType: e.target.value as "percent" | "fixed" }
                                : { opexGrowthType: e.target.value as "percent" | "fixed" },
                            )
                          }
                        >
                          <option value="percent">%</option>
                          <option value="fixed">$</option>
                        </select>
                      ) : null}
                      {f.key === "freeRentMonths" ? (
                        <select
                          className="select w-24 py-1"
                          aria-label={`${p.name} free rent type`}
                          disabled={!canEdit}
                          value={p.freeRentType}
                          onChange={(e) => setProposal(i, { freeRentType: e.target.value as "gross" | "net" })}
                        >
                          <option value="net">Net</option>
                          <option value="gross">Gross</option>
                        </select>
                      ) : null}
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {result.error ? <p className="alert alert-error">{result.error}</p> : null}

      {result.rows ? (
        <>
          <section className="card p-5" aria-label="Results">
            <h2 className="mb-4 text-[0.95rem] font-semibold tracking-tight">Results</h2>
            <div className="overflow-x-auto">
              <table className="table min-w-[720px]">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Proposal</th>
                    <th className="num">Net present cost</th>
                    <th className="num">Net effective rent</th>
                    <th className="num">Total cost (undiscounted)</th>
                    <th className="num">Up-front outlay</th>
                    <th className="num">Free-rent value</th>
                    <th className="num">vs. best</th>
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((r, i) => (
                    <tr key={i}>
                      <td>{r.isBest ? <span className="badge badge-green">#1 Best</span> : `#${r.rank}`}</td>
                      <td className="font-medium">{r.analysis.name}</td>
                      <td className="num">{money(r.analysis.netPresentCost)}</td>
                      <td className="num">{psf(r.analysis.netEffectiveRentPsf)}</td>
                      <td className="num">{money(r.analysis.totalCost)}</td>
                      <td className="num">{money(r.analysis.upfrontOutlay)}</td>
                      <td className="num">{money(r.analysis.freeRentValue)}</td>
                      <td className="num">{r.isBest ? "—" : `+${money(r.npcDeltaVsBest)}`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-5 space-y-2" aria-hidden>
              {result.rows.map((r, i) => (
                <div key={i} className="flex items-center gap-3 text-xs">
                  <span className="w-32 truncate text-muted">{r.analysis.name}</span>
                  <span className="h-3 flex-1 overflow-hidden rounded-full bg-ink/5">
                    <span
                      className={`block h-full rounded-full ${r.isBest ? "bg-accent" : "bg-blue"}`}
                      style={{ width: `${maxNpc ? (r.analysis.netPresentCost / maxNpc) * 100 : 0}%` }}
                    />
                  </span>
                  <span className="w-28 text-right tabular-nums">{money(r.analysis.netPresentCost)}</span>
                </div>
              ))}
            </div>
          </section>

          {sel ? (
            <section className="card p-5" aria-label="Annual cash flows">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[0.95rem] font-semibold tracking-tight">Annual cash flows</h2>
                <select
                  className="select w-auto no-print"
                  aria-label="Proposal to show"
                  value={selected}
                  onChange={(e) => setSelected(Number(e.target.value))}
                >
                  {result.rows.map((r, i) => (
                    <option key={i} value={i}>
                      {r.analysis.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="overflow-x-auto">
                <table className="table min-w-[720px]">
                  <thead>
                    <tr>
                      <th>Year</th>
                      <th className="num">Rate $/RSF</th>
                      <th className="num">Base rent</th>
                      <th className="num">Abatement</th>
                      <th className="num">Opex paid</th>
                      <th className="num">Total outflow</th>
                      <th className="num">Present value</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>0 (up-front)</td>
                      <td className="num">—</td>
                      <td className="num">—</td>
                      <td className="num">—</td>
                      <td className="num">—</td>
                      <td className="num">{money(sel.analysis.upfrontOutlay)}</td>
                      <td className="num">{money(sel.analysis.upfrontOutlay)}</td>
                    </tr>
                    {sel.analysis.years.map((y) => (
                      <tr key={y.year}>
                        <td>
                          {y.year}
                          {y.months < 12 ? <span className="text-faint"> ({y.months} mo)</span> : null}
                        </td>
                        <td className="num">{psf(y.baseRentPsf).replace("/RSF", "")}</td>
                        <td className="num">{money(y.grossBaseRent)}</td>
                        <td className="num">{y.abatement ? `−${money(y.abatement)}` : "—"}</td>
                        <td className="num">{money(y.opexPaid)}</td>
                        <td className="num">{money(y.totalOutflow)}</td>
                        <td className="num">{money(y.presentValue)}</td>
                      </tr>
                    ))}
                    <tr className="font-semibold">
                      <td>Total</td>
                      <td />
                      <td />
                      <td />
                      <td className="num">{money(sel.analysis.totalOpexPaid)}</td>
                      <td className="num">{money(sel.analysis.totalCost)}</td>
                      <td className="num">{money(sel.analysis.netPresentCost)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          <section className="card border-blue/30 p-5" aria-label="Narrative">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="eyebrow mb-1" style={{ color: "var(--blue)" }}>
                  Claude · Financial narrative
                </p>
                <h2 className="text-[0.95rem] font-semibold tracking-tight">Explain this comparison for the client</h2>
              </div>
              {canEdit ? (
                <button
                  type="button"
                  className="btn btn-primary no-print"
                  disabled={narrating || !!result.error}
                  onClick={() =>
                    startNarrate(async () => {
                      const r = await narrateAction(id, inputs);
                      setMsg(r?.error ? r : undefined);
                      if (r?.data) {
                        setNarrative(r.data as FinancialNarrative);
                        setDirty(false);
                      }
                    })
                  }
                >
                  {narrating ? "Claude is writing…" : narrative ? "Rewrite narrative" : "Write narrative"}
                </button>
              ) : null}
            </div>
            {!aiEnabled ? <p className="mt-2 text-xs text-faint">Requires ANTHROPIC_API_KEY on the server.</p> : null}
            {narrative ? (
              <div className="mt-4 space-y-3 text-sm">
                {dirty ? <p className="alert alert-info">Inputs changed since this narrative was written.</p> : null}
                <p className="text-base font-semibold">{narrative.headline}</p>
                {narrative.narrative.map((p, i) => (
                  <p key={i} className="text-muted">
                    {p}
                  </p>
                ))}
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <p className="label">Key takeaways</p>
                    <ul className="list-disc space-y-1 pl-5">
                      {narrative.key_takeaways.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="label">Caveats</p>
                    <ul className="list-disc space-y-1 pl-5 text-muted">
                      {narrative.caveats.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ) : null}
          </section>
        </>
      ) : null}
    </div>
  );
}
