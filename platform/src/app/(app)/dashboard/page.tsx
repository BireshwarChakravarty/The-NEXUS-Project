import Link from "next/link";
import type { Metadata } from "next";
import { and, desc, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth/session";
import { listDeals } from "@/lib/dal/deals";
import { getDb, schema } from "@/db";
import { DEAL_STAGES } from "@/db/schema";
import { STAGE_META, isStalled, daysSince } from "@/lib/stages";
import { Empty, PageHeader, StageBadge, Stat, StatBand } from "@/components/ui";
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
        <p className="alert alert-ok rise mb-8">
          Workspace created. Start by importing your listings, then open your first deal.
        </p>
      ) : null}
      {denied ? <p className="alert alert-error mb-8">Your role doesn&apos;t allow that page.</p> : null}
      <PageHeader
        eyebrow={`${today()} · ${user.org.brandName}`}
        title={
          <>
            Good to see you, <em>{user.name.split(" ")[0]}.</em>
          </>
        }
        description={
          open.length
            ? `You have ${open.length} open ${open.length === 1 ? "deal" : "deals"}${stalled.length ? `, and ${stalled.length} ${stalled.length === 1 ? "needs" : "need"} a nudge` : ", all moving"}.`
            : "Your pipeline is empty. Open a deal to get started."
        }
        actions={
          <Link className="btn btn-primary" href="/deals/new">
            New deal <Arrow />
          </Link>
        }
      />

      <div className="rise d2">
        <StatBand>
          <Stat label="Open deals" value={open.length} tone="lime" />
          <Stat label="Quiet for 14+ days" value={stalled.length} tone={stalled.length ? "coral" : "plain"} />
          <Stat label="Closed won" value={won} />
          <Stat label="Deals all-time" value={deals.length} />
        </StatBand>
      </div>

      <div className="mt-16 grid gap-x-16 gap-y-16 lg:grid-cols-[1.15fr_1fr]">
        <section className="reveal">
          <div className="mb-6 flex items-baseline justify-between">
            <h2 className="h-display text-[2rem]">Pipeline</h2>
            <Link href="/deals" className="link-quiet text-sm text-muted hover:text-text">
              Open board →
            </Link>
          </div>
          {deals.length === 0 ? (
            <Empty>
              No deals yet.{" "}
              <Link className="link" href="/deals/new">
                Create one
              </Link>
              .
            </Empty>
          ) : (
            <ul className="hairline-list border-y border-line">
              {openStages.map((s, i) => {
                const n = deals.filter((d) => d.stage === s).length;
                return (
                  <li key={s} className="grid grid-cols-[28px_120px_1fr_40px] items-center gap-4 py-4 text-sm">
                    <span className="kicker-num">{String(i + 1).padStart(2, "0")}</span>
                    <span className={n ? "text-text" : "text-faint"}>{STAGE_META[s].label}</span>
                    <span className="h-[3px] overflow-hidden rounded-full bg-white/[0.06]">
                      <span
                        className="block h-full rounded-full bg-lime shadow-[0_0_12px_rgba(168,255,0,0.6)]"
                        style={{ width: `${(n / maxInStage) * 100}%` }}
                      />
                    </span>
                    <span className={`h-num text-right text-2xl ${n ? "" : "text-faint"}`}>{n}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="reveal">
          <div className="mb-6 flex items-baseline justify-between">
            <h2 className="h-display text-[2rem]">Needs attention</h2>
            <span className="kicker-num">14-DAY RULE</span>
          </div>
          {stalled.length === 0 ? (
            <Empty>Nothing stalled. Every open deal has seen activity in the last two weeks.</Empty>
          ) : (
            <ul className="hairline-list border-y border-line">
              {stalled.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-4 py-4">
                  <div className="min-w-0">
                    <Link href={`/deals/${d.id}`} className="link-quiet font-medium">
                      {d.name}
                    </Link>
                    <p className="mt-0.5 text-sm text-muted">{d.client?.company ?? d.client?.name ?? "No client"}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <StageBadge stage={d.stage} />
                    <span className="badge badge-coral">{daysSince(d.lastActivityAt)}d quiet</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="reveal">
          <div className="mb-6 flex items-baseline justify-between">
            <h2 className="h-display text-[2rem]">From your clients</h2>
            <span className="kicker-num">LIVE FROM SURVEYS</span>
          </div>
          {feedback.length === 0 ? (
            <Empty>When clients shortlist or comment on a survey you share, it lands here.</Empty>
          ) : (
            <ul className="space-y-3">
              {feedback.map((f, i) => (
                <li key={i}>
                  <Link
                    href={`/deals/${f.dealId}`}
                    className="panel group block p-5 transition-colors hover:border-white/20 hover:bg-white/[0.035]"
                  >
                    <p className="font-serif text-[1.2rem] leading-snug">{f.body}</p>
                    <p className="mt-3 flex items-center gap-2 text-xs text-faint">
                      <span className="dot text-lime" /> {relative(f.createdAt)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="reveal">
          <div className="mb-6 flex items-baseline justify-between">
            <h2 className="h-display text-[2rem]">Recently active</h2>
          </div>
          {deals.length === 0 ? (
            <Empty>Nothing yet.</Empty>
          ) : (
            <ul className="hairline-list border-y border-line">
              {deals.slice(0, 6).map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-4 py-4">
                  <div className="min-w-0">
                    <Link href={`/deals/${d.id}`} className="link-quiet truncate font-medium">
                      {d.name}
                    </Link>
                    <p className="mt-0.5 text-sm text-muted">{d.client?.company ?? d.client?.name ?? "No client"}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <StageBadge stage={d.stage} />
                    <span className="hidden w-20 text-right text-xs text-faint sm:block">{relative(d.lastActivityAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
