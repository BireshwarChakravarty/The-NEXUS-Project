import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth/session";
import { getDeal } from "@/lib/dal/deals";
import { getDb, schema } from "@/db";
import { hasRole, NotFoundError } from "@/lib/auth/roles";
import { addNoteAction } from "@/app/actions/deals";
import { createSurveyAction } from "@/app/actions/surveys";
import { createAnalysisAction } from "@/app/actions/analyses";
import { ActionForm, Field, SubmitButton } from "@/components/forms";
import { DefList, Empty, PageHeader, Section, StageBadge } from "@/components/ui";
import { date, money, relative, sf } from "@/lib/format";
import { isStalled, daysSince } from "@/lib/stages";
import { aiConfigured } from "@/lib/ai/client";
import { Copilot } from "./copilot";

export const metadata: Metadata = { title: "Deal" };

const ACTIVITY_LABEL: Record<string, string> = {
  note: "Note",
  stage_change: "Stage",
  tour: "Tour",
  proposal: "Proposal",
  client_feedback: "Client",
  ai: "AI",
};

export default async function DealPage({ params }: PageProps<"/deals/[id]">) {
  const { id } = await params;
  const user = await requireUser();
  const deal = await getDeal(user, id).catch((e) => {
    if (e instanceof NotFoundError) notFound();
    throw e;
  });
  const canEdit = hasRole(user.role, "broker");
  const db = await getDb();
  const leases = await db
    .select({ id: schema.leaseDocuments.id, filename: schema.leaseDocuments.filename, status: schema.leaseDocuments.status })
    .from(schema.leaseDocuments)
    .where(and(eq(schema.leaseDocuments.orgId, user.orgId), eq(schema.leaseDocuments.dealId, deal.id)))
    .orderBy(desc(schema.leaseDocuments.createdAt));
  const stalled = isStalled(deal.stage, deal.lastActivityAt);

  return (
    <>
      <PageHeader
        eyebrow={deal.client?.company ?? deal.client?.name ?? "Deal"}
        title={deal.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <StageBadge stage={deal.stage} />
            {stalled ? <span className="badge badge-coral">{daysSince(deal.lastActivityAt)} days without activity</span> : null}
            <span className="text-faint">Owner: {deal.owner?.name ?? "—"}</span>
          </span>
        }
        actions={
          canEdit ? (
            <Link className="btn" href={`/deals/${deal.id}/edit`}>
              Edit deal
            </Link>
          ) : null
        }
      />

      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          <Section title="Requirement">
            <DefList
              items={[
                ["Client", deal.client ? `${deal.client.name}${deal.client.company ? ` · ${deal.client.company}` : ""}` : "—"],
                ["Target market", deal.targetMarket ?? "—"],
                ["Size", deal.sizeMinRsf || deal.sizeMaxRsf ? `${sf(deal.sizeMinRsf)} – ${sf(deal.sizeMaxRsf)}` : "—"],
                ["Budget", deal.budgetPsf != null ? `${money(deal.budgetPsf)}/RSF/yr` : "—"],
                ["Target move-in", date(deal.targetMoveIn)],
                ["Current lease expiry", date(deal.currentLeaseExpiry)],
              ]}
            />
            {deal.requirements ? <p className="mt-4 text-sm whitespace-pre-wrap text-muted">{deal.requirements}</p> : null}
          </Section>

          <Section title="Market surveys">
            {deal.surveys.length ? (
              <ul className="mb-4 divide-y divide-line">
                {deal.surveys.map((s) => (
                  <li key={s.id} className="flex items-center justify-between py-2.5">
                    <Link className="font-medium hover:underline" href={`/surveys/${s.id}`}>
                      {s.title}
                    </Link>
                    <span className={s.published ? "badge badge-green" : "badge"}>{s.published ? "Shared" : "Draft"}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mb-4">
                <Empty>No surveys yet. Build one from your property library and share a branded link.</Empty>
              </div>
            )}
            {canEdit ? (
              <ActionForm action={createSurveyAction.bind(null, deal.id)} className="flex flex-wrap items-end gap-2">
                <div className="min-w-56 flex-1">
                  <Field label="New survey title" name="title" required placeholder="Round 1 — downtown options" />
                </div>
                <SubmitButton className="btn">Create survey</SubmitButton>
              </ActionForm>
            ) : null}
          </Section>

          <Section title="Financial analyses">
            {deal.analyses.length ? (
              <ul className="mb-4 divide-y divide-line">
                {deal.analyses.map((a) => (
                  <li key={a.id} className="flex items-center justify-between py-2.5">
                    <Link className="font-medium hover:underline" href={`/analyses/${a.id}`}>
                      {a.name}
                    </Link>
                    <span className="text-xs text-faint">updated {relative(a.updatedAt)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mb-4">
                <Empty>Compare landlord proposals on net present cost and net effective rent.</Empty>
              </div>
            )}
            {canEdit ? (
              <ActionForm action={createAnalysisAction.bind(null, deal.id)} className="flex flex-wrap items-end gap-2">
                <div className="min-w-56 flex-1">
                  <Field label="New comparison name" name="name" placeholder="Proposal round 1" />
                </div>
                <SubmitButton className="btn">Create analysis</SubmitButton>
              </ActionForm>
            ) : null}
          </Section>

          <Section
            title="Leases & documents"
            actions={
              canEdit ? (
                <Link className="btn btn-sm" href={`/leases?deal=${deal.id}`}>
                  Upload lease
                </Link>
              ) : null
            }
          >
            {leases.length ? (
              <ul className="divide-y divide-line">
                {leases.map((l) => (
                  <li key={l.id} className="flex items-center justify-between py-2.5">
                    <Link className="hover:underline" href={`/leases/${l.id}`}>
                      {l.filename}
                    </Link>
                    <span className="badge">{l.status}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No documents for this deal.</Empty>
            )}
          </Section>
        </div>

        <div className="space-y-5">
          {canEdit ? <Copilot dealId={deal.id} enabled={aiConfigured()} /> : null}

          <Section title="Activity">
            {canEdit ? (
              <ActionForm action={addNoteAction.bind(null, deal.id)} resetOnSuccess className="mb-4 space-y-2">
                <label className="block">
                  <span className="sr-only">Activity</span>
                  <textarea className="textarea min-h-20" name="body" required placeholder="Log a call, tour, or proposal…" />
                </label>
                <div className="flex gap-2">
                  <select className="select w-auto" name="type" aria-label="Activity type" defaultValue="note">
                    <option value="note">Note</option>
                    <option value="tour">Tour</option>
                    <option value="proposal">Proposal</option>
                  </select>
                  <SubmitButton className="btn">Log</SubmitButton>
                </div>
              </ActionForm>
            ) : null}
            <ol className="space-y-3">
              {deal.activities.map((a) => (
                <li key={a.id} className="text-sm">
                  <div className="flex items-center gap-2 text-xs text-faint">
                    <span className={a.type === "client_feedback" ? "badge badge-green" : a.type === "ai" ? "badge badge-blue" : "badge"}>
                      {ACTIVITY_LABEL[a.type]}
                    </span>
                    <span>{a.user?.name ?? "Client"}</span>
                    <span>· {relative(a.createdAt)}</span>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap">{a.body}</p>
                </li>
              ))}
            </ol>
          </Section>
        </div>
      </div>
    </>
  );
}
