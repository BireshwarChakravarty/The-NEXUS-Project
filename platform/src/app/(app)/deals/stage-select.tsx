"use client";

import { useTransition } from "react";
import { setStageAction } from "@/app/actions/deals";
import type { DealStage } from "@/db/schema";
import { DEAL_STAGE_LIST, STAGE_META } from "@/lib/stages";

export function StageSelect({ dealId, stage }: { dealId: string; stage: DealStage }) {
  const [pending, start] = useTransition();
  return (
    <label className="mt-2 block">
      <span className="sr-only">Move stage</span>
      <select
        className="select py-1 text-xs"
        defaultValue={stage}
        disabled={pending}
        onChange={(e) => {
          const fd = new FormData();
          fd.set("stage", e.target.value);
          start(() => setStageAction(dealId, fd));
        }}
      >
        {DEAL_STAGE_LIST.map((s) => (
          <option key={s} value={s}>
            {STAGE_META[s].label}
          </option>
        ))}
      </select>
    </label>
  );
}
