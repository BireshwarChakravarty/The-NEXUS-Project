import type { DealStage } from "@/db/schema";

export const STAGE_META: Record<DealStage, { label: string; hint: string; open: boolean }> = {
  prospect: { label: "Prospect", hint: "Early conversations", open: true },
  requirements: { label: "Requirements", hint: "Defining space needs", open: true },
  touring: { label: "Touring", hint: "Survey shared, tours booked", open: true },
  proposals: { label: "Proposals", hint: "RFPs out, proposals in", open: true },
  negotiation: { label: "Negotiation", hint: "Trading terms / LOI", open: true },
  lease_review: { label: "Lease review", hint: "Lease drafting & legal", open: true },
  closed_won: { label: "Closed — won", hint: "Lease executed", open: false },
  closed_lost: { label: "Closed — lost", hint: "Deal ended", open: false },
};

export const DEAL_STAGE_LIST = Object.keys(STAGE_META) as DealStage[];

/** Open deals with no logged activity for this many days are flagged as stalled. */
export const STALL_DAYS = 14;

export function isStalled(stage: DealStage, lastActivityAt: Date, now = new Date()): boolean {
  if (!STAGE_META[stage].open) return false;
  return now.getTime() - lastActivityAt.getTime() > STALL_DAYS * 864e5;
}

export function daysSince(d: Date, now = new Date()): number {
  return Math.floor((now.getTime() - d.getTime()) / 864e5);
}
