import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { listContacts } from "@/lib/dal/contacts";
import { getDeal } from "@/lib/dal/deals";
import { updateDealAction } from "@/app/actions/deals";
import { NotFoundError } from "@/lib/auth/roles";
import { PageHeader } from "@/components/ui";
import { DealForm } from "../../deal-form";

export const metadata: Metadata = { title: "Edit deal" };

export default async function EditDealPage({ params }: PageProps<"/deals/[id]/edit">) {
  const { id } = await params;
  const user = await requireUser("broker");
  const deal = await getDeal(user, id).catch((e) => {
    if (e instanceof NotFoundError) notFound();
    throw e;
  });
  const contacts = await listContacts(user);
  return (
    <>
      <PageHeader eyebrow="Edit deal" title={deal.name} />
      <div className="card max-w-3xl p-6">
        <DealForm action={updateDealAction.bind(null, deal.id)} contacts={contacts} deal={deal} submitLabel="Save changes" />
      </div>
    </>
  );
}
