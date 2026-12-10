"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getLease, getLeaseBytes, setLeaseResult, uploadLease } from "@/lib/dal/documents";
import { abstractLease } from "@/lib/ai/services";
import { addActivity } from "@/lib/dal/deals";
import { AiError } from "@/lib/ai/client";
import { toFormState, type FormState } from "./state";

export async function uploadLeaseAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("broker");
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a PDF first." };
  const dealId = String(fd.get("dealId") || "") || null;
  let id: string;
  try {
    id = (await uploadLease(user, { filename: file.name, bytes: Buffer.from(await file.arrayBuffer()), dealId })).id;
  } catch (err) {
    return toFormState(err);
  }
  revalidatePath("/leases");
  redirect(`/leases/${id}`);
}

export async function abstractLeaseAction(id: string, _: FormState): Promise<FormState> {
  const user = await requireUser("broker");
  try {
    const meta = await getLease(user, id);
    const { content, filename } = await getLeaseBytes(user, id);
    await setLeaseResult(user, id, { status: "processing" });
    try {
      const abstract = await abstractLease(user, content, filename);
      await setLeaseResult(user, id, { status: "done", abstract });
      if (meta.dealId) await addActivity(user, meta.dealId, "ai", `Lease abstract generated for ${filename}.`);
    } catch (err) {
      await setLeaseResult(user, id, {
        status: "error",
        error: err instanceof AiError ? err.message : "Abstraction failed.",
      });
      throw err;
    }
  } catch (err) {
    revalidatePath(`/leases/${id}`);
    return toFormState(err);
  }
  revalidatePath(`/leases/${id}`);
  return { ok: "Abstract ready. Verify key terms against the source before sharing." };
}
