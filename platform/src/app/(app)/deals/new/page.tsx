import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { listContacts } from "@/lib/dal/contacts";
import { createDealAction } from "@/app/actions/deals";
import { PageHeader } from "@/components/ui";
import { DealForm } from "../deal-form";

export const metadata: Metadata = { title: "New deal" };

export default async function NewDealPage() {
  const user = await requireUser("broker");
  const contacts = await listContacts(user);
  return (
    <>
      <PageHeader eyebrow="Deals" title="New deal" />
      <div className="card max-w-3xl p-6">
        <DealForm action={createDealAction} contacts={contacts} submitLabel="Create deal" />
      </div>
    </>
  );
}
