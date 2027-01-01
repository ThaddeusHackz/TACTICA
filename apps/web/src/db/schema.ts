import { index, integer, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

/** Repeat-pattern notebook: one coaching cue, the option chosen and the one rejected. */
export const decisions = pgTable(
  "tactica_decisions",
  {
    id: serial("id").primaryKey(),
    owner: text("owner").notNull(),
    question: text("question").notNull(),
    cue: text("cue").notNull(),
    chosen: text("chosen").notNull(),
    rejected: text("rejected").notNull(),
    falsifier: text("falsifier").notNull().default(""),
    evidence: text("evidence").notNull().default(""),
    confirmations: integer("confirmations").notNull().default(0),
    reversals: integer("reversals").notNull().default(0),
    missing: integer("missing").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("tactica_decisions_owner_idx").on(t.owner)],
);

/** Registered source files. Only the fingerprint and metadata are stored, never the media. */
export const intakeAssets = pgTable(
  "tactica_intake_assets",
  {
    id: serial("id").primaryKey(),
    owner: text("owner").notNull(),
    sha256: text("sha256").notNull(),
    fileName: text("file_name").notNull(),
    kind: text("kind").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    rightsType: text("rights_type").notNull(),
    purpose: text("purpose").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("tactica_intake_owner_sha_idx").on(t.owner, t.sha256)],
);
