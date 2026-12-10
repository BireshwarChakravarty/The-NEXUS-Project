import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { logoutAction } from "@/app/actions/auth";
import { NavLinks } from "@/components/nav";
import { Wordmark } from "@/components/brand";
import { aiConfigured, aiFakeMode } from "@/lib/ai/client";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const notice = aiFakeMode()
    ? "AI test mode: Claude features return placeholder output."
    : !aiConfigured()
      ? "Claude features are off until the server has an Anthropic API key (ANTHROPIC_API_KEY). Everything else works."
      : null;

  return (
    <div className="flex min-h-screen flex-col">
      {notice ? (
        <p className="no-print border-b border-line bg-white/[0.02] py-2 text-center font-mono text-[11px] tracking-[0.06em] text-blue">
          {notice}
        </p>
      ) : null}
      <header className="site-header no-print">
        <div className="container-site flex h-[68px] items-center gap-6 md:gap-10">
          <div className="flex min-w-0 items-center gap-4">
            <Wordmark href="/dashboard" />
            <span className="hidden h-5 w-px bg-white/15 lg:block" />
            <span className="hidden max-w-[180px] truncate text-sm text-muted lg:block">{user.org.name}</span>
          </div>
          <div className="hidden flex-1 justify-center md:flex">
            <NavLinks />
          </div>
          <details className="menu relative ml-auto md:ml-0">
            <summary
              className="flex items-center gap-3 rounded-full border border-line py-1 pr-3 pl-1 transition-colors hover:border-white/25"
              aria-label="Account"
            >
              <span className="grid size-8 place-items-center rounded-full bg-lime font-mono text-[11px] font-medium text-bg">
                {initials(user.name)}
              </span>
              <span className="hidden text-sm sm:block">{user.name.split(" ")[0]}</span>
              <svg width="10" height="6" viewBox="0 0 10 6" fill="none" aria-hidden className="text-faint">
                <path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.3" />
              </svg>
            </summary>
            <div className="float-card absolute right-0 mt-3 w-64 p-2">
              <div className="px-3 py-3">
                <p className="truncate font-medium">{user.name}</p>
                <p className="truncate text-sm text-muted">{user.email}</p>
                <p className="mt-2 font-mono text-[10.5px] tracking-[0.13em] text-faint uppercase">
                  {user.role} · {user.org.name}
                </p>
              </div>
              <div className="rule my-1" />
              <Link href="/settings" className="block rounded-lg px-3 py-2 text-sm text-muted hover:bg-white/5 hover:text-text">
                Workspace settings
              </Link>
              <form action={logoutAction}>
                <button className="w-full rounded-lg px-3 py-2 text-left text-sm text-muted hover:bg-white/5 hover:text-text" type="submit">
                  Sign out
                </button>
              </form>
            </div>
          </details>
        </div>
        <div className="container-site border-t border-line py-2.5 md:hidden">
          <NavLinks />
        </div>
      </header>

      <main className="container-site flex-1 pt-12 pb-24 md:pt-16">{children}</main>

      <footer className="no-print border-t border-line">
        <div className="container-site flex flex-wrap items-center justify-between gap-4 py-8 text-xs text-faint">
          <Wordmark className="text-lg text-muted" href="/" />
          <p>
            {user.org.name} workspace · Lease analysis follows the CCIM comparative method · AI by Claude
          </p>
        </div>
      </footer>
    </div>
  );
}
