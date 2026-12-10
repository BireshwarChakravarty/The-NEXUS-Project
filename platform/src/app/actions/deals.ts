"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { addActivity, createDeal, setDealStage, updateDeal } from "@/lib/dal/deals";
import { createContact } from "@/lib/dal/contacts";
import type { DealStage } from "@/db/schema";
import { formObject, toFormState, type FormState } from "./state";

export async function createDealAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("broker");
  let id: string;
  try {
    const input = formObject(fd);
    // Allow creating the client inline.
    if (!input.clientContactId && input.newClientName?.trim()) {
      const c = await createContact(user, { name: input.newClientName, company: input.newClientCompany, kind: "client" });
      input.clientContactId = c.id;
    }
    id = (await createDeal(user, input)).id;
  } catch (err) {
    return toFormState(err);
  }
  revalidatePath("/deals");
  redirect(`/deals/${id}`);
}

export async function updateDealAction(dealId: string, _: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("broker");
  try {
    await updateDeal(user, dealId, formObject(fd));
  } catch (err) {
    return toFormState(err);
  }
  revalidatePath(`/deals/${dealId}`);
  redirect(`/deals/${dealId}`);
}

export async function setStageAction(dealId: string, fd: FormData) {
  const user = await requireUser("broker");
  await setDealStage(user, dealId, String(fd.get("stage")) as DealStage);
  revalidatePath("/deals");
  revalidatePath(`/deals/${dealId}`);
  revalidatePath("/dashboard");
}

export async function addNoteAction(dealId: string, _: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("broker");
  try {
    const type = fd.get("type") === "tour" ? "tour" : fd.get("type") === "proposal" ? "proposal" : "note";
    await addActivity(user, dealId, type, String(fd.get("body") ?? ""));
  } catch (err) {
    return toFormState(err);
  }
  revalidatePath(`/deals/${dealId}`);
  return { ok: "Logged." };
}
