import { Wordmark } from "@/components/brand";

const POINTS = [
  ["01", "Branded market surveys your clients respond to"],
  ["02", "Lease proposals compared on net present cost"],
  ["03", "Leases abstracted by Claude, every term cited"],
];

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden border-r border-line lg:flex lg:flex-col lg:justify-between lg:p-14">
        <div className="glow top-[-10%] right-[-20%] h-[520px] w-[520px] opacity-35" />
        <div className="glow bottom-[-20%] left-[-10%] h-[420px] w-[420px] opacity-30" style={{ background: "rgba(91,151,255,.25)" }} />
        <Wordmark className="text-[2rem]" />
        <div className="relative">
          <p className="eyebrow fade-in mb-6">For tenant-rep brokers</p>
          <p className="h-display rise text-[4.2rem] xl:text-[5rem]">
            Advise more.
            <br />
            <em>Assemble less.</em>
          </p>
          <ul className="rise d2 mt-12 max-w-md border-t border-line">
            {POINTS.map(([n, t]) => (
              <li key={n} className="flex gap-5 border-b border-line py-4 text-[0.95rem] text-muted">
                <span className="kicker-num pt-1">{n}</span>
                {t}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-faint">Lease economics follow the CCIM comparative method. AI by Claude.</p>
      </aside>
      <main className="flex items-center justify-center px-6 py-16">
        <div className="rise d1 w-full max-w-[420px]">
          <div className="mb-12 lg:hidden">
            <Wordmark className="text-[1.8rem]" />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
