import {
  pgTable,
  uuid,
  text,
  integer,
  timestamp,
  date,
  jsonb,
} from "drizzle-orm/pg-core";

export const complianceIssuesTable = pgTable("compliance_issues", {
  id: uuid("id").primaryKey().defaultRandom(),
  schoolId: uuid("school_id").notNull(),
  module: text("module").notNull(),
  category: text("category").notNull(),
  severity: text("severity").notNull().default("warning"),
  description: text("description").notNull(),
  affectedCount: integer("affected_count").notNull().default(0),
  status: text("status").notNull().default("open"),
  assignedTo: text("assigned_to"),
  assignedName: text("assigned_name"),
  assignedAt: timestamp("assigned_at", { withTimezone: true }),
  dueDate: date("due_date", { mode: "string" }),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  resolvedBy: text("resolved_by"),
  resolvedNote: text("resolved_note"),
  lastScannedAt: timestamp("last_scanned_at", { withTimezone: true }).defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const complianceSettingsTable = pgTable("compliance_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  schoolId: uuid("school_id").notNull().unique(),
  thresholds: jsonb("thresholds").notNull().default({}),
  ignoredChecks: jsonb("ignored_checks").notNull().default([]),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const issueCommentsTable = pgTable("issue_comments", {
  id: uuid("id").primaryKey().defaultRandom(),
  issueId: uuid("issue_id").notNull(),
  authorId: text("author_id"),
  authorName: text("author_name"),
  comment: text("comment").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
