import Link from "next/link";
import type { Metadata } from "next";
import { loginAction } from "@/app/actions/auth";
import { ActionForm, Field, SubmitButton } from "@/components/forms";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  return (
    <>
      <h1 className="h-display mb-5 text-2xl">Sign in</h1>
      <ActionForm action={loginAction}>
        <input type="hidden" name="next" value={typeof next === "string" ? next : ""} />
        <Field label="Email" name="email" type="email" required autoComplete="email" />
        <Field label="Password" name="password" type="password" required autoComplete="current-password" />
        <SubmitButton pendingText="Signing in…">Sign in</SubmitButton>
      </ActionForm>
      <p className="mt-5 text-sm text-muted">
        New brokerage?{" "}
        <Link className="link" href="/signup">
          Create an account
        </Link>
      </p>
    </>
  );
}
