import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";

export default async function Home() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-16">
      <p className="eyebrow mb-3">CRE Intelligence Platform</p>
      <h1 className="h-display text-6xl md:text-8xl">
        NEX<span className="text-lime">·</span>US
      </h1>
      <p className="mt-5 max-w-xl text-lg text-muted">
        Deal pipeline, branded market surveys, lease financial analysis and Claude-powered lease abstraction, built
        for tenant-rep brokers.
      </p>
      <div className="mt-8 flex gap-3">
        <Link className="btn btn-primary" href="/signup">
          Create your brokerage
        </Link>
        <Link className="btn" href="/login">
          Sign in
        </Link>
      </div>
    </main>
  );
}
