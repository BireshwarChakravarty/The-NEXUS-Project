import Link from "next/link";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { listDeals } from "@/lib/dal/deals";
import { DEAL_STAGES } from "@/db/schema";
import { STAGE_META, isStalled, daysSince } from "@/lib/stages";
import { PageHeader } from "@/components/ui";
import { sf } from "@/lib/format";
import { StageSelect } from "./stage-select";
import { hasRole } from "@/lib/auth/roles";

export const metadata: Metadata = { title: "Deals" };

export default async function DealsPage() {
  const user = await requireUser();
  const deals = await listDeals(user);
  const canEdit = hasRole(user.role, "broker");
  return (
    <>
      <PageHeader
        eyebrow="Pipeline"
        title="Deals"
        description="Every tenant requirement from first call to executed lease. Deals with no activity for 14 days are flagged."
        actions={
          canEdit ? (
            <Link className="btn btn-primary" href="/deals/new">
              New deal
            </Link>
          ) : null
        }
      />
      <div className="-mx-5 overflow-x-auto px-5 pb-6 md:-mx-8 md:px-8">
        <div className="grid auto-cols-[264px] grid-flow-col gap-3">
          {DEAL_STAGES.map((stage) => {
            const col = deals.filter((d) => d.stage === stage);
            return (
              <section key={stage} aria-label={STAGE_META[stage].label} className="rounded-xl border border-line bg-card-2/60 p-2">
                <header className="mb-2 flex items-baseline justify-between px-2 pt-1.5">
                  <h2 className="text-sm font-semibold">{STAGE_META[stage].label}</h2>
                  <span className="text-sm text-faint tabular-nums">{col.length}</span>
                </header>
                <ul className="space-y-2">
                  {col.map((d) => {
                    const stalled = isStalled(d.stage, d.lastActivityAt);
                    return (
                      <li key={d.id} className="rounded-[10px] border border-line bg-white p-3.5 shadow-[var(--shadow-sm)] transition-colors hover:border-line-strong">
                        <Link href={`/deals/${d.id}`} className="link-quiet text-sm font-medium leading-snug">
                          {d.name}
                        </Link>
                        <p className="mt-0.5 truncate text-xs text-muted">
                          {d.client?.company ?? d.client?.name ?? "No client"}
                        </p>
                        <p className="mt-1 text-xs text-faint">
                          {d.sizeMinRsf || d.sizeMaxRsf ? sf(d.sizeMaxRsf ?? d.sizeMinRsf) : "Size TBD"}
                          {d.targetMarket ? ` · ${d.targetMarket}` : ""}
                        </p>
                        {stalled ? (
                          <span className="badge badge-coral mt-2">{daysSince(d.lastActivityAt)}d quiet</span>
                        ) : null}
                        {canEdit ? <StageSelect dealId={d.id} stage={d.stage} /> : null}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}
