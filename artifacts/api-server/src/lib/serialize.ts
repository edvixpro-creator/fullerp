import { eq, sql, desc } from "drizzle-orm";
import {
  db,
  schoolsTable,
  plansTable,
  studentsTable,
  staffTable,
  subscriptionInvoicesTable,
  type School,
} from "@workspace/db";

export async function serializeSchool(school: School) {
  let planName: string | null = null;
  if (school.planId) {
    const [p] = await db
      .select({ name: plansTable.name })
      .from(plansTable)
      .where(eq(plansTable.id, school.planId));
    planName = p?.name ?? null;
  }
  const [{ studentCount }] = await db
    .select({ studentCount: sql<number>`count(*)::int` })
    .from(studentsTable)
    .where(eq(studentsTable.schoolId, school.id));
  const [{ staffCount }] = await db
    .select({ staffCount: sql<number>`count(*)::int` })
    .from(staffTable)
    .where(eq(staffTable.schoolId, school.id));

  return {
    id: school.id,
    name: school.name,
    slug: school.slug,
    address: school.address,
    phone: school.phone,
    email: school.email,
    logoUrl: school.logoUrl,
    adminEmail: school.adminEmail,
    planId: school.planId,
    planName,
    subscriptionStatus: school.subscriptionStatus as
      | "trial"
      | "active"
      | "past_due"
      | "suspended",
    selfPayEnabled: school.selfPayEnabled,
    monthlyPrice: school.monthlyPrice,
    maxStudents: school.maxStudents,
    maxStaff: school.maxStaff,
    studentCount: Number(studentCount),
    staffCount: Number(staffCount),
    currentPeriodEnd: await (async () => {
      if (school.currentPeriodEnd) return new Date(school.currentPeriodEnd);
      const [latest] = await db
        .select({ periodEnd: subscriptionInvoicesTable.periodEnd })
        .from(subscriptionInvoicesTable)
        .where(eq(subscriptionInvoicesTable.schoolId, school.id))
        .orderBy(desc(subscriptionInvoicesTable.periodEnd))
        .limit(1);
      return latest?.periodEnd ? new Date(latest.periodEnd) : null;
    })(),
    trialEndsAt: school.trialEndsAt ?? null,
    createdAt: school.createdAt,
  };
}
