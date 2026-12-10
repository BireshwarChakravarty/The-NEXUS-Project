import Link from "next/link";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getSurvey } from "@/lib/dal/surveys";
import { listProperties } from "@/lib/dal/properties";
import { hasRole, NotFoundError } from "@/lib/auth/roles";
import {
  addToSurveyAction,
  brokerNoteAction,
  generateCommentaryAction,
  publishAction,
  removeItemAction,
  rotateTokenAction,
  updateSurveyAction,
} from "@/app/actions/surveys";
import { ActionForm, CopyButton, Field, SubmitButton } from "@/components/forms";
import { Empty, PageHeader, Section } from "@/components/ui";
import { money, num } from "@/lib/format";
import { aiConfigured } from "@/lib/ai/client";

export const metadata: Metadata = { title: "Survey" };

const CLIENT_STATUS: Record<string, { label: string; cls: string }> = {
  none: { label: "No response", cls: "badge" },
  interested: { label: "Interested", cls: "badge badge-blue" },
  shortlist: { label: "Shortlisted", cls: "badge badge-green" },
  rejected: { label: "Passed", cls: "badge badge-coral" },
};

async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return process.env.NEXUS_PUBLIC_URL ?? `${proto}://${host}`;
}

export default async function SurveyPage({ params }: PageProps<"/surveys/[id]">) {
  const { id } = await params;
  const user = await requireUser();
  const survey = await getSurvey(user, id).catch((e) => {
    if (e instanceof NotFoundError) notFound();
    throw e;
  });
  const canEdit = hasRole(user.role, "broker");
  const library = canEdit ? await listProperties(user) : [];
  const inSurvey = new Set(survey.items.map((i) => i.propertyId));
  const available = library.filter((p) => !inSurvey.has(p.id));
  const shareUrl = `${await origin()}/s/${survey.shareToken}`;

  return (
    <>
      <PageHeader
        eyebrow={
          <Link className="hover:underline" href={`/deals/${survey.deal.id}`}>
            ← {survey.deal.name}
          </Link>
        }
        title={survey.title}
        description={`${survey.items.length} propert${survey.items.length === 1 ? "y" : "ies"} · branded as ${user.org.brandName}`}
        actions={
          canEdit ? (
            <form action={publishAction.bind(null, survey.id, !survey.published)}>
              <SubmitButton className={survey.published ? "btn" : "btn btn-primary"}>
                {survey.published ? "Unpublish" : "Publish to client"}
              </SubmitButton>
            </form>
          ) : null
        }
      />

      {survey.published ? (
        <div className="card mb-5 flex flex-wrap items-center gap-3 p-4">
          <span className="badge badge-green">Live</span>
          <code className="min-w-0 flex-1 truncate font-mono text-xs text-muted">{shareUrl}</code>
          <CopyButton text={shareUrl} label="Copy client link" />
          <Link className="btn btn-sm" href={`/s/${survey.shareToken}`} target="_blank">
            Preview
          </Link>
          {canEdit ? (
            <form action={rotateTokenAction.bind(null, survey.id)}>
              <button className="btn btn-sm btn-danger" type="submit">
                Reset link
              </button>
            </form>
          ) : null}
        </div>
      ) : (
        <p className="alert alert-info mb-5">Draft: the client link works only after you publish.</p>
      )}

      <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <Section
            title="Properties"
            actions={
              canEdit && survey.items.length ? (
                <ActionForm action={generateCommentaryAction.bind(null, survey.id)} className="flex flex-col items-end gap-2">
                  <SubmitButton className="btn btn-sm" pendingText="Claude is writing…">
                    {aiConfigured() ? "✦ Write AI commentary" : "✦ AI commentary (needs API key)"}
                  </SubmitButton>
                </ActionForm>
              ) : null
            }
          >
            {survey.items.length === 0 ? (
              <Empty>Add properties from your library using the panel on the right.</Empty>
            ) : (
              <ol className="space-y-4">
                {survey.items.map((item, idx) => {
                  const p = item.property;
                  const st = CLIENT_STATUS[item.clientStatus];
                  return (
                    <li key={item.id} className="rounded-xl border border-line bg-surface p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-xs text-faint">#{idx + 1}</p>
                          <h3 className="text-base font-semibold tracking-tight">{p.name}</h3>
                          <p className="text-sm text-muted">{[p.address, p.city, p.submarket].filter(Boolean).join(" · ")}</p>
                        </div>
                        <span className={st.cls}>{st.label}</span>
                      </div>
                      <p className="mt-2 text-sm">
                        {p.availableRsf != null ? `${num(p.availableRsf)} RSF` : "Size TBC"} ·{" "}
                        {p.askingRentPsf != null ? `${money(p.askingRentPsf)}/RSF ${p.leaseType ?? ""}` : "Rent TBC"}
                        {p.buildingClass ? ` · Class ${p.buildingClass}` : ""}
                      </p>
                      {p.aiCommentary ? (
                        <div className="mt-3 rounded-lg border border-blue/25 bg-blue/5 p-3 text-sm">
                          <p className="font-semibold">{p.aiHeadline}</p>
                          <p className="mt-1 text-muted">{p.aiCommentary}</p>
                          {p.aiHighlights?.length ? (
                            <ul className="mt-2 flex flex-wrap gap-1.5">
                              {p.aiHighlights.map((h, i) => (
                                <li key={i} className="badge">
                                  {h}
                                </li>
                              ))}
                            </ul>
                          ) : null}
                        </div>
                      ) : null}
                      {item.clientComment ? (
                        <p className="mt-3 text-sm">
                          <span className="text-faint">Client: </span>&ldquo;{item.clientComment}&rdquo;
                        </p>
                      ) : null}
                      {canEdit ? (
                        <div className="mt-3 flex flex-wrap items-end gap-2">
                          <form action={brokerNoteAction.bind(null, survey.id, item.id)} className="flex min-w-60 flex-1 gap-2">
                            <label className="flex-1">
                              <span className="sr-only">Broker note</span>
                              <input
                                className="input"
                                name="note"
                                defaultValue={item.brokerNote ?? ""}
                                placeholder="Note shown to client (e.g. landlord flexible on TI)"
                              />
                            </label>
                            <button className="btn btn-sm" type="submit">
                              Save note
                            </button>
                          </form>
                          <form action={removeItemAction.bind(null, survey.id, item.id)}>
                            <button className="btn btn-sm btn-danger" type="submit">
                              Remove
                            </button>
                          </form>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
            )}
          </Section>
        </div>

        {canEdit ? (
          <div className="space-y-5">
            <Section title="Survey details">
              <ActionForm action={updateSurveyAction.bind(null, survey.id)}>
                <Field label="Title" name="title" required defaultValue={survey.title} />
                <label className="block">
                  <span className="label">Intro for client</span>
                  <textarea className="textarea min-h-24" name="intro" defaultValue={survey.intro ?? ""} />
                </label>
                <SubmitButton className="btn">Save</SubmitButton>
              </ActionForm>
            </Section>
            <Section title="Add from library">
              {available.length === 0 ? (
                <Empty>
                  {library.length ? "Every library property is already in this survey." : "Your library is empty."}{" "}
                  <Link className="link" href="/properties">
                    Manage properties
                  </Link>
                </Empty>
              ) : (
                <ActionForm action={addToSurveyAction.bind(null, survey.id)}>
                  <fieldset className="max-h-80 space-y-1.5 overflow-y-auto">
                    <legend className="sr-only">Properties</legend>
                    {available.map((p) => (
                      <label key={p.id} className="flex cursor-pointer gap-2 rounded-lg p-1.5 text-sm hover:bg-ink/5">
                        <input type="checkbox" name="propertyId" value={p.id} className="mt-1" />
                        <span>
                          <span className="font-medium">{p.name}</span>
                          <span className="block text-xs text-muted">
                            {p.submarket ?? p.city ?? ""} {p.availableRsf ? `· ${num(p.availableRsf)} RSF` : ""}
                          </span>
                        </span>
                      </label>
                    ))}
                  </fieldset>
                  <SubmitButton className="btn">Add selected</SubmitButton>
                </ActionForm>
              )}
            </Section>
          </div>
        ) : null}
      </div>
    </>
  );
}
