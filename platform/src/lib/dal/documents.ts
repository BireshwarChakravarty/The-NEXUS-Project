import { and, desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { assertRole, NotFoundError, type Ctx } from "@/lib/auth/roles";
import { audit } from "./audit";

/** Anthropic's request cap is 32 MB including base64 overhead (~4/3), so stay well under. */
export const MAX_PDF_BYTES = 20 * 1024 * 1024;

export class InvalidDocumentError extends Error {}

export function assertPdf(bytes: Buffer, filename: string) {
  if (bytes.length === 0) throw new InvalidDocumentError("The file is empty.");
  if (bytes.length > MAX_PDF_BYTES) throw new InvalidDocumentError("PDFs must be 20 MB or smaller.");
  if (bytes.subarray(0, 5).toString("latin1") !== "%PDF-")
    throw new InvalidDocumentError(`${filename} is not a PDF.`);
}

export async function uploadLease(
  ctx: Ctx,
  input: { filename: string; bytes: Buffer; dealId: string | null },
) {
  assertRole(ctx, "broker");
  assertPdf(input.bytes, input.filename);
  const db = await getDb();
  if (input.dealId) {
    const deal = await db.query.deals.findFirst({
      where: and(eq(schema.deals.id, input.dealId), eq(schema.deals.orgId, ctx.orgId)),
      columns: { id: true },
    });
    if (!deal) throw new NotFoundError("Deal not found.");
  }
  const [row] = await db
    .insert(schema.leaseDocuments)
    .values({
      orgId: ctx.orgId,
      dealId: input.dealId,
      uploadedBy: ctx.userId,
      filename: input.filename.slice(0, 200),
      mediaType: "application/pdf",
      sizeBytes: input.bytes.length,
      content: input.bytes,
    })
    .returning({ id: schema.leaseDocuments.id });
  await audit(ctx, "lease.upload", "lease_document", row.id);
  return row;
}

const listColumns = {
  id: schema.leaseDocuments.id,
  filename: schema.leaseDocuments.filename,
  sizeBytes: schema.leaseDocuments.sizeBytes,
  status: schema.leaseDocuments.status,
  dealId: schema.leaseDocuments.dealId,
  createdAt: schema.leaseDocuments.createdAt,
};

export async function listLeases(ctx: Ctx) {
  const db = await getDb();
  return db
    .select(listColumns)
    .from(schema.leaseDocuments)
    .where(eq(schema.leaseDocuments.orgId, ctx.orgId))
    .orderBy(desc(schema.leaseDocuments.createdAt));
}

/** Metadata and abstract, without the file bytes. */
export async function getLease(ctx: Ctx, id: string) {
  const db = await getDb();
  const [row] = await db
    .select({ ...listColumns, abstract: schema.leaseDocuments.abstract, error: schema.leaseDocuments.error })
    .from(schema.leaseDocuments)
    .where(and(eq(schema.leaseDocuments.id, id), eq(schema.leaseDocuments.orgId, ctx.orgId)));
  if (!row) throw new NotFoundError("Lease not found.");
  return row;
}

export async function getLeaseBytes(ctx: Ctx, id: string) {
  const db = await getDb();
  const [row] = await db
    .select({ content: schema.leaseDocuments.content, filename: schema.leaseDocuments.filename })
    .from(schema.leaseDocuments)
    .where(and(eq(schema.leaseDocuments.id, id), eq(schema.leaseDocuments.orgId, ctx.orgId)));
  if (!row) throw new NotFoundError("Lease not found.");
  return row;
}

export async function setLeaseResult(
  ctx: Ctx,
  id: string,
  result: { status: "processing" | "done" | "error"; abstract?: unknown; error?: string | null },
) {
  const db = await getDb();
  await db
    .update(schema.leaseDocuments)
    .set({
      status: result.status,
      ...(result.abstract !== undefined ? { abstract: result.abstract } : {}),
      error: result.error ?? null,
    })
    .where(and(eq(schema.leaseDocuments.id, id), eq(schema.leaseDocuments.orgId, ctx.orgId)));
}
