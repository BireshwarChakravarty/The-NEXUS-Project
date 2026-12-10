import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { listProperties } from "@/lib/dal/properties";
import { createPropertyAction, importCsvAction } from "@/app/actions/crm";
import { hasRole } from "@/lib/auth/roles";
import { ActionForm, Field, SubmitButton } from "@/components/forms";
import { Empty, PageHeader, Section } from "@/components/ui";
import { money, num } from "@/lib/format";

export const metadata: Metadata = { title: "Properties" };

const SAMPLE = `Building,Address,City,Submarket,Available SF,Asking Rent,Lease Type,Opex,Class,Year Built,Parking,Amenities
Congress Tower,"500 Congress Ave, Fl 14",Austin,CBD,"12,400",$52.00,FSG,,A,2019,2.5/1000,"Fitness center, rooftop deck"
Eastline Lofts,"1200 E 6th St, Ste 200",Austin,East Austin,9800,$41.50,NNN,$14.20,B,2008,3/1000,Exposed brick; bike storage`;

export default async function PropertiesPage() {
  const user = await requireUser();
  const properties = await listProperties(user);
  const canEdit = hasRole(user.role, "broker");
  return (
    <>
      <PageHeader
        eyebrow="Market data"
        title="Property library"
        description="Your brokerage's private listing database. Import a CSV from CoStar, LoopNet, Crexi or a spreadsheet, then add properties to client surveys."
      />
      <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <Section title={`Properties (${properties.length})`}>
          {properties.length === 0 ? (
            <Empty>No properties yet. Import a CSV or add one manually.</Empty>
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Property</th>
                    <th>Submarket</th>
                    <th className="num">Available</th>
                    <th className="num">Asking</th>
                    <th>Type</th>
                    <th>Class</th>
                  </tr>
                </thead>
                <tbody>
                  {properties.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <p className="font-medium">{p.name}</p>
                        <p className="text-xs text-muted">{[p.address, p.city].filter(Boolean).join(", ")}</p>
                      </td>
                      <td>{p.submarket ?? "—"}</td>
                      <td className="num">{p.availableRsf != null ? `${num(p.availableRsf)} RSF` : "—"}</td>
                      <td className="num">{p.askingRentPsf != null ? `${money(p.askingRentPsf)}` : "—"}</td>
                      <td>{p.leaseType ?? "—"}</td>
                      <td>{p.buildingClass ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
        {canEdit ? (
          <div className="space-y-5">
            <Section title="Import CSV">
              <ActionForm action={importCsvAction} resetOnSuccess>
                <label className="block">
                  <span className="label">CSV file</span>
                  <input className="input" type="file" name="file" accept=".csv,text/csv" required />
                </label>
                <SubmitButton pendingText="Importing…">Import</SubmitButton>
              </ActionForm>
              <details className="mt-4 text-xs text-muted">
                <summary className="cursor-pointer">Column format</summary>
                <p className="mt-2">
                  Headers are matched flexibly (e.g. &quot;Available SF&quot;, &quot;RSF&quot; or &quot;Size&quot;). A
                  name or address column is required. Example:
                </p>
                <pre className="mt-2 overflow-x-auto rounded bg-surface p-2 text-[10px] leading-relaxed">{SAMPLE}</pre>
              </details>
            </Section>
            <Section title="Add manually">
              <ActionForm action={createPropertyAction} resetOnSuccess className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <Field label="Name" name="name" required />
                </div>
                <div className="col-span-2">
                  <Field label="Address" name="address" required />
                </div>
                <Field label="City" name="city" />
                <Field label="Submarket" name="submarket" />
                <Field label="Available RSF" name="availableRsf" type="number" />
                <Field label="Asking $/RSF/yr" name="askingRentPsf" type="number" step="0.01" />
                <Field label="Lease type" name="leaseType" placeholder="NNN / FSG" />
                <Field label="Opex $/RSF" name="opexPsf" type="number" step="0.01" />
                <Field label="Class" name="buildingClass" placeholder="A" />
                <Field label="Year built" name="yearBuilt" type="number" />
                <div className="col-span-2">
                  <Field label="Amenities" name="amenities" />
                </div>
                <div className="col-span-2">
                  <SubmitButton>Add property</SubmitButton>
                </div>
              </ActionForm>
            </Section>
          </div>
        ) : null}
      </div>
    </>
  );
}
