import { ZodError } from "zod";
import { ForbiddenError, NotFoundError } from "@/lib/auth/roles";
import { AiError } from "@/lib/ai/client";
import { EmailTakenError } from "@/lib/dal/accounts";
import { InvalidDocumentError } from "@/lib/dal/documents";

export type FormState = { error?: string; ok?: string; data?: unknown } | undefined;

/** Turns expected errors into a message for the form; rethrows anything else. */
export function toFormState(err: unknown): FormState {
  if (err instanceof ZodError) {
    const first = err.issues[0];
    const field = first?.path.join(".");
    return { error: field ? `${field}: ${first.message}` : (first?.message ?? "Invalid input.") };
  }
  if (
    err instanceof ForbiddenError ||
    err instanceof NotFoundError ||
    err instanceof AiError ||
    err instanceof EmailTakenError ||
    err instanceof InvalidDocumentError
  ) {
    return { error: err.message };
  }
  throw err;
}

export function formObject(fd: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (typeof v === "string" && !k.startsWith("$")) out[k] = v;
  return out;
}
