import type { ReactNode } from "react";
import type { DealStage } from "@/db/schema";
import { STAGE_META } from "@/lib/stages";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow ? <p className="eyebrow mb-1">{eyebrow}</p> : null}
        <h1 className="h-display text-3xl md:text-4xl">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-sm text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}

export function Section({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="h-display text-xl">{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-sm text-muted">{children}</p>;
}

const STAGE_BADGE: Record<DealStage, string> = {
  prospect: "badge",
  requirements: "badge",
  touring: "badge badge-blue",
  proposals: "badge badge-blue",
  negotiation: "badge badge-amber",
  lease_review: "badge badge-amber",
  closed_won: "badge badge-lime",
  closed_lost: "badge badge-coral",
};

export function StageBadge({ stage }: { stage: DealStage }) {
  return <span className={STAGE_BADGE[stage]}>{STAGE_META[stage].label}</span>;
}

export function Stat({ label, value, tone }: { label: string; value: ReactNode; tone?: "lime" | "coral" | "blue" }) {
  const color = tone === "coral" ? "text-coral" : tone === "blue" ? "text-blue" : "text-lime";
  return (
    <div className="card p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className={`h-display mt-1 text-3xl ${color}`}>{value}</p>
    </div>
  );
}

export function DefList({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
      {items.map(([k, v]) => (
        <div key={k}>
          <dt className="text-xs text-muted">{k}</dt>
          <dd className="mt-0.5 break-words">{v ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
