import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { assertRole, NotFoundError, type Ctx } from "@/lib/auth/roles";
import { audit } from "./audit";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || null);

export const ContactSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(160),
  company: optionalText(160),
  email: z
    .string()
    .trim()
    .max(200)
    .optional()
    .refine((v) => !v || z.email().safeParse(v).success, "Enter a valid email")
    .transform((v) => v || null),
  phone: optionalText(60),
  kind: z.enum(["client", "landlord", "broker", "vendor", "other"]),
  notes: optionalText(4000),
});

export async function listContacts(ctx: Ctx) {
  const db = await getDb();
  return db
    .select()
    .from(schema.contacts)
    .where(eq(schema.contacts.orgId, ctx.orgId))
    .orderBy(asc(schema.contacts.name));
}

export async function getContact(ctx: Ctx, id: string) {
  const db = await getDb();
  const row = await db.query.contacts.findFirst({
    where: and(eq(schema.contacts.id, id), eq(schema.contacts.orgId, ctx.orgId)),
  });
  if (!row) throw new NotFoundError("Contact not found.");
  return row;
}

export async function createContact(ctx: Ctx, input: unknown) {
  assertRole(ctx, "broker");
  const data = ContactSchema.parse(input);
  const db = await getDb();
  const [row] = await db
    .insert(schema.contacts)
    .values({ ...data, orgId: ctx.orgId })
    .returning();
  await audit(ctx, "contact.create", "contact", row.id);
  return row;
}

export async function updateContact(ctx: Ctx, id: string, input: unknown) {
  assertRole(ctx, "broker");
  const data = ContactSchema.parse(input);
  const db = await getDb();
  const rows = await db
    .update(schema.contacts)
    .set(data)
    .where(and(eq(schema.contacts.id, id), eq(schema.contacts.orgId, ctx.orgId)))
    .returning({ id: schema.contacts.id });
  if (!rows.length) throw new NotFoundError("Contact not found.");
}
