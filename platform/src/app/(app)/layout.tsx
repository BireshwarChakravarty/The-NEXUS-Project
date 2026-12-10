import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { logoutAction } from "@/app/actions/auth";
import { NavLinks } from "@/components/nav";
import { aiConfigured, aiFakeMode } from "@/lib/ai/client";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  return (
    <div className="min-h-screen md:grid md:grid-cols-[220px_1fr]">
      <aside className="border-b border-line bg-surface p-4 md:sticky md:top-0 md:h-screen md:border-r md:border-b-0">
        <div className="mb-4 flex items-center justify-between md:mb-6 md:block">
          <Link href="/dashboard" className="h-display text-2xl">
            NEX<span className="text-lime">·</span>US
          </Link>
          <p className="truncate text-xs text-muted md:mt-1">{user.org.name}</p>
        </div>
        <NavLinks />
        <div className="mt-6 hidden border-t border-line pt-4 text-xs text-muted md:block">
          <p className="truncate font-medium text-text">{user.name}</p>
          <p className="truncate">{user.email}</p>
          <p className="mt-1 capitalize">{user.role}</p>
          <form action={logoutAction} className="mt-3">
            <button className="btn btn-sm" type="submit">
              Sign out
            </button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 p-5 md:p-8">
        {aiFakeMode() ? (
          <p className="alert alert-info mb-4">AI test mode: Claude features return placeholder output.</p>
        ) : !aiConfigured() ? (
          <p className="alert alert-info mb-4">
            Claude features are off until the server has an Anthropic API key (ANTHROPIC_API_KEY). Everything else
            works.
          </p>
        ) : null}
        {children}
        <form action={logoutAction} className="mt-10 md:hidden">
          <button className="btn btn-sm" type="submit">
            Sign out
          </button>
        </form>
      </main>
    </div>
  );
}
