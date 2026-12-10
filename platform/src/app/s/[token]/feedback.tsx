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
    <form action={action} className="space-y-3">
      <fieldset>
        <legend className="label">Your view on {name}</legend>
        <div className="flex gap-1.5">
          {OPTIONS.map((o) => (
            <label key={o.value} className="flex-1">
              <input type="radio" name="status" value={o.value} defaultChecked={status === o.value} className="peer sr-only" />
              <span className="btn btn-sm w-full peer-checked:border-transparent peer-checked:bg-brand peer-checked:text-[var(--brand-ink)] peer-focus-visible:outline-2 peer-focus-visible:outline-brand">
                {o.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block">
        <span className="label">Comments</span>
        <textarea className="textarea min-h-20" name="comment" defaultValue={comment} placeholder="Questions or thoughts…" />
      </label>
      <SubmitButton className="btn btn-primary w-full" pendingText="Sending…">
        Send feedback
      </SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
