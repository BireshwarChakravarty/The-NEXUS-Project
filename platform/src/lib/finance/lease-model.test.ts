import { describe, expect, it } from "vitest";
import { analyzeLease, annuityFactor, compareLeases, type LeaseProposal } from "./lease-model";

/**
 * Reference case: CCIM comparative lease analysis study guide, §10.3
 * (open-exam-prep.com/study-guides/ccim/ch10-expense-stops-comparative/comparative-lease-analysis).
 * 25,000 RSF, 7-year term, 8% tenant discount rate, $75/RSF fit-out.
 * Published results: NPC A = $6,594,835, AF(7, 8%) = 5.206370, NER A = $50.67/RSF.
 *
 * Erratum: the guide prints NPC B = $6,999,310 (NER $53.77), but its own
 * year-by-year present values (1,000,000 + 798,611 + 930,213 + 889,628 +
 * 850,463 + 812,707 + 776,341 + 741,347) sum to $6,799,310. We match every
 * published row, so B is pinned to the row sum: NPC $6,799,310, NER $52.24.
 */
const proposalA: LeaseProposal = {
  name: "Proposal A (FSG)",
  rsf: 25000,
  termMonths: 84,
  baseRentPsf: 45,
  escalationType: "percent",
  escalationValue: 3,
  freeRentMonths: 5,
  freeRentType: "gross",
  leaseType: "FSG",
  opexPsf: 12,
  opexGrowthType: "fixed",
  opexGrowthValue: 0.5,
  expenseStopPsf: 12,
  tiAllowancePsf: 55,
  fitOutCostPsf: 75,
  otherUpfrontCost: 0,
};

const proposalB: LeaseProposal = {
  ...proposalA,
  name: "Proposal B (NNN)",
  baseRentPsf: 30,
  freeRentMonths: 3,
  freeRentType: "net",
  leaseType: "NNN",
  expenseStopPsf: 0,
  tiAllowancePsf: 35,
};

const opts = { discountRate: 0.08, discounting: "annual" as const };

describe("analyzeLease — CCIM reference case", () => {
  it("matches the published Day-0 outlay and year-1/2 cash flows", () => {
    const a = analyzeLease(proposalA, opts);
    expect(a.upfrontOutlay).toBe(500_000);
    expect(a.years[0].totalOutflow).toBeCloseTo(656_250, 2);
    expect(a.years[1].totalOutflow).toBeCloseTo(1_171_250, 2);
    expect(a.years[2].totalOutflow).toBeCloseTo(1_218_512.5, 0);

    const b = analyzeLease(proposalB, opts);
    expect(b.upfrontOutlay).toBe(1_000_000);
    expect(b.years[0].totalOutflow).toBeCloseTo(862_500, 2);
    expect(b.years[1].totalOutflow).toBeCloseTo(1_085_000, 2);
    // Remaining published B rows: 1,120,675 / 1,157,045 / 1,194,133 / 1,231,955 / 1,270,540
    const published = [1_120_675, 1_157_045, 1_194_133, 1_231_955, 1_270_540];
    published.forEach((v, i) => expect(Math.abs(b.years[i + 2].totalOutflow - v)).toBeLessThan(2));
  });

  it("matches the published net present cost within $5", () => {
    expect(Math.abs(analyzeLease(proposalA, opts).netPresentCost - 6_594_835)).toBeLessThan(5);
    expect(Math.abs(analyzeLease(proposalB, opts).netPresentCost - 6_799_310)).toBeLessThan(5);
  });

  it("matches the published annuity factor and net effective rent", () => {
    expect(annuityFactor(7, 0.08)).toBeCloseTo(5.20637, 5);
    expect(analyzeLease(proposalA, opts).netEffectiveRentPsf).toBeCloseTo(50.67, 2);
    expect(analyzeLease(proposalB, opts).netEffectiveRentPsf).toBeCloseTo(52.24, 2);
  });

  it("ranks the lower face-rent NNN deal as more expensive", () => {
    const rows = compareLeases([proposalA, proposalB], opts);
    expect(rows[0].rank).toBe(1);
    expect(rows[1].rank).toBe(2);
    expect(rows[1].npcDeltaVsBest).toBeCloseTo(204_475, -1);
  });
});

describe("analyzeLease — behaviour", () => {
  it("values up-front free rent above the same months spread later", () => {
    const upfront = analyzeLease({ ...proposalB, freeRentMonths: 6 }, opts);
    const none = analyzeLease({ ...proposalB, freeRentMonths: 0 }, opts);
    expect(upfront.netPresentCost).toBeLessThan(none.netPresentCost);
    expect(upfront.freeRentValue).toBeCloseTo((30 * 25000) / 2, 2);
  });

  it("never treats excess TI allowance as tenant income", () => {
    const a = analyzeLease({ ...proposalA, tiAllowancePsf: 120 }, opts);
    expect(a.upfrontOutlay).toBe(0);
  });

  it("handles partial final years and fixed escalations", () => {
    const a = analyzeLease(
      { ...proposalB, termMonths: 30, escalationType: "fixed", escalationValue: 1, freeRentMonths: 0 },
      opts,
    );
    expect(a.years).toHaveLength(3);
    expect(a.years[2].months).toBe(6);
    expect(a.years[2].baseRentPsf).toBe(32);
    expect(a.years[2].baseRentPaid).toBeCloseTo((32 * 25000) / 2, 2);
  });

  it("monthly discounting is close to, and slightly above, the year-end convention", () => {
    const annual = analyzeLease(proposalA, opts).netPresentCost;
    const monthly = analyzeLease(proposalA, { ...opts, discounting: "monthly" }).netPresentCost;
    expect(monthly).toBeGreaterThan(annual);
    expect(monthly / annual).toBeLessThan(1.05);
  });

  it("zero discount rate makes NPC equal undiscounted total cost", () => {
    const a = analyzeLease(proposalA, { discountRate: 0, discounting: "annual" });
    expect(a.netPresentCost).toBeCloseTo(a.totalCost, 6);
  });

  it("rejects invalid input", () => {
    expect(() => analyzeLease({ ...proposalA, rsf: 0 }, opts)).toThrow();
  });
});
