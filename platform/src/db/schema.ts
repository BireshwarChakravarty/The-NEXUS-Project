/**
 * NEXUS data model.
 *
 * Multi-tenancy is in the schema from the first migration: every tenant-owned
 * row carries `org_id`, and the data-access layer (src/lib/dal) never queries a
 * tenant table without filtering on the caller's organization.
 */
import { relations, sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  customType,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Buffer | Uint8Array }>({
  dataType: () => "bytea",
  fromDriver: (v) => (Buffer.isBuffer(v) ? v : Buffer.from(v)),
});

const id = () => uuid("id").primaryKey().default(sql`gen_random_uuid()`);
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const orgRef = () =>
  uuid("org_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" });

export const roleEnum = pgEnum("role", ["admin", "broker", "viewer"]);
export const contactKindEnum = pgEnum("contact_kind", ["client", "landlord", "broker", "vendor", "other"]);
export const dealStageEnum = pgEnum("deal_stage", [
  "prospect",
  "requirements",
  "touring",
  "proposals",
  "negotiation",
  "lease_review",
  "closed_won",
  "closed_lost",
]);
export const activityTypeEnum = pgEnum("activity_type", [
  "note",
  "stage_change",
  "tour",
  "proposal",
  "client_feedback",
  "ai",
]);
export const clientStatusEnum = pgEnum("client_status", ["none", "interested", "shortlist", "rejected"]);
export const docStatusEnum = pgEnum("doc_status", ["uploaded", "processing", "done", "error"]);

// ── Tenancy & identity ──────────────────────────────────────────────────────

export const organizations = pgTable("organizations", {
  id: id(),
  name: text("name").notNull(),
  /** White-label: the name clients see on portals and exports. */
  brandName: text("brand_name").notNull(),
  primaryColor: text("primary_color").notNull().default("#2B50D9"),
  accentColor: text("accent_color").notNull().default("#0F6B5C"),
  logoUrl: text("logo_url"),
  /** Reserved for custom-domain routing of client portals (Phase 1b). */
  customDomain: text("custom_domain"),
  replyToEmail: text("reply_to_email"),
  createdAt: createdAt(),
});

export const users = pgTable(
  "users",
  {
    id: id(),
    orgId: orgRef(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: roleEnum("role").notNull().default("broker"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("users_email_idx").on(t.email)],
);

export const sessions = pgTable("sessions", {
  /** SHA-256 of the session token; the raw token only lives in the cookie. */
  id: text("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: createdAt(),
});

// ── CRM ─────────────────────────────────────────────────────────────────────

export const contacts = pgTable(
  "contacts",
  {
    id: id(),
    orgId: orgRef(),
    name: text("name").notNull(),
    company: text("company"),
    email: text("email"),
    phone: text("phone"),
    kind: contactKindEnum("kind").notNull().default("client"),
    notes: text("notes"),
    createdAt: createdAt(),
  },
  (t) => [index("contacts_org_idx").on(t.orgId)],
);

export const deals = pgTable(
  "deals",
  {
    id: id(),
    orgId: orgRef(),
    name: text("name").notNull(),
    clientContactId: uuid("client_contact_id").references(() => contacts.id, { onDelete: "set null" }),
    ownerUserId: uuid("owner_user_id").references(() => users.id, { onDelete: "set null" }),
    stage: dealStageEnum("stage").notNull().default("prospect"),
    targetMarket: text("target_market"),
    sizeMinRsf: integer("size_min_rsf"),
    sizeMaxRsf: integer("size_max_rsf"),
    budgetPsf: doublePrecision("budget_psf"),
    targetMoveIn: date("target_move_in"),
    currentLeaseExpiry: date("current_lease_expiry"),
    requirements: text("requirements"),
    lastActivityAt: timestamp("last_activity_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: createdAt(),
  },
  (t) => [index("deals_org_idx").on(t.orgId)],
);

export const dealActivities = pgTable(
  "deal_activities",
  {
    id: id(),
    orgId: orgRef(),
    dealId: uuid("deal_id")
      .notNull()
      .references(() => deals.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    type: activityTypeEnum("type").notNull().default("note"),
    body: text("body").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("activities_deal_idx").on(t.dealId)],
);

// ── Market surveys ──────────────────────────────────────────────────────────

export const properties = pgTable(
  "properties",
  {
    id: id(),
    orgId: orgRef(),
    name: text("name").notNull(),
    address: text("address").notNull(),
    city: text("city"),
    submarket: text("submarket"),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    availableRsf: integer("available_rsf"),
    askingRentPsf: doublePrecision("asking_rent_psf"),
    leaseType: text("lease_type"),
    opexPsf: doublePrecision("opex_psf"),
    buildingClass: text("building_class"),
    yearBuilt: integer("year_built"),
    floors: text("floors"),
    parkingRatio: text("parking_ratio"),
    amenities: text("amenities"),
    notes: text("notes"),
    imageUrl: text("image_url"),
    aiHeadline: text("ai_headline"),
    aiCommentary: text("ai_commentary"),
    aiHighlights: jsonb("ai_highlights").$type<string[]>(),
    createdAt: createdAt(),
  },
  (t) => [index("properties_org_idx").on(t.orgId)],
);

export const surveys = pgTable(
  "surveys",
  {
    id: id(),
    orgId: orgRef(),
    dealId: uuid("deal_id")
      .notNull()
      .references(() => deals.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    intro: text("intro"),
    /** Unguessable token for the client-facing, white-labelled survey link. */
    shareToken: text("share_token").notNull(),
    published: boolean("published").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("surveys_token_idx").on(t.shareToken), index("surveys_org_idx").on(t.orgId)],
);

export const surveyItems = pgTable(
  "survey_items",
  {
    id: id(),
    orgId: orgRef(),
    surveyId: uuid("survey_id")
      .notNull()
      .references(() => surveys.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0),
    brokerNote: text("broker_note"),
    clientStatus: clientStatusEnum("client_status").notNull().default("none"),
    clientComment: text("client_comment"),
    clientUpdatedAt: timestamp("client_updated_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("survey_items_unique").on(t.surveyId, t.propertyId)],
);

// ── Financial analysis ──────────────────────────────────────────────────────

export const analyses = pgTable(
  "analyses",
  {
    id: id(),
    orgId: orgRef(),
    dealId: uuid("deal_id")
      .notNull()
      .references(() => deals.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    /** { options: AnalysisOptions, proposals: LeaseProposal[] } */
    inputs: jsonb("inputs").notNull(),
    narrative: text("narrative"),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("analyses_deal_idx").on(t.dealId)],
);

// ── Lease documents ─────────────────────────────────────────────────────────

export const leaseDocuments = pgTable(
  "lease_documents",
  {
    id: id(),
    orgId: orgRef(),
    dealId: uuid("deal_id").references(() => deals.id, { onDelete: "set null" }),
    uploadedBy: uuid("uploaded_by").references(() => users.id, { onDelete: "set null" }),
    filename: text("filename").notNull(),
    mediaType: text("media_type").notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    /** MVP storage. Swap for object storage (S3/R2) behind the same DAL in production. */
    content: bytea("content").notNull(),
    status: docStatusEnum("status").notNull().default("uploaded"),
    abstract: jsonb("abstract"),
    error: text("error"),
    createdAt: createdAt(),
  },
  (t) => [index("lease_docs_org_idx").on(t.orgId)],
);

// ── Audit ───────────────────────────────────────────────────────────────────

export const aiRuns = pgTable(
  "ai_runs",
  {
    id: id(),
    orgId: orgRef(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    service: text("service").notNull(),
    model: text("model").notNull(),
    status: text("status").notNull(),
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    durationMs: integer("duration_ms"),
    error: text("error"),
    createdAt: createdAt(),
  },
  (t) => [index("ai_runs_org_idx").on(t.orgId)],
);

export const auditEvents = pgTable(
  "audit_events",
  {
    id: id(),
    orgId: orgRef(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    createdAt: createdAt(),
  },
  (t) => [index("audit_org_idx").on(t.orgId)],
);

// ── Relations ───────────────────────────────────────────────────────────────

export const dealsRelations = relations(deals, ({ one, many }) => ({
  client: one(contacts, { fields: [deals.clientContactId], references: [contacts.id] }),
  owner: one(users, { fields: [deals.ownerUserId], references: [users.id] }),
  activities: many(dealActivities),
  surveys: many(surveys),
  analyses: many(analyses),
}));

export const surveysRelations = relations(surveys, ({ one, many }) => ({
  deal: one(deals, { fields: [surveys.dealId], references: [deals.id] }),
  items: many(surveyItems),
}));

export const surveyItemsRelations = relations(surveyItems, ({ one }) => ({
  survey: one(surveys, { fields: [surveyItems.surveyId], references: [surveys.id] }),
  property: one(properties, { fields: [surveyItems.propertyId], references: [properties.id] }),
}));

export const dealActivitiesRelations = relations(dealActivities, ({ one }) => ({
  deal: one(deals, { fields: [dealActivities.dealId], references: [deals.id] }),
  user: one(users, { fields: [dealActivities.userId], references: [users.id] }),
}));

export const analysesRelations = relations(analyses, ({ one }) => ({
  deal: one(deals, { fields: [analyses.dealId], references: [deals.id] }),
}));

export const DEAL_STAGES = dealStageEnum.enumValues;
export type DealStage = (typeof DEAL_STAGES)[number];
export type Role = (typeof roleEnum.enumValues)[number];
