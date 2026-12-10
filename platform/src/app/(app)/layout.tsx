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
    <div className="flex min-h-screen flex-col bg-[#fafafa]">
      {notice ? (
        <p className="no-print border-b border-[#d5ddfb] bg-accent-soft py-1.5 text-center text-xs text-[#1f3fae]">{notice}</p>
      ) : null}
      <header className="site-header no-print">
        <div className="container-site flex h-14 items-center gap-3 md:gap-6">
          <div className="flex min-w-0 items-center gap-3">
            <Wordmark href="/dashboard" />
            <span className="hidden text-line-strong lg:block">/</span>
            <span className="hidden max-w-[200px] truncate text-sm font-medium text-muted lg:block">{user.org.name}</span>
          </div>
          <div className="hidden flex-1 md:flex">
            <NavLinks />
          </div>
          <details className="menu relative ml-auto md:ml-0">
            <summary
              className="flex items-center gap-2 rounded-full p-0.5 pr-2 transition-colors hover:bg-surface"
              aria-label="Account"
            >
              <span className="grid size-7 place-items-center rounded-full bg-ink text-[11px] font-semibold text-white">
                {initials(user.name)}
              </span>
              <svg width="10" height="6" viewBox="0 0 10 6" fill="none" aria-hidden className="text-faint">
                <path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            </summary>
            <div className="float-card absolute right-0 mt-2 w-64 p-1.5">
              <div className="px-3 py-2.5">
                <p className="truncate text-sm font-medium">{user.name}</p>
                <p className="truncate text-sm text-muted">{user.email}</p>
                <p className="mt-2 text-xs text-faint capitalize">
                  {user.role} · {user.org.name}
                </p>
              </div>
              <div className="rule my-1" />
              <Link href="/settings" className="block rounded-md px-3 py-2 text-sm text-muted hover:bg-surface hover:text-text">
                Workspace settings
              </Link>
              <form action={logoutAction}>
                <button className="w-full rounded-md px-3 py-2 text-left text-sm text-muted hover:bg-surface hover:text-text" type="submit">
                  Sign out
                </button>
              </form>
            </div>
          </details>
        </div>
        <div className="container-site border-t border-line py-1.5 md:hidden">
          <NavLinks />
        </div>
      </header>

      <main className="container-site flex-1 pt-8 pb-20 md:pt-10">{children}</main>

      <footer className="no-print border-t border-line bg-white">
        <div className="container-site flex flex-wrap items-center justify-between gap-4 py-6 text-xs text-faint">
          <Wordmark className="text-sm text-muted" size={18} href="/" />
          <p>{user.org.name} · Lease analysis follows the CCIM comparative method · AI by Claude</p>
        </div>
      </footer>
    </div>
  );
}
