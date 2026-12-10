import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getAnalysis } from "@/lib/dal/analyses";
import { hasRole, NotFoundError } from "@/lib/auth/roles";
import { PageHeader } from "@/components/ui";
import { aiConfigured } from "@/lib/ai/client";
import { FinancialNarrativeSchema } from "@/lib/ai/schemas";
import { Modeler } from "./modeler";

export const metadata: Metadata = { title: "Lease comparison" };

export default async function AnalysisPage({ params }: PageProps<"/analyses/[id]">) {
  const { id } = await params;
  const user = await requireUser();
  const analysis = await getAnalysis(user, id).catch((e) => {
    if (e instanceof NotFoundError) notFound();
    throw e;
  });
  let narrative = null;
  if (analysis.narrative) {
    const parsed = FinancialNarrativeSchema.safeParse(JSON.parse(analysis.narrative));
    narrative = parsed.success ? parsed.data : null;
  }
  return (
    <>
      <PageHeader
        eyebrow={
          <Link className="hover:underline" href={`/deals/${analysis.deal.id}`}>
            ← {analysis.deal.name}
          </Link>
        }
        title={analysis.name}
        description="Tenant-side comparative lease analysis: up-front outlay plus discounted rent and operating costs, ranked by net present cost. Net effective rent is the level annual rent with the same present cost."
      />
      <Modeler
        id={analysis.id}
        initial={analysis.inputs}
        initialNarrative={narrative}
        canEdit={hasRole(user.role, "broker")}
        aiEnabled={aiConfigured()}
      />
    </>
  );
}
