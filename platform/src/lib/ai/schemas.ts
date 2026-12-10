/**
 * Output schemas for every Claude service. Kept free of server-only imports so
 * UI components can share the inferred types.
 *
 * Structured outputs work best with plain shapes: optional facts are `nullable`
 * (the model writes null when the document is silent) rather than omitted.
 */
import { z } from "zod";

const s = () => z.string().nullable();
const n = () => z.number().nullable();

export const LeaseAbstractSchema = z.object({
  document_type: z.enum(["lease", "amendment", "sublease", "loi", "other"]),
  premises: z.object({
    building_name: s(),
    address: s(),
    suite_or_floor: s(),
    rentable_sf: n(),
    usable_sf: n(),
  }),
  parties: z.object({ landlord: s(), tenant: s(), guarantor: s() }),
  dates: z.object({
    execution_date: s().describe("YYYY-MM-DD"),
    commencement_date: s().describe("YYYY-MM-DD"),
    rent_commencement_date: s().describe("YYYY-MM-DD"),
    expiration_date: s().describe("YYYY-MM-DD"),
  }),
  term_months: n(),
  lease_type: z.enum(["NNN", "modified_gross", "full_service_gross", "industrial_gross", "other", "unknown"]),
  base_rent_schedule: z.array(
    z.object({
      period: z.string().describe("e.g. 'Months 1-12' or '2027-01-01 to 2027-12-31'"),
      annual_rent_psf: n(),
      monthly_rent: n(),
      annual_rent: n(),
    }),
  ),
  escalations: s(),
  free_rent: s(),
  operating_expenses: z.object({
    structure: s(),
    base_year: s(),
    expense_stop_psf: n(),
    controllable_cap: s(),
    pro_rata_share_pct: n(),
    notable_exclusions: s(),
  }),
  tenant_improvements: z.object({ allowance_psf: n(), allowance_total: n(), terms: s() }),
  security_deposit: s(),
  renewal_options: z.array(
    z.object({ term: z.string(), notice_requirement: s(), rent_basis: s(), section_ref: s() }),
  ),
  termination_options: z.array(z.object({ summary: z.string(), section_ref: s() })),
  expansion_rights: z.array(z.object({ summary: z.string(), section_ref: s() })),
  assignment_subletting: s(),
  permitted_use: s(),
  exclusivity: s(),
  parking: s(),
  signage: s(),
  holdover: s(),
  maintenance_repairs: s(),
  insurance_indemnity: s(),
  key_dates: z.array(
    z.object({
      label: z.string(),
      date: s().describe("YYYY-MM-DD when determinable"),
      description: z.string(),
      section_ref: s(),
    }),
  ),
  clauses_to_review: z.array(
    z.object({
      title: z.string(),
      section_ref: s(),
      summary: z.string(),
      risk: z.enum(["low", "medium", "high"]),
      why_it_matters: z.string(),
    }),
  ),
  plain_language_summary: z.string(),
  missing_or_unclear: z.array(z.string()),
});
export type LeaseAbstract = z.infer<typeof LeaseAbstractSchema>;

export const DealUpdateSchema = z.object({
  health: z.enum(["on_track", "at_risk", "stalled"]),
  health_reason: z.string(),
  email_subject: z.string(),
  email_body: z.string(),
  next_steps: z.array(
    z.object({
      action: z.string(),
      owner: z.enum(["broker", "client", "landlord", "attorney", "other"]),
      timing: z.string(),
    }),
  ),
  risks: z.array(z.string()),
});
export type DealUpdate = z.infer<typeof DealUpdateSchema>;

export const SurveyCommentarySchema = z.object({
  items: z.array(
    z.object({
      property_id: z.string(),
      headline: z.string(),
      commentary: z.string(),
      highlights: z.array(z.string()),
    }),
  ),
});
export type SurveyCommentary = z.infer<typeof SurveyCommentarySchema>;

export const FinancialNarrativeSchema = z.object({
  headline: z.string(),
  narrative: z.array(z.string()).describe("2-4 short paragraphs"),
  key_takeaways: z.array(z.string()),
  caveats: z.array(z.string()),
});
export type FinancialNarrative = z.infer<typeof FinancialNarrativeSchema>;
