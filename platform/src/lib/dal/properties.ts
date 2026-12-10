import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { assertRole, NotFoundError, type Ctx } from "@/lib/auth/roles";
import type { PropertyRow } from "@/lib/csv";
import { audit } from "./audit";

const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || null);
const optNum = (min: number, max: number, int = false) =>
  z
    .union([z.literal(""), z.coerce.number().min(min).max(max)])
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : int ? Math.round(v) : v));

export const PropertySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200),
  address: z.string().trim().min(1, "Address is required").max(300),
  city: optText(120),
  submarket: optText(120),
  lat: optNum(-90, 90),
  lng: optNum(-180, 180),
  availableRsf: optNum(0, 10_000_000, true),
  askingRentPsf: optNum(0, 10_000),
  leaseType: optText(40),
  opexPsf: optNum(0, 10_000),
  buildingClass: optText(10),
  yearBuilt: optNum(1700, 2100, true),
  floors: optText(120),
  parkingRatio: optText(60),
  amenities: optText(2000),
  notes: optText(4000),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .refine((v) => !v || /^https:\/\//.test(v), "Image must be an https:// URL")
    .transform((v) => v || null),
});

export async function listProperties(ctx: Ctx) {
  const db = await getDb();
  return db
    .select()
    .from(schema.properties)
    .where(eq(schema.properties.orgId, ctx.orgId))
    .orderBy(desc(schema.properties.createdAt));
}

export async function getProperties(ctx: Ctx, ids: string[]) {
  if (!ids.length) return [];
  const db = await getDb();
  return db
    .select()
    .from(schema.properties)
    .where(and(eq(schema.properties.orgId, ctx.orgId), inArray(schema.properties.id, ids)));
}

export async function createProperty(ctx: Ctx, input: unknown) {
  assertRole(ctx, "broker");
  const data = PropertySchema.parse(input);
  const db = await getDb();
  const [row] = await db
    .insert(schema.properties)
    .values({ ...data, orgId: ctx.orgId })
    .returning();
  await audit(ctx, "property.create", "property", row.id);
  return row;
}

export async function importProperties(ctx: Ctx, rows: PropertyRow[]) {
  assertRole(ctx, "broker");
  if (!rows.length) return [];
  const db = await getDb();
  const inserted = await db
    .insert(schema.properties)
    .values(rows.map((r) => ({ ...r, orgId: ctx.orgId })))
    .returning({ id: schema.properties.id });
  await audit(ctx, "property.import", "property", String(inserted.length));
  return inserted.map((r) => r.id);
}

export async function setPropertyCommentary(
  ctx: Ctx,
  id: string,
  ai: { headline: string; commentary: string; highlights: string[] },
) {
  assertRole(ctx, "broker");
  const db = await getDb();
  const rows = await db
    .update(schema.properties)
    .set({ aiHeadline: ai.headline, aiCommentary: ai.commentary, aiHighlights: ai.highlights })
    .where(and(eq(schema.properties.id, id), eq(schema.properties.orgId, ctx.orgId)))
    .returning({ id: schema.properties.id });
  if (!rows.length) throw new NotFoundError("Property not found.");
}
