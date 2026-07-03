import {
  pgTable,
  uuid,
  text,
  integer,
  doublePrecision,
  boolean,
  timestamp,
  date,
} from "drizzle-orm/pg-core";

export const trialRequestsTable = pgTable("trial_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  schoolName: text("school_name").notNull(),
  contactPerson: text("contact_person").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  city: text("city"),
  planName: text("plan_name"),
  status: text("status").notNull().default("pending"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const plansTable = pgTable("plans", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  monthlyPrice: doublePrecision("monthly_price").notNull().default(0),
  maxStudents: integer("max_students").notNull().default(0),
  maxStaff: integer("max_staff").notNull().default(0),
  features: text("features").array().notNull().default([]),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const schoolsTable = pgTable("schools", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  address: text("address"),
  phone: text("phone"),
  email: text("email"),
  logoUrl: text("logo_url"),
  adminEmail: text("admin_email"),
  planId: uuid("plan_id"),
  subscriptionStatus: text("subscription_status").notNull().default("trial"),
  selfPayEnabled: boolean("self_pay_enabled").notNull().default(false),
  monthlyPrice: doublePrecision("monthly_price").notNull().default(0),
  maxStudents: integer("max_students").notNull().default(500),
  maxStaff: integer("max_staff").notNull().default(100),
  currentPeriodEnd: date("current_period_end", { mode: "string" }),
  campusGroupId: uuid("campus_group_id"),
  trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const subscriptionInvoicesTable = pgTable("subscription_invoices", {
  id: uuid("id").primaryKey().defaultRandom(),
  invoiceNumber: text("invoice_number"),
  schoolId: uuid("school_id").notNull(),
  periodStart: date("period_start", { mode: "string" }).notNull(),
  periodEnd: date("period_end", { mode: "string" }).notNull(),
  dueDate: date("due_date", { mode: "string" }),
  amount: doublePrecision("amount").notNull(),
  status: text("status").notNull().default("unpaid"),
  method: text("method"),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const billingBanksTable = pgTable("billing_banks", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  logoUrl: text("logo_url"),
  accountTitle: text("account_title"),
  accountNumber: text("account_number"),
  iban: text("iban"),
  branchCode: text("branch_code"),
  swiftCode: text("swift_code"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessionsTable = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  schoolId: uuid("school_id").notNull(),
  name: text("name").notNull(),
  startDate: date("start_date", { mode: "string" }),
  endDate: date("end_date", { mode: "string" }),
  status: text("status").notNull().default("active"),
  isCurrent: boolean("is_current").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const schoolGroupsTable = pgTable("school_groups", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  code: text("code").notNull().unique(),
  description: text("description"),
  headOfficeSchoolId: uuid("head_office_school_id"),
  contactPerson: text("contact_person"),
  contactEmail: text("contact_email"),
  contactPhone: text("contact_phone"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const campusRoyaltySettingsTable = pgTable("campus_royalty_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  groupId: uuid("group_id").notNull().unique(),
  royaltyType: text("royalty_type").notNull().default("fixed"),
  amount: doublePrecision("amount").notNull().default(0),
  currency: text("currency").notNull().default("PKR"),
  dueDayOfMonth: integer("due_day_of_month").notNull().default(10),
  reminderDays: integer("reminder_days").notNull().default(3),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const campusRoyaltyRecordsTable = pgTable("campus_royalty_records", {
  id: uuid("id").primaryKey().defaultRandom(),
  groupId: uuid("group_id").notNull(),
  schoolId: uuid("school_id").notNull(),
  month: integer("month").notNull(),
  year: integer("year").notNull(),
  amountDue: doublePrecision("amount_due").notNull().default(0),
  amountPaid: doublePrecision("amount_paid").notNull().default(0),
  status: text("status").notNull().default("pending"),
  dueDate: date("due_date", { mode: "string" }),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  notes: text("notes"),
  submittedRef: text("submitted_ref"),
  submittedDate: date("submitted_date", { mode: "string" }),
  submittedAmount: doublePrecision("submitted_amount"),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  rejectionNotes: text("rejection_notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const campusRoyaltyPaymentLogsTable = pgTable("campus_royalty_payment_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  recordId: uuid("record_id").notNull(),
  schoolId: uuid("school_id").notNull(),
  action: text("action").notNull(),
  actorName: text("actor_name"),
  amount: doublePrecision("amount"),
  ref: text("ref"),
  paymentDate: date("payment_date", { mode: "string" }),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const royaltyNotificationsTable = pgTable("royalty_notifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  groupId: uuid("group_id").notNull(),
  schoolId: uuid("school_id").notNull(),
  royaltyRecordId: uuid("royalty_record_id"),
  type: text("type").notNull().default("reminder"), // reminder | overdue | overdue_summary
  title: text("title").notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Plan = typeof plansTable.$inferSelect;
export type School = typeof schoolsTable.$inferSelect;
export type SubscriptionInvoice = typeof subscriptionInvoicesTable.$inferSelect;
export type BillingBank = typeof billingBanksTable.$inferSelect;
export type Session = typeof sessionsTable.$inferSelect;
export type SchoolGroup = typeof schoolGroupsTable.$inferSelect;
export type CampusRoyaltySettings = typeof campusRoyaltySettingsTable.$inferSelect;
export type CampusRoyaltyRecord = typeof campusRoyaltyRecordsTable.$inferSelect;
export type CampusRoyaltyPaymentLog = typeof campusRoyaltyPaymentLogsTable.$inferSelect;
export type RoyaltyNotification = typeof royaltyNotificationsTable.$inferSelect;
