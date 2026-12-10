import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { Ctx } from "@/lib/auth/roles";

export async function audit(ctx: Ctx, action: string, entity: string, entityId?: string) {
  const db = await getDb();
  await db.insert(schema.auditEvents).values({
    orgId: ctx.orgId,
    userId: ctx.userId,
    action,
    entity,
    entityId: entityId ?? null,
  });
}

export async function recordAiRun(
  ctx: Ctx,
  run: {
    service: string;
    model: string;
    status: "ok" | "error" | "refused";
    inputTokens?: number;
    outputTokens?: number;
    durationMs: number;
    error?: string;
  },
) {
  const db = await getDb();
  await db.insert(schema.aiRuns).values({
    orgId: ctx.orgId,
    userId: ctx.userId,
    service: run.service,
    model: run.model,
    status: run.status,
    inputTokens: run.inputTokens ?? null,
    outputTokens: run.outputTokens ?? null,
    durationMs: run.durationMs,
    error: run.error ?? null,
  });
}

export async function recentAiRuns(ctx: Ctx, limit = 20) {
  const db = await getDb();
  return db
    .select()
    .from(schema.aiRuns)
    .where(eq(schema.aiRuns.orgId, ctx.orgId))
    .orderBy(desc(schema.aiRuns.createdAt))
    .limit(limit);
}
