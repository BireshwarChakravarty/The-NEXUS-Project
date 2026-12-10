"use server";

import { redirect } from "next/navigation";
import { authenticate, signUp } from "@/lib/dal/accounts";
import { createSession, endSession } from "@/lib/auth/session";
import { formObject, toFormState, type FormState } from "./state";

export async function signUpAction(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const { user } = await signUp(formObject(fd));
    await createSession(user.id);
  } catch (err) {
    return toFormState(err);
  }
  redirect("/dashboard?welcome=1");
}

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "");
  const password = String(fd.get("password") ?? "");
  const user = await authenticate(email, password);
  if (!user) return { error: "Email or password is incorrect." };
  await createSession(user.id);
  const next = String(fd.get("next") ?? "");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
}

export async function logoutAction() {
  await endSession();
  redirect("/login");
}
