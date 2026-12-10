import { and, asc, eq, inArray, max } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { assertRole, NotFoundError, type Ctx } from "@/lib/auth/roles";
import { newToken } from "@/lib/auth/tokens";
import { audit } from "./audit";
import { addActivity } from "./deals";

export const SurveySchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(160),
  intro: z
    .string()
    .trim()
    .max(4000)
    .optional()
    .transform((v) => v || null),
});

async function ownedDeal(ctx: Ctx, dealId: string) {
  const db = await getDb();
  const deal = await db.query.deals.findFirst({
    where: and(eq(schema.deals.id, dealId), eq(schema.deals.orgId, ctx.orgId)),
    columns: { id: true, name: true },
  });
  if (!deal) throw new NotFoundError("Deal not found.");
  return deal;
}

export async function createSurvey(ctx: Ctx, dealId: string, input: unknown) {
  assertRole(ctx, "broker");
  await ownedDeal(ctx, dealId);
  const data = SurveySchema.parse(input);
  const db = await getDb();
  const [survey] = await db
    .insert(schema.surveys)
    .values({ ...data, orgId: ctx.orgId, dealId, shareToken: newToken(24) })
    .returning();
  await addActivity(ctx, dealId, "note", `Market survey "${data.title}" created.`);
  await audit(ctx, "survey.create", "survey", survey.id);
  return survey;
}

export async function getSurvey(ctx: Ctx, surveyId: string) {
  const db = await getDb();
  const survey = await db.query.surveys.findFirst({
    where: and(eq(schema.surveys.id, surveyId), eq(schema.surveys.orgId, ctx.orgId)),
    with: {
      deal: { columns: { id: true, name: true } },
      items: { orderBy: [asc(schema.surveyItems.position)], with: { property: true } },
    },
  });
  if (!survey) throw new NotFoundError("Survey not found.");
  return survey;
}

export async function updateSurvey(ctx: Ctx, surveyId: string, input: unknown) {
  assertRole(ctx, "broker");
  const data = SurveySchema.parse(input);
  const db = await getDb();
  const rows = await db
    .update(schema.surveys)
    .set(data)
    .where(and(eq(schema.surveys.id, surveyId), eq(schema.surveys.orgId, ctx.orgId)))
    .returning({ id: schema.surveys.id });
  if (!rows.length) throw new NotFoundError("Survey not found.");
}

export async function setSurveyPublished(ctx: Ctx, surveyId: string, published: boolean) {
  assertRole(ctx, "broker");
  const db = await getDb();
  const rows = await db
    .update(schema.surveys)
    .set({ published })
    .where(and(eq(schema.surveys.id, surveyId), eq(schema.surveys.orgId, ctx.orgId)))
    .returning({ dealId: schema.surveys.dealId, title: schema.surveys.title });
  if (!rows.length) throw new NotFoundError("Survey not found.");
  await addActivity(
    ctx,
    rows[0].dealId,
    "note",
    published ? `Survey "${rows[0].title}" shared with client.` : `Survey "${rows[0].title}" unpublished.`,
  );
}

/** Invalidates the old client link and returns a fresh one. */
export async function rotateShareToken(ctx: Ctx, surveyId: string) {
  assertRole(ctx, "broker");
  const db = await getDb();
  const rows = await db
    .update(schema.surveys)
    .set({ shareToken: newToken(24) })
    .where(and(eq(schema.surveys.id, surveyId), eq(schema.surveys.orgId, ctx.orgId)))
    .returning({ id: schema.surveys.id });
  if (!rows.length) throw new NotFoundError("Survey not found.");
}

export async function addPropertiesToSurvey(ctx: Ctx, surveyId: string, propertyIds: string[]) {
  assertRole(ctx, "broker");
  await getSurvey(ctx, surveyId);
  const ids = z.array(z.uuid()).max(500).parse(propertyIds);
  if (!ids.length) return;
  const db = await getDb();
  const unique = [...new Set(ids)];
  const valid = (
    await db
      .select({ id: schema.properties.id })
      .from(schema.properties)
      .where(and(eq(schema.properties.orgId, ctx.orgId), inArray(schema.properties.id, unique)))
  ).map((p) => p.id);
  if (valid.length !== unique.length) throw new NotFoundError("One or more properties were not found.");
  const [{ top }] = await db
    .select({ top: max(schema.surveyItems.position) })
    .from(schema.surveyItems)
    .where(eq(schema.surveyItems.surveyId, surveyId));
  let pos = (top ?? -1) + 1;
  await db
    .insert(schema.surveyItems)
    .values(valid.map((propertyId) => ({ orgId: ctx.orgId, surveyId, propertyId, position: pos++ })))
    .onConflictDoNothing();
}

export async function removeSurveyItem(ctx: Ctx, itemId: string) {
  assertRole(ctx, "broker");
  const db = await getDb();
  await db
    .delete(schema.surveyItems)
    .where(and(eq(schema.surveyItems.id, itemId), eq(schema.surveyItems.orgId, ctx.orgId)));
}

export async function setBrokerNote(ctx: Ctx, itemId: string, note: string) {
  assertRole(ctx, "broker");
  const text = z.string().trim().max(2000).parse(note);
  const db = await getDb();
  await db
    .update(schema.surveyItems)
    .set({ brokerNote: text || null })
    .where(and(eq(schema.surveyItems.id, itemId), eq(schema.surveyItems.orgId, ctx.orgId)));
}

// ── Client-facing (token-authenticated, no user session) ────────────────────

const TokenSchema = z.string().regex(/^[A-Za-z0-9_-]{20,64}$/);

export async function getPublicSurvey(token: string) {
  if (!TokenSchema.safeParse(token).success) return null;
  const db = await getDb();
  const survey = await db.query.surveys.findFirst({
    where: and(eq(schema.surveys.shareToken, token), eq(schema.surveys.published, true)),
    with: {
      deal: { columns: { name: true } },
      items: { orderBy: [asc(schema.surveyItems.position)], with: { property: true } },
    },
  });
  if (!survey) return null;
  const org = await db.query.organizations.findFirst({ where: eq(schema.organizations.id, survey.orgId) });
  if (!org) return null;
  return {
    survey,
    brand: {
      name: org.brandName,
      primaryColor: org.primaryColor,
      accentColor: org.accentColor,
      logoUrl: org.logoUrl,
      replyToEmail: org.replyToEmail,
    },
  };
}

export const FeedbackSchema = z.object({
  status: z.enum(["none", "interested", "shortlist", "rejected"]),
  comment: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .transform((v) => v || null),
});

const STATUS_LABEL = { none: "cleared their rating", interested: "is interested in", shortlist: "shortlisted", rejected: "passed on" };

export async function submitClientFeedback(token: string, itemId: string, input: unknown) {
  const data = FeedbackSchema.parse(input);
  const found = await getPublicSurvey(token);
  if (!found) throw new NotFoundError("This survey link is no longer active.");
  const item = found.survey.items.find((i) => i.id === itemId);
  if (!item) throw new NotFoundError("Property not found in this survey.");
  const db = await getDb();
  await db
    .update(schema.surveyItems)
    .set({ clientStatus: data.status, clientComment: data.comment, clientUpdatedAt: new Date() })
    .where(eq(schema.surveyItems.id, item.id));
  const summary = `Client ${STATUS_LABEL[data.status]} ${item.property.name}${data.comment ? `: "${data.comment}"` : "."}`;
  await db.insert(schema.dealActivities).values({
    orgId: found.survey.orgId,
    dealId: found.survey.dealId,
    type: "client_feedback",
    body: summary,
  });
  await db.update(schema.deals).set({ lastActivityAt: new Date() }).where(eq(schema.deals.id, found.survey.dealId));
}
