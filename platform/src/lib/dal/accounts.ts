import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { assertRole, type Ctx } from "@/lib/auth/roles";
import { audit } from "./audit";

export const SignUpSchema = z.object({
  orgName: z.string().trim().min(2, "Brokerage name is too short").max(120),
  name: z.string().trim().min(1, "Your name is required").max(120),
  email: z.email("Enter a valid email").trim().toLowerCase(),
  password: z.string().min(10, "Use at least 10 characters").max(200),
});

export class EmailTakenError extends Error {
  constructor() {
    super("An account with that email already exists.");
  }
}

/** Creates a brokerage (tenant) and its first admin user. */
export async function signUp(input: unknown) {
  const data = SignUpSchema.parse(input);
  const db = await getDb();
  const existing = await db.query.users.findFirst({ where: eq(schema.users.email, data.email) });
  if (existing) throw new EmailTakenError();
  const passwordHash = await hashPassword(data.password);
  return db.transaction(async (tx) => {
    const [org] = await tx
      .insert(schema.organizations)
      .values({ name: data.orgName, brandName: data.orgName })
      .returning();
    const [user] = await tx
      .insert(schema.users)
      .values({ orgId: org.id, email: data.email, name: data.name, passwordHash, role: "admin" })
      .returning();
    return { org, user };
  });
}

export async function authenticate(email: string, password: string) {
  const db = await getDb();
  const user = await db.query.users.findFirst({
    where: eq(schema.users.email, email.trim().toLowerCase()),
  });
  // Always run a hash comparison so response time doesn't reveal which emails exist.
  const ok = await verifyPassword(password, user?.passwordHash ?? "scrypt$00$00");
  return ok && user ? user : null;
}

export async function listUsers(ctx: Ctx) {
  const db = await getDb();
  return db
    .select({
      id: schema.users.id,
      name: schema.users.name,
      email: schema.users.email,
      role: schema.users.role,
      createdAt: schema.users.createdAt,
    })
    .from(schema.users)
    .where(eq(schema.users.orgId, ctx.orgId))
    .orderBy(asc(schema.users.createdAt));
}

export const AddUserSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.email().trim().toLowerCase(),
  role: z.enum(["admin", "broker", "viewer"]),
  password: z.string().min(10, "Temporary password must be at least 10 characters").max(200),
});

export async function addUser(ctx: Ctx, input: unknown) {
  assertRole(ctx, "admin");
  const data = AddUserSchema.parse(input);
  const db = await getDb();
  const existing = await db.query.users.findFirst({ where: eq(schema.users.email, data.email) });
  if (existing) throw new EmailTakenError();
  const [user] = await db
    .insert(schema.users)
    .values({
      orgId: ctx.orgId,
      name: data.name,
      email: data.email,
      role: data.role,
      passwordHash: await hashPassword(data.password),
    })
    .returning({ id: schema.users.id });
  await audit(ctx, "user.add", "user", user.id);
  return user;
}

const HEX = /^#[0-9a-fA-F]{6}$/;
export const BrandingSchema = z.object({
  brandName: z.string().trim().min(1).max(120),
  primaryColor: z.string().regex(HEX, "Use a hex colour like #2B50D9"),
  accentColor: z.string().regex(HEX, "Use a hex colour like #0F6B5C"),
  logoUrl: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === "" || /^https:\/\//.test(v), "Logo must be an https:// URL")
    .transform((v) => v || null),
  replyToEmail: z
    .string()
    .trim()
    .max(200)
    .refine((v) => v === "" || z.email().safeParse(v).success, "Enter a valid email")
    .transform((v) => v || null),
});

export async function updateBranding(ctx: Ctx, input: unknown) {
  assertRole(ctx, "admin");
  const data = BrandingSchema.parse(input);
  const db = await getDb();
  await db.update(schema.organizations).set(data).where(eq(schema.organizations.id, ctx.orgId));
  await audit(ctx, "org.branding", "organization", ctx.orgId);
}
