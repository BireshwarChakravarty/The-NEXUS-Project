import Link from "next/link";
import type { Metadata } from "next";
import { loginAction } from "@/app/actions/auth";
import { ActionForm, Field, SubmitButton } from "@/components/forms";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  return (
    <>
      <h1 className="h-display mb-2 text-[1.75rem]">Sign in to Nexus</h1>
      <p className="mb-8 text-muted">Welcome back. Pick up where your deals left off.</p>
      <ActionForm action={loginAction} className="space-y-5">
        <input type="hidden" name="next" value={typeof next === "string" ? next : ""} />
        <Field label="Email" name="email" type="email" required autoComplete="email" />
        <Field label="Password" name="password" type="password" required autoComplete="current-password" />
        <SubmitButton className="btn btn-primary btn-lg w-full" pendingText="Signing in…">
          Sign in
        </SubmitButton>
      </ActionForm>
      <p className="mt-8 border-t border-line pt-6 text-sm text-muted">
        New brokerage?{" "}
        <Link className="link" href="/signup">
          Create an account
        </Link>
      </p>
    </>
  );
}
