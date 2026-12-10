import Link from "next/link";
import type { Metadata } from "next";
import { signUpAction } from "@/app/actions/auth";
import { ActionForm, Field, SubmitButton } from "@/components/forms";

export const metadata: Metadata = { title: "Create your brokerage" };

export default function SignUpPage() {
  return (
    <>
      <p className="eyebrow mb-4">Start your workspace</p>
      <h1 className="h-display mb-3 text-5xl">
        Create your <em>brokerage</em>
      </h1>
      <p className="mb-10 text-muted">You&apos;ll be the workspace admin and can invite your team after.</p>
      <ActionForm action={signUpAction} className="space-y-5">
        <Field label="Brokerage name" name="orgName" required placeholder="Summit Tenant Advisors" />
        <Field label="Your name" name="name" required autoComplete="name" />
        <Field label="Work email" name="email" type="email" required autoComplete="email" />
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
