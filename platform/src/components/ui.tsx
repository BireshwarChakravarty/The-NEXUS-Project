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
    <header className="rise mb-10 md:mb-14">
      {eyebrow ? <p className="eyebrow mb-5">{eyebrow}</p> : null}
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <div className="min-w-0 max-w-3xl">
          <h1 className="h-display text-[2.6rem] md:text-[4rem]">{title}</h1>
          {description ? <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted md:text-[1.075rem]">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
      <div className="rule mt-10" />
    </header>
  );
}

export function Section({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="card p-6 md:p-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="h-display text-[1.65rem] md:text-[1.85rem]">{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-line px-5 py-8 text-center text-sm leading-relaxed text-muted">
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
  closed_won: "badge badge-lime",
  closed_lost: "badge badge-coral",
};

export function StageBadge({ stage }: { stage: DealStage }) {
  return <span className={STAGE_BADGE[stage]}>{STAGE_META[stage].label}</span>;
}

const TONE = { lime: "text-lime", coral: "text-coral", blue: "text-blue", plain: "text-text" } as const;

export function Stat({ label, value, tone = "plain" }: { label: string; value: ReactNode; tone?: keyof typeof TONE }) {
  return (
    <div className="px-6 py-7 md:px-8">
      <p className={`h-num text-5xl md:text-6xl ${TONE[tone]}`}>{value}</p>
      <p className="mt-3 text-sm text-muted">{label}</p>
    </div>
  );
}

/** A row of stats inside one card, separated by hairlines. */
export function StatBand({ children }: { children: ReactNode }) {
  return (
    <div className="card overflow-hidden p-0">
      <div className="grid grid-cols-2 gap-px bg-white/[0.07] md:grid-cols-4 [&>*]:bg-[#09091a]">{children}</div>
    </div>
  );
}

export function DefList({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-8 gap-y-5 text-sm sm:grid-cols-2">
      {items.map(([k, v]) => (
        <div key={k} className="border-t border-line pt-3">
          <dt className="font-mono text-[10.5px] tracking-[0.13em] text-faint uppercase">{k}</dt>
          <dd className="mt-1.5 break-words">{v ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
