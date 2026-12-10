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
    <header className="mb-8 md:mb-10">
      {eyebrow ? <p className="mb-2 text-sm text-muted [&_a]:text-muted [&_a:hover]:text-text">{eyebrow}</p> : null}
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="min-w-0 max-w-3xl">
          <h1 className="h-display text-[1.875rem] md:text-[2.25rem]">{title}</h1>
          {description ? <p className="mt-2 max-w-2xl text-[0.95rem] leading-relaxed text-muted">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}

export function Section({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="card p-5 md:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[0.95rem] font-semibold tracking-tight">{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-line-strong bg-surface/60 px-5 py-7 text-center text-sm leading-relaxed text-muted">
      {children}
    </p>
  );
}

const STAGE_BADGE: Record<DealStage, string> = {
  prospect: "badge",
  requirements: "badge",
  touring: "badge badge-blue",
  proposals: "badge badge-blue",
  negotiation: "badge badge-amber",
  lease_review: "badge badge-amber",
  closed_won: "badge badge-green",
  closed_lost: "badge badge-coral",
};

export function StageBadge({ stage }: { stage: DealStage }) {
  return <span className={STAGE_BADGE[stage]}>{STAGE_META[stage].label}</span>;
}

const TONE = { accent: "text-accent", coral: "text-coral", green: "text-green", plain: "text-text" } as const;

export function Stat({
  label,
  value,
  tone = "plain",
  hint,
}: {
  label: string;
  value: ReactNode;
  tone?: keyof typeof TONE;
  hint?: ReactNode;
}) {
  return (
    <div className="card p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className={`h-num mt-3 text-[2rem] ${TONE[tone]}`}>{value}</p>
      {hint ? <p className="mt-1 text-xs text-faint">{hint}</p> : null}
    </div>
  );
}

export function StatBand({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">{children}</div>;
}

export function DefList({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
      {items.map(([k, v]) => (
        <div key={k}>
          <dt className="text-[0.8125rem] text-muted">{k}</dt>
          <dd className="mt-0.5 font-medium break-words">{v ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
