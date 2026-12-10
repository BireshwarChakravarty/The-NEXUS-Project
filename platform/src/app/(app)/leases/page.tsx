import Link from "next/link";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { listLeases } from "@/lib/dal/documents";
import { listDeals } from "@/lib/dal/deals";
import { uploadLeaseAction } from "@/app/actions/leases";
import { hasRole } from "@/lib/auth/roles";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Empty, PageHeader, Section } from "@/components/ui";
import { relative } from "@/lib/format";

export const metadata: Metadata = { title: "Leases" };

const STATUS: Record<string, string> = {
  uploaded: "badge",
  processing: "badge badge-amber",
  done: "badge badge-green",
  error: "badge badge-coral",
};

export default async function LeasesPage({ searchParams }: PageProps<"/leases">) {
  const user = await requireUser();
  const { deal } = await searchParams;
  const [leases, deals] = await Promise.all([listLeases(user), listDeals(user)]);
  const dealName = new Map(deals.map((d) => [d.id, d.name]));
  return (
    <>
      <PageHeader
        eyebrow="Lease intelligence"
        title="Leases"
        description="Upload a lease, amendment or LOI as a PDF. Claude reads the whole document and produces a structured abstract with key dates, options and clauses to review."
      />
      <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <Section title="Documents">
          {leases.length === 0 ? (
            <Empty>No documents uploaded yet.</Empty>
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>File</th>
                    <th>Deal</th>
                    <th>Status</th>
                    <th>Uploaded</th>
                  </tr>
                </thead>
                <tbody>
                  {leases.map((l) => (
                    <tr key={l.id}>
                      <td>
                        <Link className="font-medium hover:underline" href={`/leases/${l.id}`}>
                          {l.filename}
                        </Link>
                        <p className="text-xs text-faint">{(l.sizeBytes / 1024 / 1024).toFixed(1)} MB</p>
                      </td>
                      <td>{l.dealId ? <Link className="hover:underline" href={`/deals/${l.dealId}`}>{dealName.get(l.dealId)}</Link> : "—"}</td>
                      <td>
                        <span className={STATUS[l.status]}>{l.status}</span>
                      </td>
                      <td className="text-faint">{relative(l.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
        {hasRole(user.role, "broker") ? (
          <Section title="Upload PDF">
            <ActionForm action={uploadLeaseAction}>
              <label className="block">
                <span className="label">PDF (max 20 MB)</span>
                <input className="input" type="file" name="file" accept="application/pdf,.pdf" required />
              </label>
              <label className="block">
                <span className="label">Link to deal (optional)</span>
                <select className="select" name="dealId" defaultValue={typeof deal === "string" ? deal : ""}>
                  <option value="">— None —</option>
                  {deals.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </label>
              <SubmitButton pendingText="Uploading…">Upload</SubmitButton>
              <p className="text-xs text-faint">
                Documents are stored in your brokerage&apos;s workspace and sent to Anthropic&apos;s API only when you run
                an abstract.
              </p>
            </ActionForm>
          </Section>
        ) : null}
      </div>
    </>
  );
}
