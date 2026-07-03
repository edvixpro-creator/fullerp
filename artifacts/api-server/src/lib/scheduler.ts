import { db, schoolsTable, subscriptionInvoicesTable, announcementsTable, campusRoyaltySettingsTable, campusRoyaltyRecordsTable, royaltyNotificationsTable, schoolGroupsTable } from "@workspace/db";
import { eq, inArray, lt, and, isNull, lte, or, gte, ne } from "drizzle-orm";
import { logger } from "./logger";
import { dispatchAnnouncementNotifications } from "./announcements";

async function expireOverdueSubscriptions(): Promise<void> {
  const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD

  // Find distinct school IDs that have an unpaid invoice past due date
  const overdueRows = await db
    .selectDistinct({ schoolId: subscriptionInvoicesTable.schoolId })
    .from(subscriptionInvoicesTable)
    .where(
      and(
        eq(subscriptionInvoicesTable.status, "unpaid"),
        lt(subscriptionInvoicesTable.dueDate, today),
      ),
    );

  if (overdueRows.length === 0) return;

  const schoolIds = overdueRows
    .map((r) => r.schoolId)
    .filter((id): id is string => !!id);

  // Transition active/trial schools to past_due (suspended schools stay suspended)
  const expired = await db
    .update(schoolsTable)
    .set({ subscriptionStatus: "past_due" })
    .where(
      and(
        inArray(schoolsTable.id, schoolIds),
        inArray(schoolsTable.subscriptionStatus, ["active", "trial"]),
      ),
    )
    .returning({ id: schoolsTable.id, name: schoolsTable.name });

  if (expired.length > 0) {
    logger.info(
      { count: expired.length, schools: expired.map((s) => s.name) },
      "Auto-expired overdue subscriptions",
    );
  }
}

async function publishScheduledAnnouncements(): Promise<void> {
  const now = new Date();

  // Find scheduled announcements whose publishAt has arrived and haven't been dispatched yet
  const due = await db
    .select({
      id: announcementsTable.id,
      schoolId: announcementsTable.schoolId,
      sendSms: announcementsTable.sendSms,
      sendEmail: announcementsTable.sendEmail,
      audience: announcementsTable.audience,
      classId: announcementsTable.classId,
    })
    .from(announcementsTable)
    .where(
      and(
        // Has a scheduled publish time that has now passed
        lte(announcementsTable.publishAt, now),
        // Not null publish time (i.e., was actually scheduled, not immediate)
        or(isNull(announcementsTable.dispatchedAt)),
      ),
    );

  if (due.length === 0) return;

  logger.info({ count: due.length }, "Publishing scheduled announcements");

  for (const ann of due) {
    try {
      await dispatchAnnouncementNotifications(
        ann.id,
        ann.schoolId,
        ann.sendSms,
        ann.sendEmail,
        ann.audience,
        ann.classId,
      );
    } catch (err) {
      logger.error({ err, announcementId: ann.id }, "Failed to dispatch scheduled announcement");
    }
  }
}

async function checkRoyaltyReminders(): Promise<void> {
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10); // YYYY-MM-DD

  // Load all campus groups with royalty settings
  const settings = await db.select().from(campusRoyaltySettingsTable);
  if (settings.length === 0) return;

  for (const s of settings) {
    try {
      const reminderDays = s.reminderDays ?? 3;

      // Compute the threshold date: today + reminderDays
      const thresholdDate = new Date(now);
      thresholdDate.setDate(thresholdDate.getDate() + reminderDays);
      const thresholdStr = thresholdDate.toISOString().slice(0, 10);

      // Find pending/overdue records in this group
      const records = await db
        .select()
        .from(campusRoyaltyRecordsTable)
        .where(
          and(
            eq(campusRoyaltyRecordsTable.groupId, s.groupId),
            ne(campusRoyaltyRecordsTable.status, "paid"),
          ),
        );

      if (records.length === 0) continue;

      // Get group info for head office school id
      const [group] = await db
        .select()
        .from(schoolGroupsTable)
        .where(eq(schoolGroupsTable.id, s.groupId));
      if (!group) continue;

      // Get campus names
      const campusIds = [...new Set(records.map(r => r.schoolId))];
      const campuses = await db
        .select({ id: schoolsTable.id, name: schoolsTable.name })
        .from(schoolsTable)
        .where(inArray(schoolsTable.id, campusIds));
      const campusMap = Object.fromEntries(campuses.map(c => [c.id, c.name]));

      const overdueForHO: string[] = [];

      for (const record of records) {
        const isOverdue = record.dueDate && record.dueDate < todayStr;
        const isDueSoon = record.dueDate && record.dueDate >= todayStr && record.dueDate <= thresholdStr;

        if (!isOverdue && !isDueSoon) continue;

        const campusName = campusMap[record.schoolId] ?? "Your campus";
        const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
        const periodLabel = `${monthNames[(record.month ?? 1) - 1]} ${record.year}`;
        const amountLabel = `${s.currency} ${record.amountDue.toLocaleString()}`;

        // Check if we already sent a notification of this type for this record today
        const startOfDay = new Date(now);
        startOfDay.setHours(0, 0, 0, 0);

        if (isOverdue) {
          // Notification for the campus itself
          const existingForCampus = await db
            .select({ id: royaltyNotificationsTable.id })
            .from(royaltyNotificationsTable)
            .where(
              and(
                eq(royaltyNotificationsTable.schoolId, record.schoolId),
                eq(royaltyNotificationsTable.royaltyRecordId, record.id),
                eq(royaltyNotificationsTable.type, "overdue"),
                gte(royaltyNotificationsTable.createdAt, startOfDay),
              ),
            );

          if (existingForCampus.length === 0) {
            await db.insert(royaltyNotificationsTable).values({
              groupId: s.groupId,
              schoolId: record.schoolId,
              royaltyRecordId: record.id,
              type: "overdue",
              title: "Royalty Payment Overdue",
              message: `Your royalty payment of ${amountLabel} for ${periodLabel} was due on ${record.dueDate}. Please make payment immediately to avoid penalties.`,
            });
          }

          overdueForHO.push(campusName);
        } else if (isDueSoon) {
          const daysLeft = Math.ceil(
            (new Date(record.dueDate!).getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
          );

          const existingReminder = await db
            .select({ id: royaltyNotificationsTable.id })
            .from(royaltyNotificationsTable)
            .where(
              and(
                eq(royaltyNotificationsTable.schoolId, record.schoolId),
                eq(royaltyNotificationsTable.royaltyRecordId, record.id),
                eq(royaltyNotificationsTable.type, "reminder"),
                gte(royaltyNotificationsTable.createdAt, startOfDay),
              ),
            );

          if (existingReminder.length === 0) {
            await db.insert(royaltyNotificationsTable).values({
              groupId: s.groupId,
              schoolId: record.schoolId,
              royaltyRecordId: record.id,
              type: "reminder",
              title: "Royalty Payment Due Soon",
              message: `Your royalty payment of ${amountLabel} for ${periodLabel} is due in ${daysLeft} day${daysLeft !== 1 ? "s" : ""} (${record.dueDate}). Please arrange payment promptly.`,
            });
          }
        }
      }

      // Send head-office summary if there are newly overdue campuses
      if (overdueForHO.length > 0 && group.headOfficeSchoolId) {
        const startOfDay = new Date(now);
        startOfDay.setHours(0, 0, 0, 0);

        const existingSummary = await db
          .select({ id: royaltyNotificationsTable.id })
          .from(royaltyNotificationsTable)
          .where(
            and(
              eq(royaltyNotificationsTable.schoolId, group.headOfficeSchoolId),
              eq(royaltyNotificationsTable.type, "overdue_summary"),
              gte(royaltyNotificationsTable.createdAt, startOfDay),
            ),
          );

        if (existingSummary.length === 0) {
          const campusList = overdueForHO.join(", ");
          await db.insert(royaltyNotificationsTable).values({
            groupId: s.groupId,
            schoolId: group.headOfficeSchoolId,
            royaltyRecordId: null,
            type: "overdue_summary",
            title: `${overdueForHO.length} Campus${overdueForHO.length !== 1 ? "es" : ""} Have Overdue Royalties`,
            message: `The following campus${overdueForHO.length !== 1 ? "es have" : " has"} overdue royalty payments: ${campusList}. Review the Royalties tab for details.`,
          });
        }
      }
    } catch (err) {
      logger.error({ err, groupId: s.groupId }, "Royalty reminder check failed for group");
    }
  }

  logger.info("Royalty reminder check complete");
}

export function startScheduler(): void {
  // Run immediately when server boots
  expireOverdueSubscriptions().catch((err) =>
    logger.error({ err }, "Scheduler error on startup"),
  );
  publishScheduledAnnouncements().catch((err) =>
    logger.error({ err }, "Announcement scheduler error on startup"),
  );
  checkRoyaltyReminders().catch((err) =>
    logger.error({ err }, "Royalty reminder check error on startup"),
  );

  // Subscription expiry: check every hour
  setInterval(() => {
    expireOverdueSubscriptions().catch((err) =>
      logger.error({ err }, "Scheduler error"),
    );
  }, 60 * 60 * 1000);

  // Scheduled announcements: check every minute
  setInterval(() => {
    publishScheduledAnnouncements().catch((err) =>
      logger.error({ err }, "Announcement scheduler error"),
    );
  }, 60 * 1000);

  // Royalty reminders: check once per day (every 24 hours)
  setInterval(() => {
    checkRoyaltyReminders().catch((err) =>
      logger.error({ err }, "Royalty reminder check error"),
    );
  }, 24 * 60 * 60 * 1000);

  logger.info("Schedulers started (subscriptions: 1h, announcements: 1m, royalty-reminders: 24h)");
}
