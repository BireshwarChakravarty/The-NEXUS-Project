import Link from "next/link";
import type { Metadata } from "next";
import { and, desc, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth/session";
import { listDeals } from "@/lib/dal/deals";
import { getDb, schema } from "@/db";
import { DEAL_STAGES } from "@/db/schema";
import { STAGE_META, isStalled, daysSince } from "@/lib/stages";
import { Empty, PageHeader, Section, StageBadge, Stat } from "@/components/ui";
import { relative } from "@/lib/format";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const user = await requireUser();
  const { welcome, denied } = await searchParams;
  const deals = await listDeals(user);
  const open = deals.filter((d) => STAGE_META[d.stage].open);
  const stalled = open.filter((d) => isStalled(d.stage, d.lastActivityAt));
  const won = deals.filter((d) => d.stage === "closed_won").length;

  const db = await getDb();
  const feedback = await db
    .select({ body: schema.dealActivities.body, createdAt: schema.dealActivities.createdAt, dealId: schema.dealActivities.dealId })
    .from(schema.dealActivities)
    .where(and(eq(schema.dealActivities.orgId, user.orgId), eq(schema.dealActivities.type, "client_feedback")))
    .orderBy(desc(schema.dealActivities.createdAt))
    .limit(6);

  return (
    <>
      {welcome ? (
        <p className="alert alert-ok mb-5">
          Workspace created. Start by adding a client contact, then create your first deal.
        </p>
      ) : null}
      {denied ? <p className="alert alert-error mb-5">Your role doesn&apos;t allow that page.</p> : null}
      <PageHeader
        eyebrow={user.org.brandName}
        title={`Good to see you, ${user.name.split(" ")[0]}`}
        actions={
          <Link className="btn btn-primary" href="/deals/new">
            New deal
          </Link>
        }
      />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Open deals" value={open.length} />
        <Stat label="Stalled (14+ days quiet)" value={stalled.length} tone={stalled.length ? "coral" : "lime"} />
        <Stat label="Closed won" value={won} tone="blue" />
        <Stat label="Total deals" value={deals.length} tone="blue" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Pipeline">
          {deals.length === 0 ? (
            <Empty>
              No deals yet. <Link className="link" href="/deals/new">Create one</Link>.
            </Empty>
          ) : (
            <ul className="space-y-2">
              {DEAL_STAGES.filter((s) => STAGE_META[s].open).map((s) => {
                const n = deals.filter((d) => d.stage === s).length;
                const pct = open.length ? (n / open.length) * 100 : 0;
                return (
                  <li key={s} className="flex items-center gap-3 text-sm">
                    <span className="w-28 shrink-0 text-muted">{STAGE_META[s].label}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/5">
                      <span className="block h-full rounded-full bg-lime" style={{ width: `${pct}%` }} />
                    </span>
                    <span className="w-6 text-right tabular-nums">{n}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <Section title="Needs attention">
          {stalled.length === 0 ? (
            <Empty>No stalled deals. Every open deal has activity in the last 14 days.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {stalled.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <Link href={`/deals/${d.id}`} className="font-medium hover:underline">
                      {d.name}
                    </Link>
                    <p className="text-xs text-muted">{d.client?.company ?? d.client?.name ?? "No client"}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <StageBadge stage={d.stage} />
                    <span className="badge badge-coral">{daysSince(d.lastActivityAt)}d quiet</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Latest client feedback">
          {feedback.length === 0 ? (
            <Empty>Client reactions from shared surveys will appear here.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {feedback.map((f, i) => (
                <li key={i} className="py-2.5 text-sm">
                  <Link href={`/deals/${f.dealId}`} className="hover:underline">
                    {f.body}
                  </Link>
                  <p className="text-xs text-faint">{relative(f.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Recently active">
          {deals.length === 0 ? (
            <Empty>Nothing yet.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {deals.slice(0, 6).map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 py-2.5">
                  <Link href={`/deals/${d.id}`} className="truncate font-medium hover:underline">
                    {d.name}
                  </Link>
                  <span className="shrink-0 text-xs text-faint">{relative(d.lastActivityAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </>
  );
}
