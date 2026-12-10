/**
 * Deterministic stand-in responses used only when NEXUS_AI_FAKE=1 (end-to-end
 * tests and offline demos). Every string is marked so fake output can never be
 * mistaken for a real Claude result.
 */
import type { DealUpdate, FinancialNarrative, LeaseAbstract, SurveyCommentary } from "./schemas";

const TAG = "[Test mode]";

function userText(params: Record<string, unknown>): string {
  const messages = params.messages as { content: { type: string; text?: string }[] }[];
  return messages[0].content.map((b) => b.text ?? "").join("\n");
}

export async function fakeParse(service: string, params: Record<string, unknown>) {
  let parsed_output: unknown;
  switch (service) {
    case "lease-abstract":
      parsed_output = fakeLease();
      break;
    case "deal-update":
      parsed_output = {
        health: "on_track",
        health_reason: `${TAG} Generated without calling Claude.`,
        email_subject: `${TAG} Weekly update`,
        email_body: `${TAG} This is placeholder text. Configure ANTHROPIC_API_KEY for real drafts.`,
        next_steps: [{ action: `${TAG} Confirm tour dates`, owner: "broker", timing: "This week" }],
        risks: [`${TAG} None identified in test mode.`],
      } satisfies DealUpdate;
      break;
    case "survey-commentary": {
      const ids = [...userText(params).matchAll(/"id": "([0-9a-f-]{36})"/g)].map((m) => m[1]);
      parsed_output = {
        items: ids.map((id) => ({
          property_id: id,
          headline: `${TAG} Placeholder headline`,
          commentary: `${TAG} Placeholder commentary.`,
          highlights: [`${TAG} Placeholder`],
        })),
      } satisfies SurveyCommentary;
      break;
    }
    case "financial-narrative":
      parsed_output = {
        headline: `${TAG} Placeholder narrative`,
        narrative: [`${TAG} Placeholder paragraph.`],
        key_takeaways: [`${TAG} Placeholder takeaway`],
        caveats: [`${TAG} Generated without calling Claude.`],
      } satisfies FinancialNarrative;
      break;
    default:
      throw new Error(`No fake for ${service}`);
  }
  return { stop_reason: "end_turn", parsed_output, model: "test-fake", usage: { input_tokens: 0, output_tokens: 0 } };
}

function fakeLease(): LeaseAbstract {
  return {
    document_type: "lease",
    premises: { building_name: `${TAG} Example Tower`, address: null, suite_or_floor: null, rentable_sf: null, usable_sf: null },
    parties: { landlord: null, tenant: null, guarantor: null },
    dates: { execution_date: null, commencement_date: null, rent_commencement_date: null, expiration_date: null },
    term_months: null,
    lease_type: "unknown",
    base_rent_schedule: [],
    escalations: null,
    free_rent: null,
    operating_expenses: { structure: null, base_year: null, expense_stop_psf: null, controllable_cap: null, pro_rata_share_pct: null, notable_exclusions: null },
    tenant_improvements: { allowance_psf: null, allowance_total: null, terms: null },
    security_deposit: null,
    renewal_options: [],
    termination_options: [],
    expansion_rights: [],
    assignment_subletting: null,
    permitted_use: null,
    exclusivity: null,
    parking: null,
    signage: null,
    holdover: null,
    maintenance_repairs: null,
    insurance_indemnity: null,
    key_dates: [],
    clauses_to_review: [{ title: `${TAG} Placeholder clause`, section_ref: null, summary: "Not extracted.", risk: "low", why_it_matters: "Test mode." }],
    plain_language_summary: `${TAG} This abstract was not produced by Claude. Configure ANTHROPIC_API_KEY to abstract real documents.`,
    missing_or_unclear: [`${TAG} Everything — test mode does not read the document.`],
  };
}
