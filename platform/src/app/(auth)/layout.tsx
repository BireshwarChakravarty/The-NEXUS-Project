import { Check, Wordmark } from "@/components/brand";
import { SurveyCard } from "@/components/marketing-visuals";

const POINTS = [
  "Branded market surveys your clients respond to",
  "Lease proposals compared on net present cost",
  "Leases abstracted by Claude, every term cited to its page",
];

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <main className="flex flex-col px-6 py-8 md:px-12">
        <Wordmark />
        <div className="flex flex-1 items-center justify-center py-12">
          <div className="rise w-full max-w-[380px]">{children}</div>
        </div>
        <p className="text-xs text-faint">© {new Date().getFullYear()} Nexus</p>
      </main>
      <aside className="canvas-dots relative hidden overflow-hidden border-l border-line lg:flex lg:flex-col lg:justify-center lg:px-16">
        <div className="mx-auto w-full max-w-[460px]">
          <p className="h-display text-[2rem]">
            The deal platform for tenant-rep brokers. <em>Pipeline, surveys, lease analysis and AI in one place.</em>
          </p>
          <ul className="mt-8 space-y-3">
            {POINTS.map((p) => (
              <li key={p} className="flex items-start gap-2.5 text-[0.95rem] text-muted">
                <Check className="mt-0.5 shrink-0 text-accent" />
                {p}
              </li>
            ))}
          </ul>
          <div className="mt-12">
            <SurveyCard />
          </div>
        </div>
      </aside>
    </div>
  );
}
