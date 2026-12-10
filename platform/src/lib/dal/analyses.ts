import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { assertRole, NotFoundError, type Ctx } from "@/lib/auth/roles";
import {
  AnalysisOptionsSchema,
  blankProposal,
  DEFAULT_OPTIONS,
  LeaseProposalSchema,
} from "@/lib/finance/lease-model";
import { audit } from "./audit";

export const AnalysisInputsSchema = z.object({
  options: AnalysisOptionsSchema,
  proposals: z.array(LeaseProposalSchema).min(1).max(6),
});
export type AnalysisInputs = z.infer<typeof AnalysisInputsSchema>;

export async function createAnalysis(ctx: Ctx, dealId: string, name: string) {
  assertRole(ctx, "broker");
  const db = await getDb();
  const deal = await db.query.deals.findFirst({
    where: and(eq(schema.deals.id, dealId), eq(schema.deals.orgId, ctx.orgId)),
    columns: { id: true, sizeMaxRsf: true, sizeMinRsf: true },
  });
  if (!deal) throw new NotFoundError("Deal not found.");
  const rsf = deal.sizeMaxRsf ?? deal.sizeMinRsf ?? 10000;
  const inputs: AnalysisInputs = {
    options: DEFAULT_OPTIONS,
    proposals: [
      { ...blankProposal("Option A"), rsf },
      { ...blankProposal("Option B"), rsf, baseRentPsf: 36, leaseType: "NNN", tiAllowancePsf: 40 },
    ],
  };
  const [row] = await db
    .insert(schema.analyses)
    .values({ orgId: ctx.orgId, dealId, name: z.string().trim().min(1).max(160).parse(name), inputs })
    .returning({ id: schema.analyses.id });
  await audit(ctx, "analysis.create", "analysis", row.id);
  return row;
}

export async function getAnalysis(ctx: Ctx, id: string) {
  const db = await getDb();
  const row = await db.query.analyses.findFirst({
    where: and(eq(schema.analyses.id, id), eq(schema.analyses.orgId, ctx.orgId)),
    with: { deal: { columns: { id: true, name: true } } },
  });
  if (!row) throw new NotFoundError("Analysis not found.");
  return { ...row, inputs: AnalysisInputsSchema.parse(row.inputs) };
}

export async function saveAnalysis(ctx: Ctx, id: string, inputs: unknown) {
  assertRole(ctx, "broker");
  const parsed = AnalysisInputsSchema.parse(inputs);
  const db = await getDb();
  const rows = await db
    .update(schema.analyses)
    .set({ inputs: parsed, updatedAt: new Date() })
    .where(and(eq(schema.analyses.id, id), eq(schema.analyses.orgId, ctx.orgId)))
    .returning({ id: schema.analyses.id });
  if (!rows.length) throw new NotFoundError("Analysis not found.");
}

export async function setAnalysisNarrative(ctx: Ctx, id: string, narrative: string) {
  assertRole(ctx, "broker");
  const db = await getDb();
  await db
    .update(schema.analyses)
    .set({ narrative })
    .where(and(eq(schema.analyses.id, id), eq(schema.analyses.orgId, ctx.orgId)));
}
