import { expect, test, type Page } from "@playwright/test";

const SHOTS = process.env.E2E_SCREENSHOTS;
async function shot(page: Page, name: string) {
  if (!SHOTS) return;
  // Scroll-driven reveals depend on the viewport; reduced motion shows everything for full-page captures.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });
  await page.emulateMedia({ reducedMotion: null });
}

const CSV = [
  "Building,Address,City,Submarket,Available SF,Asking Rent,Lease Type,Class,Year Built",
  'Congress Tower,"500 Congress Ave, Fl 14",Austin,CBD,"12,400",$52.00,FSG,A,2019',
  "Eastline Lofts,1200 E 6th St,Austin,East Austin,9800,$41.50,NNN,B,2008",
  "Domain Point,11000 Domain Dr,Austin,Domain,15000,$46.00,FSG,A,2016",
].join("\n");

test.describe.configure({ mode: "serial" });

test("signed-out visitors are sent to login and bad survey links 404", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
  const res = await page.goto("/s/not-a-real-token-at-all-xxxxxxxx");
  expect(res?.status()).toBe(404);
  const api = await page.request.get("/api/leases/00000000-0000-0000-0000-000000000000/file");
  expect(api.status()).toBe(401);
});

test("broker runs a deal end to end and the client responds", async ({ page, browser }) => {
  // ── Sign up ──────────────────────────────────────────────────────────────
  await page.goto("/signup");
  await page.getByLabel("Brokerage name").fill("Summit Tenant Advisors");
  await page.getByLabel("Your name").fill("Riley Broker");
  await page.getByLabel("Work email").fill("riley@summit.test");
  await page.getByLabel("Password").fill("a-strong-password");
  await page.getByRole("button", { name: "Create workspace" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByText("Workspace created")).toBeVisible();

  // ── Branding ─────────────────────────────────────────────────────────────
  await page.goto("/settings");
  await page.getByLabel("Brand name shown to clients").fill("Summit Advisors");
  await page.getByRole("button", { name: "Save branding" }).click();
  await expect(page.getByText("Branding saved")).toBeVisible();

  // ── Property library via CSV ─────────────────────────────────────────────
  await page.goto("/properties");
  await page.getByLabel("CSV file").setInputFiles({ name: "listings.csv", mimeType: "text/csv", buffer: Buffer.from(CSV) });
  await page.getByRole("button", { name: "Import" }).click();
  await expect(page.getByText("Imported 3 properties.")).toBeVisible();
  await expect(page.getByRole("cell", { name: /Congress Tower/ })).toBeVisible();

  // ── Deal ─────────────────────────────────────────────────────────────────
  await page.goto("/deals/new");
  await page.getByLabel("Deal name").fill("Globex — HQ relocation");
  await page.getByLabel("…or new client contact name").fill("Jane Smith");
  await page.getByLabel("New client company").fill("Globex Corp");
  await page.getByLabel("Target market / submarkets").fill("Austin CBD or Domain");
  await page.getByLabel("Min size (RSF)").fill("10000");
  await page.getByLabel("Max size (RSF)").fill("15000");
  await page.getByLabel("Budget (base rent $/RSF/yr)").fill("48");
  await page.getByRole("button", { name: "Create deal" }).click();
  await expect(page.getByRole("heading", { name: "Globex — HQ relocation" })).toBeVisible();
  const dealUrl = page.url();

  await page.getByPlaceholder("Log a call, tour, or proposal…").fill("Kickoff call: 60 heads, wants walkable CBD.");
  await page.getByRole("button", { name: "Log", exact: true }).click();
  await expect(page.getByText("Kickoff call: 60 heads")).toBeVisible();

  // ── Survey ───────────────────────────────────────────────────────────────
  await page.getByLabel("New survey title").fill("Round 1 options");
  await page.getByRole("button", { name: "Create survey" }).click();
  await expect(page.getByRole("heading", { name: "Round 1 options" })).toBeVisible();
  for (const name of ["Congress Tower", "Domain Point"]) {
    await page.getByRole("checkbox", { name: new RegExp(name) }).check();
  }
  await page.getByRole("button", { name: "Add selected" }).click();
  await expect(page.getByRole("heading", { name: "Congress Tower" })).toBeVisible();
  await page.getByRole("button", { name: /Write AI commentary/ }).click();
  await expect(page.getByText(/Wrote commentary for 2 properties/)).toBeVisible();
  await page.getByRole("button", { name: "Publish to client" }).click();
  await expect(page.getByText("Live", { exact: true })).toBeVisible();
  const shareUrl = (await page.locator("code").first().textContent())!.trim();
  expect(shareUrl).toMatch(/\/s\/[A-Za-z0-9_-]{20,}$/);
  await shot(page, "survey-builder");

  // ── Client view in a separate, signed-out browser context ────────────────
  const client = await browser.newContext();
  const cp = await client.newPage();
  await cp.goto(shareUrl);
  await expect(cp.getByText("Summit Advisors").first()).toBeVisible();
  await expect(cp.getByText("NEXUS")).toHaveCount(0);
  const card = cp.getByRole("listitem").filter({ hasText: "Congress Tower" });
  await card.getByText("Shortlist").click();
  await card.getByLabel("Comments").fill("Love the views. Can we tour Tuesday?");
  await card.getByRole("button", { name: "Send feedback" }).click();
  await expect(card.getByText("your broker has been notified")).toBeVisible();
  await shot(cp, "client-survey");
  await client.close();

  await page.goto(dealUrl);
  await expect(page.getByText(/Client shortlisted Congress Tower: "Love the views/)).toBeVisible();

  // ── Deal copilot (test-mode AI) ──────────────────────────────────────────
  await page.getByRole("button", { name: "Draft update" }).click();
  await expect(page.getByText("[Test mode] Weekly update")).toBeVisible();
  await shot(page, "deal");

  // ── Financial analysis ───────────────────────────────────────────────────
  await page.getByLabel("New comparison name").fill("Proposal round 1");
  await page.getByRole("button", { name: "Create analysis" }).click();
  await expect(page.getByRole("heading", { name: "Proposal round 1" })).toBeVisible();
  await expect(page.getByText("#1 Best")).toBeVisible();
  const rent = page.getByLabel("Option A Year-1 base rent $/RSF/yr");
  await rent.fill("30");
  await expect(page.getByRole("row", { name: /#1 Best Option A/ })).toBeVisible();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();
  await page.getByRole("button", { name: "Write narrative" }).click();
  await expect(page.getByText("[Test mode] Placeholder narrative")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Option A Year-1 base rent $/RSF/yr")).toHaveValue("30");
  await shot(page, "analysis");

  // ── Lease upload + abstract ──────────────────────────────────────────────
  await page.goto("/leases");
  await page.getByLabel("PDF (max 20 MB)").setInputFiles({ name: "not-a-pdf.pdf", mimeType: "application/pdf", buffer: Buffer.from("hello") });
  await page.getByRole("button", { name: "Upload" }).click();
  await expect(page.getByText("not-a-pdf.pdf is not a PDF.")).toBeVisible();
  await page.getByLabel("PDF (max 20 MB)").setInputFiles({
    name: "globex-lease.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF"),
  });
  await page.getByRole("button", { name: "Upload" }).click();
  await expect(page.getByRole("heading", { name: "globex-lease.pdf" })).toBeVisible();
  await page.getByRole("button", { name: /Abstract with Claude/ }).click();
  await expect(page.getByText(/This abstract was not produced by Claude/)).toBeVisible();
  const pdf = await page.request.get(page.url().replace("/leases/", "/api/leases/") + "/file");
  expect(pdf.headers()["content-type"]).toBe("application/pdf");

  // ── Pipeline + audit trail ───────────────────────────────────────────────
  await page.goto("/deals");
  await expect(page.getByRole("link", { name: "Globex — HQ relocation" })).toBeVisible();
  await page.goto("/settings");
  await expect(page.getByRole("cell", { name: "lease-abstract" })).toBeVisible();
  await page.goto("/dashboard");
  await expect(page.getByText(/Client shortlisted Congress Tower/)).toBeVisible();
  await shot(page, "dashboard");
});

test("a second brokerage cannot see the first one's data", async ({ page }) => {
  await page.goto("/signup");
  await page.getByLabel("Brokerage name").fill("Other Brokerage");
  await page.getByLabel("Your name").fill("Olly");
  await page.getByLabel("Work email").fill("olly@other.test");
  await page.getByLabel("Password").fill("another-strong-pw");
  await page.getByRole("button", { name: "Create workspace" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await page.goto("/deals");
  await expect(page.getByText("Globex")).toHaveCount(0);
  await page.goto("/properties");
  // The page shows a sample CSV that mentions the building name, so check table cells only.
  await expect(page.getByRole("cell", { name: /Congress Tower/ })).toHaveCount(0);
  await expect(page.getByText("No properties yet")).toBeVisible();
});
