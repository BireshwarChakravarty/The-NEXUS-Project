import { ActionForm, Field, SubmitButton } from "@/components/forms";
import type { FormState } from "@/app/actions/state";
import { DEAL_STAGE_LIST, STAGE_META } from "@/lib/stages";
import type { schema } from "@/db";

type Deal = typeof schema.deals.$inferSelect;
type Contact = { id: string; name: string; company: string | null };

export function DealForm({
  action,
  contacts,
  deal,
  submitLabel,
}: {
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  contacts: Contact[];
  deal?: Deal;
  submitLabel: string;
}) {
  return (
    <ActionForm action={action} className="grid gap-4 md:grid-cols-2">
      <div className="md:col-span-2">
        <Field label="Deal name" name="name" required defaultValue={deal?.name} placeholder="Globex — HQ relocation" />
      </div>
      <label className="block">
        <span className="label">Client</span>
        <select className="select" name="clientContactId" defaultValue={deal?.clientContactId ?? ""}>
          <option value="">— None / add new below —</option>
          {contacts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.company ? `${c.company} (${c.name})` : c.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="label">Stage</span>
        <select className="select" name="stage" defaultValue={deal?.stage ?? "prospect"}>
          {DEAL_STAGE_LIST.map((s) => (
            <option key={s} value={s}>
              {STAGE_META[s].label}
            </option>
          ))}
        </select>
      </label>
      {!deal ? (
        <>
          <Field label="…or new client contact name" name="newClientName" placeholder="Jane Smith" />
          <Field label="New client company" name="newClientCompany" placeholder="Globex Corp" />
        </>
      ) : null}
      <Field label="Target market / submarkets" name="targetMarket" defaultValue={deal?.targetMarket} placeholder="Austin CBD, Domain" />
      <Field label="Budget (base rent $/RSF/yr)" name="budgetPsf" type="number" step="0.01" defaultValue={deal?.budgetPsf} />
      <Field label="Min size (RSF)" name="sizeMinRsf" type="number" defaultValue={deal?.sizeMinRsf} />
      <Field label="Max size (RSF)" name="sizeMaxRsf" type="number" defaultValue={deal?.sizeMaxRsf} />
      <Field label="Target move-in" name="targetMoveIn" type="date" defaultValue={deal?.targetMoveIn} />
      <Field label="Current lease expiry" name="currentLeaseExpiry" type="date" defaultValue={deal?.currentLeaseExpiry} />
      <label className="block md:col-span-2">
        <span className="label">Requirements & notes</span>
        <textarea
          className="textarea min-h-28"
          name="requirements"
          defaultValue={deal?.requirements ?? ""}
          placeholder="Headcount, must-haves, parking, timing constraints…"
        />
      </label>
      <div className="md:col-span-2">
        <SubmitButton>{submitLabel}</SubmitButton>
      </div>
    </ActionForm>
  );
}
