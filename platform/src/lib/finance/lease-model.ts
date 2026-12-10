/**
 * NEXUS lease financial engine.
 *
 * Implements the standard tenant-side comparative lease analysis used in
 * CCIM coursework and lease-analysis tools (e.g. CoStar Lease Analysis):
 *
 *   1. Day-0 outlay      = max(0, fit-out cost − landlord TI allowance) × RSF + other up-front costs
 *   2. Period outflows    = base rent (net of abatement) + tenant's operating-expense obligation
 *   3. Net Present Cost   = outlay₀ + Σ outflow_t / (1 + k)^t
 *   4. Net Effective Rent = NPC / annuity factor  (level payment with the same present cost)
 *
 * Cash flows are built month by month and then either grouped into lease years
 * and discounted at year end (the CCIM convention, the default) or discounted
 * monthly. All money is in dollars; rent inputs are annual $/RSF.
 *
 * Pure functions only: no I/O, safe to run on the server or in the browser.
 */
import { z } from "zod";

export const LeaseTypeSchema = z.enum(["NNN", "FSG"]);
export type LeaseType = z.infer<typeof LeaseTypeSchema>;

export const LeaseProposalSchema = z.object({
  name: z.string().min(1).max(120),
  /** Rentable square feet. */
  rsf: z.number().positive(),
  termMonths: z.number().int().min(1).max(600),
  /** Year-1 base rent, annual $/RSF. */
  baseRentPsf: z.number().min(0),
  escalationType: z.enum(["percent", "fixed"]),
  /** Percent per year (3 = 3%) or fixed $/RSF added each lease year. */
  escalationValue: z.number().min(0),
  freeRentMonths: z.number().int().min(0),
  /** Gross abatement waives rent and opex; net abatement waives base rent only. */
  freeRentType: z.enum(["gross", "net"]),
  leaseType: LeaseTypeSchema,
  /** Year-1 operating expenses, annual $/RSF. */
  opexPsf: z.number().min(0),
  opexGrowthType: z.enum(["percent", "fixed"]),
  opexGrowthValue: z.number().min(0),
  /** FSG only: base-year expense stop, annual $/RSF. Tenant pays opex above it. */
  expenseStopPsf: z.number().min(0),
  tiAllowancePsf: z.number().min(0),
  fitOutCostPsf: z.number().min(0),
  /** Moving, IT, furniture and other one-time tenant costs, total dollars. */
  otherUpfrontCost: z.number().min(0),
});
export type LeaseProposal = z.infer<typeof LeaseProposalSchema>;

export const AnalysisOptionsSchema = z.object({
  /** Tenant's annual discount rate (cost of capital), 0.08 = 8%. */
  discountRate: z.number().min(0).max(1),
  discounting: z.enum(["annual", "monthly"]),
});
export type AnalysisOptions = z.infer<typeof AnalysisOptionsSchema>;

export const DEFAULT_OPTIONS: AnalysisOptions = { discountRate: 0.08, discounting: "annual" };

export interface YearRow {
  year: number;
  months: number;
  baseRentPsf: number;
  grossBaseRent: number;
  abatement: number;
  baseRentPaid: number;
  opexPaid: number;
  totalOutflow: number;
  discountFactor: number;
  presentValue: number;
}

export interface LeaseAnalysis {
  name: string;
  rsf: number;
  termMonths: number;
  upfrontOutlay: number;
  years: YearRow[];
  totalBaseRentPaid: number;
  totalOpexPaid: number;
  /** Undiscounted total cost: up-front outlay + all outflows. */
  totalCost: number;
  netPresentCost: number;
  annuityFactor: number;
  /** Level annual payment with the same present cost as the proposal. */
  netEffectiveRentAnnual: number;
  netEffectiveRentPsf: number;
  /** Undiscounted average annual cost per RSF (shown for reference only). */
  simpleAverageCostPsf: number;
  freeRentValue: number;
  tiAllowanceValue: number;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Annual rate per RSF in force during lease year `y` (1-based). */
function escalated(start: number, type: "percent" | "fixed", value: number, y: number): number {
  return type === "percent" ? start * Math.pow(1 + value / 100, y - 1) : start + value * (y - 1);
}

/** Annuity factor for `n` periods at rate `r` per period (fractional n allowed). */
export function annuityFactor(n: number, r: number): number {
  if (n <= 0) return 0;
  if (r === 0) return n;
  return (1 - Math.pow(1 + r, -n)) / r;
}

export function analyzeLease(input: LeaseProposal, options: AnalysisOptions = DEFAULT_OPTIONS): LeaseAnalysis {
  const p = LeaseProposalSchema.parse(input);
  const opts = AnalysisOptionsSchema.parse(options);
  const k = opts.discountRate;

  const upfrontOutlay =
    Math.max(0, p.fitOutCostPsf - p.tiAllowancePsf) * p.rsf + p.otherUpfrontCost;

  const yearCount = Math.ceil(p.termMonths / 12);
  const years: YearRow[] = [];
  let pvMonthly = 0;
  let freeRentValue = 0;

  for (let y = 1; y <= yearCount; y++) {
    const firstMonth = (y - 1) * 12 + 1;
    const lastMonth = Math.min(y * 12, p.termMonths);
    const months = lastMonth - firstMonth + 1;

    const ratePsf = escalated(p.baseRentPsf, p.escalationType, p.escalationValue, y);
    const opexPsf = escalated(p.opexPsf, p.opexGrowthType, p.opexGrowthValue, y);
    const tenantOpexPsf =
      p.leaseType === "NNN" ? opexPsf : Math.max(0, opexPsf - p.expenseStopPsf);

    const monthlyRent = (ratePsf * p.rsf) / 12;
    const monthlyOpex = (tenantOpexPsf * p.rsf) / 12;

    let grossBaseRent = 0;
    let abatement = 0;
    let opexPaid = 0;
    let yearPvMonthly = 0;

    for (let m = firstMonth; m <= lastMonth; m++) {
      const free = m <= p.freeRentMonths;
      grossBaseRent += monthlyRent;
      const rentDue = free ? 0 : monthlyRent;
      if (free) abatement += monthlyRent;
      const opexDue = free && p.freeRentType === "gross" ? 0 : monthlyOpex;
      if (free && p.freeRentType === "gross") freeRentValue += monthlyOpex;
      opexPaid += opexDue;
      // Monthly convention: payment at the end of month m, discounted at the
      // equivalent monthly rate of the annual rate k.
      yearPvMonthly += (rentDue + opexDue) / Math.pow(1 + k, m / 12);
    }
    freeRentValue += abatement;

    const baseRentPaid = grossBaseRent - abatement;
    const totalOutflow = baseRentPaid + opexPaid;
    // Annual convention: the year's outflow lands at the end of the lease year.
    const discountFactor = 1 / Math.pow(1 + k, y);
    const presentValue =
      opts.discounting === "annual" ? totalOutflow * discountFactor : yearPvMonthly;
    pvMonthly += yearPvMonthly;

    years.push({
      year: y,
      months,
      baseRentPsf: ratePsf,
      grossBaseRent,
      abatement,
      baseRentPaid,
      opexPaid,
      totalOutflow,
      discountFactor,
      presentValue,
    });
  }

  const pvOutflows =
    opts.discounting === "annual" ? years.reduce((s, r) => s + r.presentValue, 0) : pvMonthly;
  const netPresentCost = upfrontOutlay + pvOutflows;

  const termYears = p.termMonths / 12;
  let annuityAnnual: number;
  let netEffectiveRentAnnual: number;
  if (opts.discounting === "annual") {
    annuityAnnual = annuityFactor(termYears, k);
    netEffectiveRentAnnual = annuityAnnual > 0 ? netPresentCost / annuityAnnual : 0;
  } else {
    const monthlyRate = Math.pow(1 + k, 1 / 12) - 1;
    const af = annuityFactor(p.termMonths, monthlyRate);
    annuityAnnual = af / 12;
    netEffectiveRentAnnual = af > 0 ? (netPresentCost / af) * 12 : 0;
  }

  const totalBaseRentPaid = years.reduce((s, r) => s + r.baseRentPaid, 0);
  const totalOpexPaid = years.reduce((s, r) => s + r.opexPaid, 0);
  const totalCost = upfrontOutlay + totalBaseRentPaid + totalOpexPaid;

  return {
    name: p.name,
    rsf: p.rsf,
    termMonths: p.termMonths,
    upfrontOutlay,
    years,
    totalBaseRentPaid,
    totalOpexPaid,
    totalCost,
    netPresentCost,
    annuityFactor: annuityAnnual,
    netEffectiveRentAnnual,
    netEffectiveRentPsf: netEffectiveRentAnnual / p.rsf,
    simpleAverageCostPsf: totalCost / termYears / p.rsf,
    freeRentValue,
    tiAllowanceValue: p.tiAllowancePsf * p.rsf,
  };
}

export interface ComparisonRow {
  analysis: LeaseAnalysis;
  rank: number;
  npcDeltaVsBest: number;
  isBest: boolean;
}

/** Analyse several proposals and rank them by net present cost (lowest wins). */
export function compareLeases(
  proposals: LeaseProposal[],
  options: AnalysisOptions = DEFAULT_OPTIONS,
): ComparisonRow[] {
  const analyses = proposals.map((p) => analyzeLease(p, options));
  const sorted = [...analyses].sort((a, b) => a.netPresentCost - b.netPresentCost);
  const best = sorted[0]?.netPresentCost ?? 0;
  return analyses.map((analysis) => {
    const rank = sorted.indexOf(analysis) + 1;
    return {
      analysis,
      rank,
      npcDeltaVsBest: analysis.netPresentCost - best,
      isBest: rank === 1,
    };
  });
}

/** Compact, rounded summary used for AI narration and exports. */
export function summarizeComparison(rows: ComparisonRow[], options: AnalysisOptions) {
  return {
    discountRatePct: round2(options.discountRate * 100),
    discounting: options.discounting,
    proposals: rows.map((r) => ({
      name: r.analysis.name,
      rank: r.rank,
      rsf: r.analysis.rsf,
      termMonths: r.analysis.termMonths,
      upfrontOutlay: round2(r.analysis.upfrontOutlay),
      totalCost: round2(r.analysis.totalCost),
      netPresentCost: round2(r.analysis.netPresentCost),
      netEffectiveRentPsf: round2(r.analysis.netEffectiveRentPsf),
      simpleAverageCostPsf: round2(r.analysis.simpleAverageCostPsf),
      freeRentValue: round2(r.analysis.freeRentValue),
      tiAllowanceValue: round2(r.analysis.tiAllowanceValue),
      npcDeltaVsBest: round2(r.npcDeltaVsBest),
    })),
  };
}

export function blankProposal(name: string): LeaseProposal {
  return {
    name,
    rsf: 10000,
    termMonths: 84,
    baseRentPsf: 40,
    escalationType: "percent",
    escalationValue: 3,
    freeRentMonths: 3,
    freeRentType: "net",
    leaseType: "NNN",
    opexPsf: 12,
    opexGrowthType: "percent",
    opexGrowthValue: 3,
    expenseStopPsf: 0,
    tiAllowancePsf: 50,
    fitOutCostPsf: 60,
    otherUpfrontCost: 0,
  };
}
