"use client";

import { useActionState } from "react";
import { dealUpdateAction, logEmailAction } from "@/app/actions/copilot";
import { CopyButton, FormMessage, SubmitButton } from "@/components/forms";
import type { DealUpdate } from "@/lib/ai/schemas";

const HEALTH = {
  on_track: { label: "On track", cls: "badge badge-green" },
  at_risk: { label: "At risk", cls: "badge badge-amber" },
  stalled: { label: "Stalled", cls: "badge badge-coral" },
};

export function Copilot({ dealId, enabled }: { dealId: string; enabled: boolean }) {
  const [state, action] = useActionState(dealUpdateAction.bind(null, dealId), undefined);
  const update = state?.data as DealUpdate | undefined;
  return (
    <section className="card border-blue/30 p-5" aria-label="Deal copilot">
      <p className="eyebrow mb-1" style={{ color: "var(--blue)" }}>
        Claude · Deal copilot
      </p>
      <h2 className="text-[0.95rem] font-semibold tracking-tight">Draft this week&apos;s client update</h2>
      <p className="mt-1 text-sm text-muted">
        Reads the requirement, activity log and survey feedback, then drafts an email, next steps and risks for you to
        review.
      </p>
      <form action={action} className="mt-4">
        <SubmitButton className="btn btn-primary w-full" pendingText="Claude is drafting…">
          {update ? "Regenerate draft" : "Draft update"}
        </SubmitButton>
        {!enabled ? <p className="mt-2 text-xs text-faint">Requires ANTHROPIC_API_KEY on the server.</p> : null}
      </form>
      <div className="mt-3">{state?.error ? <FormMessage state={state} /> : null}</div>
      {update ? (
        <div className="mt-4 space-y-4 text-sm">
          <div className="flex items-start gap-2">
            <span className={HEALTH[update.health].cls}>{HEALTH[update.health].label}</span>
            <p className="text-muted">{update.health_reason}</p>
          </div>
          <div className="rounded-lg border border-line bg-surface p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="font-semibold">{update.email_subject}</p>
              <CopyButton text={`Subject: ${update.email_subject}\n\n${update.email_body}`} label="Copy email" />
            </div>
            <p className="whitespace-pre-wrap text-muted">{update.email_body}</p>
            <button
              type="button"
              className="btn btn-sm mt-3"
              onClick={() => logEmailAction(dealId, update.email_subject)}
            >
              Log as sent
            </button>
          </div>
          <div>
            <p className="label">Next steps</p>
            <ul className="space-y-1.5">
              {update.next_steps.map((s, i) => (
                <li key={i} className="flex gap-2">
                  <span className="badge shrink-0 capitalize">{s.owner}</span>
                  <span>
                    {s.action} <span className="text-faint">({s.timing})</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          {update.risks.length ? (
            <div>
              <p className="label">Risks</p>
              <ul className="list-disc space-y-1 pl-5 text-muted">
                {update.risks.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          ) : null}
          <p className="text-xs text-faint">AI draft. Check facts before sending.</p>
        </div>
      ) : null}
    </section>
  );
}
