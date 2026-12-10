"use server";

import { requireUser } from "@/lib/auth/session";
import { addActivity, getDeal } from "@/lib/dal/deals";
import { getSurvey } from "@/lib/dal/surveys";
import { draftDealUpdate } from "@/lib/ai/services";
import { STAGE_META, daysSince } from "@/lib/stages";
import { revalidatePath } from "next/cache";
import { toFormState, type FormState } from "./state";

export async function dealUpdateAction(dealId: string, _: FormState): Promise<FormState> {
  const user = await requireUser("broker");
  try {
    const deal = await getDeal(user, dealId);
    const surveys = await Promise.all(deal.surveys.map((s) => getSurvey(user, s.id)));
    const payload = {
      today: new Date().toISOString().slice(0, 10),
      broker: { name: user.name, brokerage: user.org.brandName },
      deal: {
        name: deal.name,
        stage: STAGE_META[deal.stage].label,
        client: deal.client ? { name: deal.client.name, company: deal.client.company } : null,
        target_market: deal.targetMarket,
        size_rsf: { min: deal.sizeMinRsf, max: deal.sizeMaxRsf },
        budget_rent_psf: deal.budgetPsf,
        target_move_in: deal.targetMoveIn,
        current_lease_expiry: deal.currentLeaseExpiry,
        requirements: deal.requirements,
        days_since_last_activity: daysSince(deal.lastActivityAt),
      },
      activity_log: deal.activities.slice(0, 30).map((a) => ({
        date: a.createdAt.toISOString().slice(0, 10),
        type: a.type,
        by: a.user?.name ?? "client",
        text: a.body,
      })),
      surveys: surveys.map((s) => ({
        title: s.title,
        shared_with_client: s.published,
        properties: s.items.map((i) => ({
          name: i.property.name,
          client_status: i.clientStatus,
          client_comment: i.clientComment,
        })),
      })),
      analyses: deal.analyses.map((a) => a.name),
    };
    const update = await draftDealUpdate(user, payload);
    return { ok: "Draft ready.", data: update };
  } catch (err) {
    return toFormState(err);
  }
}

export async function logEmailAction(dealId: string, subject: string) {
  const user = await requireUser("broker");
  await addActivity(user, dealId, "ai", `Client update drafted: "${subject.slice(0, 200)}".`);
  revalidatePath(`/deals/${dealId}`);
}
