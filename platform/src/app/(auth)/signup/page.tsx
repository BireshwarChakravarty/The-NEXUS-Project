import Link from "next/link";
import type { Metadata } from "next";
import { signUpAction } from "@/app/actions/auth";
import { ActionForm, Field, SubmitButton } from "@/components/forms";

export const metadata: Metadata = { title: "Create your brokerage" };

export default async function SignUpPage({ searchParams }: PageProps<"/signup">) {
  const { email } = await searchParams;
  return (
    <>
      <h1 className="h-display mb-2 text-[1.75rem]">Create your brokerage workspace</h1>
      <p className="mb-8 text-muted">You&apos;ll be the workspace admin and can invite your team after.</p>
      <ActionForm action={signUpAction} className="space-y-5">
        <Field label="Brokerage name" name="orgName" required placeholder="Summit Tenant Advisors" />
        <Field label="Your name" name="name" required autoComplete="name" />
        <Field
          label="Work email"
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={typeof email === "string" ? email.slice(0, 200) : undefined}
        />
        <Field
          label="Password"
          name="password"
          type="password"
          required
          autoComplete="new-password"
          hint="At least 10 characters."
        />
        <SubmitButton className="btn btn-primary btn-lg w-full" pendingText="Creating…">
          Create workspace
        </SubmitButton>
      </ActionForm>
      <p className="mt-8 border-t border-line pt-6 text-sm text-muted">
        Already have an account?{" "}
        <Link className="link" href="/login">
          Sign in
        </Link>
      </p>
    </>
  );
}
