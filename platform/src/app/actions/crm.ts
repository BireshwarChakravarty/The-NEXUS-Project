"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { createContact } from "@/lib/dal/contacts";
import { createProperty, importProperties } from "@/lib/dal/properties";
import { parsePropertyCsv } from "@/lib/csv";
import { formObject, toFormState, type FormState } from "./state";

export async function createContactAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("broker");
  try {
    await createContact(user, formObject(fd));
  } catch (err) {
    return toFormState(err);
  }
  revalidatePath("/contacts");
  return { ok: "Contact added." };
}

export async function createPropertyAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("broker");
  try {
    await createProperty(user, formObject(fd));
  } catch (err) {
    return toFormState(err);
  }
  revalidatePath("/properties");
  return { ok: "Property added." };
}

const MAX_CSV_BYTES = 2 * 1024 * 1024;

export async function importCsvAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("broker");
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a CSV file first." };
  if (file.size > MAX_CSV_BYTES) return { error: "CSV files must be 2 MB or smaller." };
  const { rows, errors } = parsePropertyCsv(await file.text());
  if (!rows.length) return { error: errors[0] ?? "No rows found." };
  try {
    await importProperties(user, rows);
  } catch (err) {
    return toFormState(err);
  }
  revalidatePath("/properties");
  const warn = errors.length ? ` ${errors.length} warning(s): ${errors.slice(0, 2).join(" ")}` : "";
  return { ok: `Imported ${rows.length} propert${rows.length === 1 ? "y" : "ies"}.${warn}` };
}
