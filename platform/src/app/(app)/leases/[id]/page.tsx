import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getLease } from "@/lib/dal/documents";
import { hasRole, NotFoundError } from "@/lib/auth/roles";
import { abstractLeaseAction } from "@/app/actions/leases";
import { ActionForm, SubmitButton } from "@/components/forms";
import { DefList, Empty, PageHeader, Section } from "@/components/ui";
import { LeaseAbstractSchema, type LeaseAbstract } from "@/lib/ai/schemas";
import { date, money, num } from "@/lib/format";
import { aiConfigured } from "@/lib/ai/client";

export const metadata: Metadata = { title: "Lease abstract" };
// Abstracting a long lease can take a few minutes on serverless hosts.
export const maxDuration = 300;

const RISK = { low: "badge", medium: "badge badge-amber", high: "badge badge-coral" };
const LEASE_TYPE: Record<LeaseAbstract["lease_type"], string> = {
  NNN: "Triple net (NNN)",
  modified_gross: "Modified gross",
  full_service_gross: "Full service gross",
  industrial_gross: "Industrial gross",
  other: "Other",
  unknown: "Not stated",
};

const ref = (s: string | null) => (s ? <span className="text-faint"> ({s})</span> : null);

export default async function LeasePage({ params }: PageProps<"/leases/[id]">) {
  const { id } = await params;
  const user = await requireUser();
  const lease = await getLease(user, id).catch((e) => {
    if (e instanceof NotFoundError) notFound();
    throw e;
  });
  const parsed = lease.abstract ? LeaseAbstractSchema.safeParse(lease.abstract) : null;
  const a = parsed?.success ? parsed.data : null;
  const canEdit = hasRole(user.role, "broker");

  return (
    <>
      <PageHeader
        eyebrow={
          <Link className="hover:underline" href="/leases">
            ← Leases
          </Link>
        }
        title={lease.filename}
        actions={
          <>
            <a className="btn" href={`/api/leases/${lease.id}/file`} target="_blank" rel="noopener">
              Open PDF
            </a>
            {canEdit ? (
              <ActionForm action={abstractLeaseAction.bind(null, lease.id)} className="flex flex-col items-end gap-2">
                <SubmitButton pendingText="Claude is reading the lease… (1–3 min)">
                  {a ? "Re-run abstract" : "✦ Abstract with Claude"}
                </SubmitButton>
              </ActionForm>
            ) : null}
          </>
        }
      />
      {!aiConfigured() ? <p className="alert alert-info mb-5">Set ANTHROPIC_API_KEY on the server to run abstracts.</p> : null}
      {lease.status === "error" && lease.error ? <p className="alert alert-error mb-5">Last run failed: {lease.error}</p> : null}
      {lease.status === "processing" ? (
        <p className="alert alert-info mb-5">An abstract is in progress. Refresh in a minute.</p>
      ) : null}

      {!a ? (
        <Empty>No abstract yet. Run Claude to extract terms, key dates and clauses to review.</Empty>
      ) : (
        <div className="space-y-5">
          <p className="alert alert-info">
            AI-generated abstract. Verify every figure and date against the source document before relying on it.
          </p>
          <Section title="Summary">
            <p className="text-sm leading-relaxed">{a.plain_language_summary}</p>
          </Section>
          <div className="grid gap-5 lg:grid-cols-2">
            <Section title="Premises & parties">
              <DefList
                items={[
                  ["Document", a.document_type.toUpperCase()],
                  ["Building", a.premises.building_name ?? "—"],
                  ["Address", a.premises.address ?? "—"],
                  ["Suite / floor", a.premises.suite_or_floor ?? "—"],
                  ["Rentable SF", a.premises.rentable_sf != null ? num(a.premises.rentable_sf) : "—"],
                  ["Usable SF", a.premises.usable_sf != null ? num(a.premises.usable_sf) : "—"],
                  ["Landlord", a.parties.landlord ?? "—"],
                  ["Tenant", a.parties.tenant ?? "—"],
                  ["Guarantor", a.parties.guarantor ?? "—"],
                ]}
              />
            </Section>
            <Section title="Term">
              <DefList
                items={[
                  ["Executed", date(a.dates.execution_date)],
                  ["Commencement", date(a.dates.commencement_date)],
                  ["Rent commencement", date(a.dates.rent_commencement_date)],
                  ["Expiration", date(a.dates.expiration_date)],
                  ["Term", a.term_months != null ? `${a.term_months} months` : "—"],
                  ["Lease type", LEASE_TYPE[a.lease_type]],
                ]}
              />
            </Section>
          </div>

          <Section title="Economics">
            {a.base_rent_schedule.length ? (
              <div className="mb-4 overflow-x-auto">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Period</th>
                      <th className="num">$/RSF/yr</th>
                      <th className="num">Monthly</th>
                      <th className="num">Annual</th>
                    </tr>
                  </thead>
                  <tbody>
                    {a.base_rent_schedule.map((r, i) => (
                      <tr key={i}>
                        <td>{r.period}</td>
                        <td className="num">{r.annual_rent_psf != null ? `$${r.annual_rent_psf.toFixed(2)}` : "—"}</td>
                        <td className="num">{money(r.monthly_rent)}</td>
                        <td className="num">{money(r.annual_rent)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            <DefList
              items={[
                ["Escalations", a.escalations ?? "—"],
                ["Free rent", a.free_rent ?? "—"],
                ["Opex structure", a.operating_expenses.structure ?? "—"],
                ["Base year", a.operating_expenses.base_year ?? "—"],
                ["Expense stop", a.operating_expenses.expense_stop_psf != null ? `$${a.operating_expenses.expense_stop_psf}/RSF` : "—"],
                ["Controllable cap", a.operating_expenses.controllable_cap ?? "—"],
                ["Pro-rata share", a.operating_expenses.pro_rata_share_pct != null ? `${a.operating_expenses.pro_rata_share_pct}%` : "—"],
                ["Opex exclusions", a.operating_expenses.notable_exclusions ?? "—"],
                ["TI allowance", a.tenant_improvements.allowance_psf != null ? `$${a.tenant_improvements.allowance_psf}/RSF` : money(a.tenant_improvements.allowance_total)],
                ["TI terms", a.tenant_improvements.terms ?? "—"],
                ["Security deposit", a.security_deposit ?? "—"],
              ]}
            />
          </Section>

          <Section title="Key dates & deadlines">
            {a.key_dates.length ? (
              <ul className="divide-y divide-line">
                {a.key_dates.map((k, i) => (
                  <li key={i} className="grid gap-1 py-2.5 text-sm sm:grid-cols-[140px_1fr]">
                    <span className="font-semibold tabular-nums">{k.date ? date(k.date) : "Event-based"}</span>
                    <span>
                      <span className="font-medium">{k.label}</span>
                      {ref(k.section_ref)} <span className="text-muted">— {k.description}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No dated deadlines found.</Empty>
            )}
          </Section>

          <div className="grid gap-5 lg:grid-cols-2">
            <Section title="Options & rights">
              <ul className="space-y-2 text-sm">
                {a.renewal_options.map((o, i) => (
                  <li key={`r${i}`}>
                    <span className="badge badge-green mr-2">Renewal</span>
                    {o.term}; notice: {o.notice_requirement ?? "—"}; rent: {o.rent_basis ?? "—"}
                    {ref(o.section_ref)}
                  </li>
                ))}
                {a.termination_options.map((o, i) => (
                  <li key={`t${i}`}>
                    <span className="badge badge-amber mr-2">Termination</span>
                    {o.summary}
                    {ref(o.section_ref)}
                  </li>
                ))}
                {a.expansion_rights.map((o, i) => (
                  <li key={`e${i}`}>
                    <span className="badge badge-blue mr-2">Expansion</span>
                    {o.summary}
                    {ref(o.section_ref)}
                  </li>
                ))}
                {!a.renewal_options.length && !a.termination_options.length && !a.expansion_rights.length ? (
                  <li className="text-muted">None found.</li>
                ) : null}
              </ul>
            </Section>
            <Section title="Other provisions">
              <DefList
                items={[
                  ["Permitted use", a.permitted_use ?? "—"],
                  ["Assignment / subletting", a.assignment_subletting ?? "—"],
                  ["Exclusivity", a.exclusivity ?? "—"],
                  ["Parking", a.parking ?? "—"],
                  ["Signage", a.signage ?? "—"],
                  ["Holdover", a.holdover ?? "—"],
                  ["Maintenance & repairs", a.maintenance_repairs ?? "—"],
                  ["Insurance & indemnity", a.insurance_indemnity ?? "—"],
                ]}
              />
            </Section>
          </div>

          <Section title="Clauses to review">
            {a.clauses_to_review.length ? (
              <ul className="space-y-3">
                {a.clauses_to_review.map((c, i) => (
                  <li key={i} className="rounded-lg border border-line bg-surface p-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={RISK[c.risk]}>{c.risk} risk</span>
                      <span className="font-semibold">{c.title}</span>
                      {ref(c.section_ref)}
                    </div>
                    <p className="mt-1">{c.summary}</p>
                    <p className="mt-1 text-muted">{c.why_it_matters}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Nothing flagged.</Empty>
            )}
          </Section>

          {a.missing_or_unclear.length ? (
            <Section title="Missing or unclear">
              <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
                {a.missing_or_unclear.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </Section>
          ) : null}
        </div>
      )}
    </>
  );
}
