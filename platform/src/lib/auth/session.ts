import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { and, eq, gt } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { newToken, sha256 } from "./tokens";
import { hasRole, type Ctx } from "./roles";
import type { Role } from "@/db/schema";

export const SESSION_COOKIE = "nexus_session";
const SESSION_DAYS = 14;

export async function createSession(userId: string) {
  const db = await getDb();
  const token = newToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 864e5);
  await db.insert(schema.sessions).values({ id: sha256(token), userId, expiresAt });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.NEXUS_INSECURE_COOKIES !== "1",
    path: "/",
    expires: expiresAt,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    await db.delete(schema.sessions).where(eq(schema.sessions.id, sha256(token)));
  }
  jar.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
}

export interface CurrentUser extends Ctx {
  name: string;
  email: string;
  org: typeof schema.organizations.$inferSelect;
}

/** Resolves the signed-in user once per request, or null. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const db = await getDb();
  const rows = await db
    .select({ user: schema.users, org: schema.organizations })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
    .innerJoin(schema.organizations, eq(schema.organizations.id, schema.users.orgId))
    .where(and(eq(schema.sessions.id, sha256(token)), gt(schema.sessions.expiresAt, new Date())))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  return {
    userId: row.user.id,
    orgId: row.user.orgId,
    role: row.user.role,
    name: row.user.name,
    email: row.user.email,
    org: row.org,
  };
});

/** For pages and server actions: redirect to /login when signed out. */
export async function requireUser(minRole: Role = "viewer"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!hasRole(user.role, minRole)) redirect("/dashboard?denied=1");
  return user;
}
