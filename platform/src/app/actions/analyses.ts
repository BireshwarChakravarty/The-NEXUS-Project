"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { createAnalysis, getAnalysis, saveAnalysis, setAnalysisNarrative } from "@/lib/dal/analyses";
import { compareLeases, summarizeComparison } from "@/lib/finance/lease-model";
import { narrateComparison } from "@/lib/ai/services";
import { toFormState, type FormState } from "./state";

export async function createAnalysisAction(dealId: string, _: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("broker");
  let id: string;
  try {
    id = (await createAnalysis(user, dealId, String(fd.get("name") || "Lease comparison"))).id;
  } catch (err) {
    return toFormState(err);
  }
  redirect(`/analyses/${id}`);
}

export async function saveAnalysisAction(id: string, inputs: unknown): Promise<FormState> {
  const user = await requireUser("broker");
  try {
    await saveAnalysis(user, id, inputs);
  } catch (err) {
    return toFormState(err);
  }
  revalidatePath(`/analyses/${id}`);
  return { ok: "Saved." };
}

export async function narrateAction(id: string, inputs: unknown): Promise<FormState> {
  const user = await requireUser("broker");
  try {
    await saveAnalysis(user, id, inputs);
    const a = await getAnalysis(user, id);
    const rows = compareLeases(a.inputs.proposals, a.inputs.options);
    const narrative = await narrateComparison(user, summarizeComparison(rows, a.inputs.options));
    await setAnalysisNarrative(user, id, JSON.stringify(narrative));
    revalidatePath(`/analyses/${id}`);
    return { ok: "Narrative written.", data: narrative };
  } catch (err) {
    return toFormState(err);
  }
}
