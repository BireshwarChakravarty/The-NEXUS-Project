"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { addUser, updateBranding } from "@/lib/dal/accounts";
import { formObject, toFormState, type FormState } from "./state";

export async function brandingAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("admin");
  try {
    await updateBranding(user, formObject(fd));
  } catch (err) {
    return toFormState(err);
  }
  revalidatePath("/", "layout");
  return { ok: "Branding saved. Client portals now use it." };
}

export async function addUserAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("admin");
  try {
    await addUser(user, formObject(fd));
  } catch (err) {
    return toFormState(err);
  }
  revalidatePath("/settings");
  return { ok: "Teammate added. Share the temporary password with them securely." };
}
