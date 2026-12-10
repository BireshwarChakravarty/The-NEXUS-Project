import { and, asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { DEAL_STAGES, type DealStage } from "@/db/schema";
import { assertRole, NotFoundError, type Ctx } from "@/lib/auth/roles";
import { STAGE_META } from "@/lib/stages";
import { audit } from "./audit";

const optInt = z
  .union([z.literal(""), z.coerce.number().int().min(0).max(100_000_000)])
  .optional()
  .transform((v) => (v === "" || v === undefined ? null : v));
const optNum = z
  .union([z.literal(""), z.coerce.number().min(0).max(100_000)])
  .optional()
  .transform((v) => (v === "" || v === undefined ? null : v));
const optDate = z
  .union([z.literal(""), z.iso.date()])
  .optional()
  .transform((v) => v || null);
const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || null);

export const DealSchema = z.object({
  name: z.string().trim().min(1, "Deal name is required").max(160),
  clientContactId: z
    .union([z.literal(""), z.uuid()])
    .optional()
    .transform((v) => v || null),
  stage: z.enum(DEAL_STAGES).default("prospect"),
  targetMarket: optText(200),
  sizeMinRsf: optInt,
  sizeMaxRsf: optInt,
  budgetPsf: optNum,
  targetMoveIn: optDate,
  currentLeaseExpiry: optDate,
  requirements: optText(8000),
});
export type DealInput = z.input<typeof DealSchema>;

async function assertContactInOrg(ctx: Ctx, contactId: string | null) {
  if (!contactId) return;
  const db = await getDb();
  const c = await db.query.contacts.findFirst({
    where: and(eq(schema.contacts.id, contactId), eq(schema.contacts.orgId, ctx.orgId)),
    columns: { id: true },
  });
  if (!c) throw new NotFoundError("Client contact not found.");
}

export async function listDeals(ctx: Ctx) {
  const db = await getDb();
  return db.query.deals.findMany({
    where: eq(schema.deals.orgId, ctx.orgId),
    with: { client: { columns: { id: true, name: true, company: true } }, owner: { columns: { name: true } } },
    orderBy: [desc(schema.deals.lastActivityAt)],
  });
}

export async function getDeal(ctx: Ctx, id: string) {
  const db = await getDb();
  const deal = await db.query.deals.findFirst({
    where: and(eq(schema.deals.id, id), eq(schema.deals.orgId, ctx.orgId)),
    with: {
      client: true,
      owner: { columns: { id: true, name: true } },
      activities: {
        orderBy: [desc(schema.dealActivities.createdAt)],
        limit: 50,
        with: { user: { columns: { name: true } } },
      },
      surveys: { orderBy: [asc(schema.surveys.createdAt)] },
      analyses: {
        orderBy: [desc(schema.analyses.updatedAt)],
        columns: { id: true, name: true, updatedAt: true },
      },
    },
  });
  if (!deal) throw new NotFoundError("Deal not found.");
  return deal;
}

export async function createDeal(ctx: Ctx, input: unknown) {
  assertRole(ctx, "broker");
  const data = DealSchema.parse(input);
  await assertContactInOrg(ctx, data.clientContactId);
  const db = await getDb();
  const [deal] = await db
    .insert(schema.deals)
    .values({ ...data, orgId: ctx.orgId, ownerUserId: ctx.userId })
    .returning();
  await addActivity(ctx, deal.id, "note", "Deal created.");
  await audit(ctx, "deal.create", "deal", deal.id);
  return deal;
}

export async function updateDeal(ctx: Ctx, id: string, input: unknown) {
  assertRole(ctx, "broker");
  const data = DealSchema.parse(input);
  await assertContactInOrg(ctx, data.clientContactId);
  const before = await getDeal(ctx, id);
  const db = await getDb();
  await db
    .update(schema.deals)
    .set(data)
    .where(and(eq(schema.deals.id, id), eq(schema.deals.orgId, ctx.orgId)));
  if (before.stage !== data.stage) {
    await addActivity(
      ctx,
      id,
      "stage_change",
      `Stage moved from ${STAGE_META[before.stage].label} to ${STAGE_META[data.stage].label}.`,
    );
  }
  await audit(ctx, "deal.update", "deal", id);
}

export async function setDealStage(ctx: Ctx, id: string, stage: DealStage) {
  assertRole(ctx, "broker");
  const parsed = z.enum(DEAL_STAGES).parse(stage);
  const before = await getDeal(ctx, id);
  if (before.stage === parsed) return;
  const db = await getDb();
  await db
    .update(schema.deals)
    .set({ stage: parsed })
    .where(and(eq(schema.deals.id, id), eq(schema.deals.orgId, ctx.orgId)));
  await addActivity(
    ctx,
    id,
    "stage_change",
    `Stage moved from ${STAGE_META[before.stage].label} to ${STAGE_META[parsed].label}.`,
  );
}

export async function addActivity(
  ctx: Ctx,
  dealId: string,
  type: (typeof schema.activityTypeEnum.enumValues)[number],
  body: string,
) {
  assertRole(ctx, "broker");
  const text = z.string().trim().min(1, "Write something first").max(8000).parse(body);
  const db = await getDb();
  const deal = await db.query.deals.findFirst({
    where: and(eq(schema.deals.id, dealId), eq(schema.deals.orgId, ctx.orgId)),
    columns: { id: true },
  });
  if (!deal) throw new NotFoundError("Deal not found.");
  await db.insert(schema.dealActivities).values({ orgId: ctx.orgId, dealId, userId: ctx.userId, type, body: text });
  await db.update(schema.deals).set({ lastActivityAt: new Date() }).where(eq(schema.deals.id, dealId));
}
