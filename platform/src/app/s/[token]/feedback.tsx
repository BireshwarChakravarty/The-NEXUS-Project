"use client";

import { useActionState } from "react";
import { clientFeedbackAction } from "@/app/actions/surveys";
import { FormMessage, SubmitButton } from "@/components/forms";

const OPTIONS = [
  { value: "shortlist", label: "Shortlist" },
  { value: "interested", label: "Maybe" },
  { value: "rejected", label: "Pass" },
] as const;

export function Feedback({
  token,
  itemId,
  name,
  status,
  comment,
}: {
  token: string;
  itemId: string;
  name: string;
  status: string;
  comment: string;
}) {
  const [state, action] = useActionState(clientFeedbackAction.bind(null, token, itemId), undefined);
  return (
    <form action={action} className="space-y-6">
      <fieldset>
        <legend className="mb-1 text-lg font-semibold tracking-tight">Your view on {name}</legend>
        <p className="mb-4 text-sm text-muted">Choose one and add any thoughts.</p>
        <div className="grid grid-cols-3 gap-1 rounded-[11px] border border-line bg-surface p-1">
          {OPTIONS.map((o) => (
            <label key={o.value} className="block">
              <input type="radio" name="status" value={o.value} defaultChecked={status === o.value} className="peer sr-only" />
              <span className="block cursor-pointer rounded-[8px] py-2 text-center text-sm font-medium text-muted transition-all duration-300 hover:text-text peer-checked:bg-brand peer-checked:text-[var(--brand-ink)] peer-checked:shadow-sm peer-focus-visible:outline-2 peer-focus-visible:outline-brand">
                {o.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block">
        <span className="label">Comments</span>
        <textarea className="textarea min-h-28" name="comment" defaultValue={comment} placeholder="Questions, must-haves, tour times…" />
      </label>
      <SubmitButton className="btn btn-brand btn-lg w-full" pendingText="Sending…">
        Send feedback
      </SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
