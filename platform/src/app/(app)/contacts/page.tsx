import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { listContacts } from "@/lib/dal/contacts";
import { createContactAction } from "@/app/actions/crm";
import { hasRole } from "@/lib/auth/roles";
import { ActionForm, Field, SubmitButton } from "@/components/forms";
import { Empty, PageHeader, Section } from "@/components/ui";

export const metadata: Metadata = { title: "Contacts" };

export default async function ContactsPage() {
  const user = await requireUser();
  const contacts = await listContacts(user);
  return (
    <>
      <PageHeader eyebrow="CRM" title="Contacts" description="Clients, landlords, co-brokers and vendors." />
      <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <Section title={`All contacts (${contacts.length})`}>
          {contacts.length === 0 ? (
            <Empty>No contacts yet.</Empty>
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Company</th>
                    <th>Type</th>
                    <th>Email</th>
                    <th>Phone</th>
                  </tr>
                </thead>
                <tbody>
                  {contacts.map((c) => (
                    <tr key={c.id}>
                      <td className="font-medium">{c.name}</td>
                      <td>{c.company ?? "—"}</td>
                      <td>
                        <span className="badge capitalize">{c.kind}</span>
                      </td>
                      <td>{c.email ? <a className="link" href={`mailto:${c.email}`}>{c.email}</a> : "—"}</td>
                      <td>{c.phone ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
        {hasRole(user.role, "broker") ? (
          <Section title="Add contact">
            <ActionForm action={createContactAction} resetOnSuccess>
              <Field label="Name" name="name" required />
              <Field label="Company" name="company" />
              <label className="block">
                <span className="label">Type</span>
                <select className="select" name="kind" defaultValue="client">
                  <option value="client">Client</option>
                  <option value="landlord">Landlord</option>
                  <option value="broker">Broker</option>
                  <option value="vendor">Vendor</option>
                  <option value="other">Other</option>
                </select>
              </label>
              <Field label="Email" name="email" type="email" />
              <Field label="Phone" name="phone" type="tel" />
              <label className="block">
                <span className="label">Notes</span>
                <textarea className="textarea" name="notes" />
              </label>
              <SubmitButton>Add contact</SubmitButton>
            </ActionForm>
          </Section>
        ) : null}
      </div>
    </>
  );
}
