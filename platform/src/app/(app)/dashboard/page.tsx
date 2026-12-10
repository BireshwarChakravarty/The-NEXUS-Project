import Link from "next/link";
import type { Metadata } from "next";
import { and, desc, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth/session";
import { listDeals } from "@/lib/dal/deals";
import { getDb, schema } from "@/db";
import { DEAL_STAGES } from "@/db/schema";
import { STAGE_META, isStalled, daysSince } from "@/lib/stages";
import { Empty, PageHeader, Section, StageBadge, Stat, StatBand } from "@/components/ui";
import { Arrow } from "@/components/brand";
import { relative } from "@/lib/format";

export const metadata: Metadata = { title: "Overview" };

const today = () => new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" }).format(new Date());

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const user = await requireUser();
  const { welcome, denied } = await searchParams;
  const deals = await listDeals(user);
  const open = deals.filter((d) => STAGE_META[d.stage].open);
  const stalled = open.filter((d) => isStalled(d.stage, d.lastActivityAt));
  const won = deals.filter((d) => d.stage === "closed_won").length;
  const openStages = DEAL_STAGES.filter((s) => STAGE_META[s].open);
  const maxInStage = Math.max(1, ...openStages.map((s) => deals.filter((d) => d.stage === s).length));

  const db = await getDb();
  const feedback = await db
    .select({ body: schema.dealActivities.body, createdAt: schema.dealActivities.createdAt, dealId: schema.dealActivities.dealId })
    .from(schema.dealActivities)
    .where(and(eq(schema.dealActivities.orgId, user.orgId), eq(schema.dealActivities.type, "client_feedback")))
    .orderBy(desc(schema.dealActivities.createdAt))
    .limit(5);

  return (
    <>
      {welcome ? (
        <p className="alert alert-ok mb-6">Workspace created. Start by importing your listings, then open your first deal.</p>
      ) : null}
      {denied ? <p className="alert alert-error mb-6">Your role doesn&apos;t allow that page.</p> : null}
      <PageHeader
        eyebrow={today()}
        title={`Good to see you, ${user.name.split(" ")[0]}`}
        description={
          open.length
            ? `You have ${open.length} open ${open.length === 1 ? "deal" : "deals"}${stalled.length ? `. ${stalled.length} ${stalled.length === 1 ? "needs" : "need"} a follow-up.` : ", all moving."}`
            : "Your pipeline is empty. Open a deal to get started."
        }
        actions={
          <Link className="btn btn-primary" href="/deals/new">
            New deal <Arrow />
          </Link>
        }
      />

      <StatBand>
        <Stat label="Open deals" value={open.length} />
        <Stat label="Need follow-up" value={stalled.length} tone={stalled.length ? "coral" : "plain"} hint="No activity in 14+ days" />
        <Stat label="Closed won" value={won} tone={won ? "green" : "plain"} />
        <Stat label="Deals all-time" value={deals.length} />
      </StatBand>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_1fr] lg:gap-6">
        <Section
          title="Pipeline"
          actions={
            <Link href="/deals" className="text-sm text-muted hover:text-text">
              Open board →
            </Link>
          }
        >
          {deals.length === 0 ? (
            <Empty>
              No deals yet.{" "}
              <Link className="link" href="/deals/new">
                Create one
              </Link>
              .
            </Empty>
          ) : (
            <ul className="space-y-3.5">
              {openStages.map((s) => {
                const n = deals.filter((d) => d.stage === s).length;
                return (
                  <li key={s} className="grid grid-cols-[112px_1fr_28px] items-center gap-4 text-sm">
                    <span className={n ? "text-text" : "text-faint"}>{STAGE_META[s].label}</span>
                    <span className="h-2 overflow-hidden rounded-full bg-card-2">
                      <span className="block h-full rounded-full bg-accent" style={{ width: `${(n / maxInStage) * 100}%` }} />
                    </span>
                    <span className={`text-right font-medium tabular-nums ${n ? "" : "text-faint"}`}>{n}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <Section title="Needs attention">
          {stalled.length === 0 ? (
            <Empty>Nothing stalled. Every open deal has activity in the last 14 days.</Empty>
          ) : (
            <ul className="hairline-list -my-2">
              {stalled.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <Link href={`/deals/${d.id}`} className="link-quiet text-sm font-medium">
                      {d.name}
                    </Link>
                    <p className="text-sm text-muted">{d.client?.company ?? d.client?.name ?? "No client"}</p>
                  </div>
                  <span className="badge badge-coral shrink-0">{daysSince(d.lastActivityAt)}d quiet</span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Client feedback">
          {feedback.length === 0 ? (
            <Empty>When clients shortlist or comment on a survey you share, it appears here.</Empty>
          ) : (
            <ul className="hairline-list -my-2">
              {feedback.map((f, i) => (
                <li key={i} className="py-3">
                  <Link href={`/deals/${f.dealId}`} className="link-quiet text-sm leading-relaxed">
                    {f.body}
                  </Link>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-faint">
                    <span className="dot text-green" /> {relative(f.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Recently active">
          {deals.length === 0 ? (
            <Empty>Nothing yet.</Empty>
          ) : (
            <ul className="hairline-list -my-2">
              {deals.slice(0, 6).map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <Link href={`/deals/${d.id}`} className="link-quiet truncate text-sm font-medium">
                      {d.name}
                    </Link>
                    <p className="text-sm text-muted">{d.client?.company ?? d.client?.name ?? "No client"}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <StageBadge stage={d.stage} />
                    <span className="hidden w-16 text-right text-xs text-faint sm:block">{relative(d.lastActivityAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </>
  );
}
