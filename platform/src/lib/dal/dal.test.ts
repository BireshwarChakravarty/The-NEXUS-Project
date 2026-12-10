import { beforeAll, describe, expect, it } from "vitest";
import { signUp, authenticate, addUser, updateBranding } from "./accounts";
import { createContact, listContacts, getContact } from "./contacts";
import { createDeal, getDeal, listDeals, setDealStage } from "./deals";
import { importProperties, listProperties } from "./properties";
import {
  addPropertiesToSurvey,
  createSurvey,
  getPublicSurvey,
  getSurvey,
  setSurveyPublished,
  submitClientFeedback,
} from "./surveys";
import { createAnalysis, getAnalysis, saveAnalysis } from "./analyses";
import { uploadLease, getLease, InvalidDocumentError } from "./documents";
import { ForbiddenError, NotFoundError, type Ctx } from "@/lib/auth/roles";
import { parsePropertyCsv } from "@/lib/csv";

let alice: Ctx; // admin, org A
let bob: Ctx; // admin, org B
let viewer: Ctx; // viewer, org A

beforeAll(async () => {
  process.env.PGLITE_DIR = "memory://";
  const a = await signUp({ orgName: "Acme Realty", name: "Alice", email: "alice@acme.test", password: "correct-horse-1" });
  const b = await signUp({ orgName: "Beta Partners", name: "Bob", email: "bob@beta.test", password: "correct-horse-2" });
  alice = { userId: a.user.id, orgId: a.org.id, role: "admin" };
  bob = { userId: b.user.id, orgId: b.org.id, role: "admin" };
  const v = await addUser(alice, { name: "Vic", email: "vic@acme.test", role: "viewer", password: "viewer-pass-1" });
  viewer = { userId: v.id, orgId: a.org.id, role: "viewer" };
});

describe("accounts", () => {
  it("authenticates with the right password only", async () => {
    expect(await authenticate("ALICE@acme.test", "correct-horse-1")).not.toBeNull();
    expect(await authenticate("alice@acme.test", "wrong-password")).toBeNull();
    expect(await authenticate("nobody@acme.test", "correct-horse-1")).toBeNull();
  });

  it("rejects duplicate emails and weak passwords", async () => {
    await expect(signUp({ orgName: "Dup", name: "A", email: "alice@acme.test", password: "longenough1" })).rejects.toThrow(/already exists/);
    await expect(signUp({ orgName: "Dup", name: "A", email: "new@x.test", password: "short" })).rejects.toThrow();
  });

  it("only admins can change branding", async () => {
    const brand = { brandName: "Acme", primaryColor: "#112233", accentColor: "#445566", logoUrl: "", replyToEmail: "" };
    await expect(updateBranding(viewer, brand)).rejects.toBeInstanceOf(ForbiddenError);
    await updateBranding(alice, brand);
  });
});

describe("tenant isolation", () => {
  it("never returns another brokerage's records", async () => {
    const contact = await createContact(alice, { name: "Globex", kind: "client" });
    const deal = await createDeal(alice, { name: "Globex HQ", clientContactId: contact.id, sizeMinRsf: "20000" });

    expect((await listContacts(bob)).map((c) => c.id)).not.toContain(contact.id);
    expect((await listDeals(bob)).map((d) => d.id)).not.toContain(deal.id);
    await expect(getContact(bob, contact.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(getDeal(bob, deal.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(setDealStage(bob, deal.id, "touring")).rejects.toBeInstanceOf(NotFoundError);
    // Cannot attach another tenant's contact to your own deal.
    await expect(createDeal(bob, { name: "Sneaky", clientContactId: contact.id })).rejects.toBeInstanceOf(NotFoundError);
  });

  it("viewers are read-only", async () => {
    await expect(createDeal(viewer, { name: "Nope" })).rejects.toBeInstanceOf(ForbiddenError);
    expect((await listDeals(viewer)).length).toBeGreaterThan(0);
  });
});

describe("survey → client feedback loop", () => {
  it("publishes a branded survey and records client feedback on the deal", async () => {
    const deal = await createDeal(alice, { name: "Initech relocation", sizeMaxRsf: "12000" });
    const csv = "Building,Address,RSF,Rent\nTower One,100 Main St,12000,48\nRiver Plaza,200 River Rd,9000,36";
    const ids = await importProperties(alice, parsePropertyCsv(csv).rows);
    expect(ids).toHaveLength(2);
    expect((await listProperties(bob)).length).toBe(0);

    const survey = await createSurvey(alice, deal.id, { title: "Downtown options" });
    await addPropertiesToSurvey(alice, survey.id, ids);
    await expect(addPropertiesToSurvey(bob, survey.id, ids)).rejects.toBeInstanceOf(NotFoundError);

    // Unpublished surveys are invisible through the share link.
    expect(await getPublicSurvey(survey.shareToken)).toBeNull();
    await setSurveyPublished(alice, survey.id, true);
    const pub = await getPublicSurvey(survey.shareToken);
    expect(pub?.brand.name).toBe("Acme");
    expect(pub?.survey.items).toHaveLength(2);

    const item = pub!.survey.items[0];
    await submitClientFeedback(survey.shareToken, item.id, { status: "shortlist", comment: "Love the views" });
    const after = await getSurvey(alice, survey.id);
    expect(after.items[0].clientStatus).toBe("shortlist");
    const d = await getDeal(alice, deal.id);
    expect(d.activities.some((a) => a.type === "client_feedback" && a.body.includes("Love the views"))).toBe(true);

    await expect(submitClientFeedback("x".repeat(32), item.id, { status: "interested" })).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("analyses and documents", () => {
  it("creates, validates and saves a lease comparison", async () => {
    const deal = await createDeal(alice, { name: "Umbrella expansion", sizeMaxRsf: "25000" });
    const { id } = await createAnalysis(alice, deal.id, "Round 1");
    const a = await getAnalysis(alice, id);
    expect(a.inputs.proposals[0].rsf).toBe(25000);
    await saveAnalysis(alice, id, { ...a.inputs, options: { discountRate: 0.07, discounting: "monthly" } });
    expect((await getAnalysis(alice, id)).inputs.options.discountRate).toBe(0.07);
    await expect(saveAnalysis(alice, id, { options: a.inputs.options, proposals: [] })).rejects.toThrow();
    await expect(getAnalysis(bob, id)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("accepts PDFs only and scopes them to the tenant", async () => {
    await expect(uploadLease(alice, { filename: "x.pdf", bytes: Buffer.from("hello"), dealId: null })).rejects.toBeInstanceOf(InvalidDocumentError);
    const pdf = Buffer.from("%PDF-1.4\n%fake\n");
    const { id } = await uploadLease(alice, { filename: "lease.pdf", bytes: pdf, dealId: null });
    expect((await getLease(alice, id)).status).toBe("uploaded");
    await expect(getLease(bob, id)).rejects.toBeInstanceOf(NotFoundError);
  });
});
