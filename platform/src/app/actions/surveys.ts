"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import {
  addPropertiesToSurvey,
  createSurvey,
  getSurvey,
  removeSurveyItem,
  rotateShareToken,
  setBrokerNote,
  setSurveyPublished,
  submitClientFeedback,
  updateSurvey,
} from "@/lib/dal/surveys";
import { getDeal } from "@/lib/dal/deals";
import { setPropertyCommentary } from "@/lib/dal/properties";
import { writeSurveyCommentary } from "@/lib/ai/services";
import { formObject, toFormState, type FormState } from "./state";

export async function createSurveyAction(dealId: string, _: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("broker");
  let id: string;
  try {
    id = (await createSurvey(user, dealId, formObject(fd))).id;
  } catch (err) {
    return toFormState(err);
  }
  redirect(`/surveys/${id}`);
}

export async function updateSurveyAction(surveyId: string, _: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("broker");
  try {
    await updateSurvey(user, surveyId, formObject(fd));
  } catch (err) {
    return toFormState(err);
  }
  revalidatePath(`/surveys/${surveyId}`);
  return { ok: "Saved." };
}

export async function addToSurveyAction(surveyId: string, _: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("broker");
  const ids = fd.getAll("propertyId").map(String);
  if (!ids.length) return { error: "Select at least one property." };
  try {
    await addPropertiesToSurvey(user, surveyId, ids);
  } catch (err) {
    return toFormState(err);
  }
  revalidatePath(`/surveys/${surveyId}`);
  return { ok: `Added ${ids.length}.` };
}

export async function removeItemAction(surveyId: string, itemId: string) {
  const user = await requireUser("broker");
  await removeSurveyItem(user, itemId);
  revalidatePath(`/surveys/${surveyId}`);
}

export async function brokerNoteAction(surveyId: string, itemId: string, fd: FormData) {
  const user = await requireUser("broker");
  await setBrokerNote(user, itemId, String(fd.get("note") ?? ""));
  revalidatePath(`/surveys/${surveyId}`);
}

export async function publishAction(surveyId: string, published: boolean) {
  const user = await requireUser("broker");
  await setSurveyPublished(user, surveyId, published);
  revalidatePath(`/surveys/${surveyId}`);
}

export async function rotateTokenAction(surveyId: string) {
  const user = await requireUser("broker");
  await rotateShareToken(user, surveyId);
  revalidatePath(`/surveys/${surveyId}`);
}

export async function generateCommentaryAction(surveyId: string, _: FormState): Promise<FormState> {
  const user = await requireUser("broker");
  try {
    const survey = await getSurvey(user, surveyId);
    if (!survey.items.length) return { error: "Add properties to the survey first." };
    const deal = await getDeal(user, survey.dealId);
    const result = await writeSurveyCommentary(user, {
      requirements: {
        client: deal.client?.company ?? deal.client?.name ?? null,
        target_market: deal.targetMarket,
        size_rsf: { min: deal.sizeMinRsf, max: deal.sizeMaxRsf },
        budget_rent_psf: deal.budgetPsf,
        target_move_in: deal.targetMoveIn,
        notes: deal.requirements,
      },
      properties: survey.items.map(({ property: p }) => ({
        id: p.id,
        name: p.name,
        address: p.address,
        city: p.city,
        submarket: p.submarket,
        available_rsf: p.availableRsf,
        asking_rent_psf: p.askingRentPsf,
        lease_type: p.leaseType,
        opex_psf: p.opexPsf,
        building_class: p.buildingClass,
        year_built: p.yearBuilt,
        floors: p.floors,
        parking: p.parkingRatio,
        amenities: p.amenities,
        notes: p.notes,
      })),
    });
    const valid = new Set(survey.items.map((i) => i.propertyId));
    let n = 0;
    for (const item of result.items) {
      if (!valid.has(item.property_id)) continue;
      await setPropertyCommentary(user, item.property_id, item);
      n++;
    }
    revalidatePath(`/surveys/${surveyId}`);
    return { ok: `Wrote commentary for ${n} propert${n === 1 ? "y" : "ies"}. Review it before sharing.` };
  } catch (err) {
    return toFormState(err);
  }
}

// Client-facing: authenticated by the share token only.
export async function clientFeedbackAction(token: string, itemId: string, _: FormState, fd: FormData): Promise<FormState> {
  try {
    await submitClientFeedback(token, itemId, {
      status: String(fd.get("status") ?? "none") as never,
      comment: String(fd.get("comment") ?? ""),
    });
  } catch (err) {
    return toFormState(err);
  }
  revalidatePath(`/s/${token}`);
  return { ok: "Thanks, your broker has been notified." };
}
