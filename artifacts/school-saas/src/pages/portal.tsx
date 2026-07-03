import { useGetMe, getGetMeQueryKey } from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";
import { Redirect } from "wouter";
import { usePoPreview } from "@/contexts/po-preview-context";
import Layout from "@/components/layout";
import { Skeleton } from "@/components/ui/skeleton";
import PlatformDashboard from "./admin/dashboard";
import SchoolAdminDashboard from "./school/dashboard";
import TeacherDashboard from "./teacher/dashboard";
import StudentDashboard from "./student/dashboard";
import ParentDashboard from "./parent/dashboard";
import {
  GraduationCap, Users, School, CheckSquare, CircleDollarSign,
  Wallet, BarChart2, ClipboardList, TrendingUp, TrendingDown,
  BookOpen, Calendar, Shield,
} from "lucide-react";

const BUILT_IN_ROLES = ["platform_owner", "school_admin", "teacher", "student", "parent"];
const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";

function apiFetch(path: string) {
  return fetch(`${BASE}${path}`, { credentials: "include" }).then((r) => {
    if (!r.ok) throw new Error(`${r.status}`);
    return r.json();
  });
}

// ── Generic stat card ────────────────────────────────────────────────────────

interface StatCardProps {
  icon: React.ElementType;
  iconColor: string;
  iconBg: string;
  label: string;
  value: string | number | undefined;
  sub?: string;
  trend?: "up" | "down" | null;
  loading?: boolean;
}

function StatCard({ icon: Icon, iconColor, iconBg, label, value, sub, trend, loading }: StatCardProps) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 p-5 flex flex-col gap-4 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${iconBg}`}>
          <Icon className={`w-5 h-5 ${iconColor}`} />
        </div>
        {trend && (
          <span className={`flex items-center gap-0.5 text-xs font-medium px-2 py-1 rounded-full ${trend === "up" ? "text-emerald-600 bg-emerald-50" : "text-red-500 bg-red-50"}`}>
            {trend === "up" ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
          </span>
        )}
      </div>
      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-7 w-24" />
          <Skeleton className="h-4 w-32" />
        </div>
      ) : (
        <div>
          <p className="text-2xl font-bold text-slate-800">
            {value !== undefined && value !== null ? value : "—"}
          </p>
          <p className="text-sm text-slate-500 mt-0.5">{label}</p>
          {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
        </div>
      )}
    </div>
  );
}

// ── Per-module data hooks ─────────────────────────────────────────────────────

function useStudentStats(enabled: boolean) {
  return useQuery({
    queryKey: ["widget-students"],
    enabled,
    retry: false,
    queryFn: () => apiFetch("/api/students?status=active&limit=1&offset=0"),
  });
}

function useStaffStats(enabled: boolean) {
  return useQuery({
    queryKey: ["widget-staff"],
    enabled,
    retry: false,
    queryFn: () => apiFetch("/api/staff?status=active&limit=1&offset=0"),
  });
}

function useClassStats(enabled: boolean) {
  return useQuery({
    queryKey: ["widget-classes"],
    enabled,
    retry: false,
    queryFn: () => apiFetch("/api/classes"),
  });
}

function useFeeStats(enabled: boolean) {
  return useQuery({
    queryKey: ["widget-fees"],
    enabled,
    retry: false,
    queryFn: () => apiFetch("/api/fees/summary"),
  });
}

function useAttendanceStats(enabled: boolean) {
  const today = new Date().toISOString().slice(0, 10);
  return useQuery({
    queryKey: ["widget-attendance", today],
    enabled,
    retry: false,
    queryFn: () => apiFetch(`/api/attendance/student/date-stats?date=${today}`),
  });
}

function usePayrollStats(enabled: boolean) {
  return useQuery({
    queryKey: ["widget-payroll"],
    enabled,
    retry: false,
    queryFn: () => apiFetch("/api/payroll"),
  });
}

function useAccountingStats(enabled: boolean) {
  return useQuery({
    queryKey: ["widget-accounting"],
    enabled,
    retry: false,
    queryFn: () => apiFetch("/api/accounting/summary"),
  });
}

function useFrontDeskStats(enabled: boolean) {
  return useQuery({
    queryKey: ["widget-front-desk"],
    enabled,
    retry: false,
    queryFn: () => apiFetch("/api/front-desk/stats"),
  });
}

function useCurriculumStats(enabled: boolean) {
  return useQuery({
    queryKey: ["widget-curriculum"],
    enabled,
    retry: false,
    queryFn: () => apiFetch("/api/curriculum/analytics"),
  });
}

// ── Main custom dashboard ────────────────────────────────────────────────────

function CustomRoleDashboard({ role, schoolId }: { role: string; schoolId: string }) {
  const { data: perms, isLoading: permsLoading } = useQuery({
    queryKey: ["me-permissions", schoolId, role],
    queryFn: () => apiFetch("/api/me/permissions").then((d) => (Array.isArray(d) ? d : [])),
  });

  const has = (module: string) =>
    !!(perms ?? []).find((p: any) => p.module === module && p.canView);

  const studentQ      = useStudentStats(has("Students"));
  const staffQ        = useStaffStats(has("Staff"));
  const classQ        = useClassStats(has("Classes"));
  const feeQ          = useFeeStats(has("Fees"));
  const attendanceQ   = useAttendanceStats(has("Attendance"));
  const payrollQ      = usePayrollStats(has("Payroll"));
  const accountingQ   = useAccountingStats(has("Accounting"));
  const frontDeskQ    = useFrontDeskStats(has("Front Desk"));
  const curriculumQ   = useCurriculumStats(has("Curriculum"));

  const now  = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  // Build widget list based on granted permissions
  const widgets: React.ReactNode[] = [];

  if (has("Students")) {
    const total = studentQ.data?.total ?? studentQ.data?.count ?? studentQ.data?.length;
    widgets.push(
      <StatCard key="students"
        icon={GraduationCap} iconColor="text-emerald-600" iconBg="bg-emerald-50"
        label="Active Students" value={total} trend="up"
        loading={studentQ.isLoading}
      />,
    );
  }

  if (has("Staff")) {
    const total = staffQ.data?.total ?? staffQ.data?.count ?? staffQ.data?.length;
    widgets.push(
      <StatCard key="staff"
        icon={Users} iconColor="text-cyan-600" iconBg="bg-cyan-50"
        label="Active Staff" value={total}
        loading={staffQ.isLoading}
      />,
    );
  }

  if (has("Classes")) {
    const total = Array.isArray(classQ.data) ? classQ.data.length : classQ.data?.total;
    widgets.push(
      <StatCard key="classes"
        icon={School} iconColor="text-orange-600" iconBg="bg-orange-50"
        label="Total Classes" value={total}
        loading={classQ.isLoading}
      />,
    );
  }

  if (has("Attendance")) {
    const pct = attendanceQ.data?.presentPercent ?? attendanceQ.data?.percentage;
    widgets.push(
      <StatCard key="attendance"
        icon={CheckSquare} iconColor="text-teal-600" iconBg="bg-teal-50"
        label="Today's Attendance" value={pct !== undefined ? `${pct}%` : undefined}
        sub="Student attendance rate"
        loading={attendanceQ.isLoading}
      />,
    );
  }

  if (has("Fees")) {
    const collected = feeQ.data?.totalCollected ?? feeQ.data?.todayCollection;
    const fmt = (v: number | undefined) =>
      v !== undefined ? new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", maximumFractionDigits: 0 }).format(v) : undefined;
    widgets.push(
      <StatCard key="fees"
        icon={CircleDollarSign} iconColor="text-green-600" iconBg="bg-green-50"
        label="Fee Collected" value={fmt(collected)}
        sub={feeQ.data?.outstanding !== undefined ? `Outstanding: ${fmt(feeQ.data.outstanding)}` : undefined}
        trend="up"
        loading={feeQ.isLoading}
      />,
    );
  }

  if (has("Payroll")) {
    const month = now.toISOString().slice(0, 7);
    const records: any[] = Array.isArray(payrollQ.data) ? payrollQ.data : [];
    const thisMonth = records.filter((r) => r.month === month);
    const totalNet = thisMonth.reduce((s, r) => s + (r.netSalary ?? 0), 0);
    const fmt = (v: number) =>
      new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", maximumFractionDigits: 0 }).format(v);
    widgets.push(
      <StatCard key="payroll"
        icon={Wallet} iconColor="text-lime-600" iconBg="bg-lime-50"
        label="Payroll This Month" value={payrollQ.isError ? undefined : fmt(totalNet)}
        sub={`${thisMonth.length} staff processed`}
        loading={payrollQ.isLoading}
      />,
    );
  }

  if (has("Accounting")) {
    const income  = accountingQ.data?.totalIncome  ?? accountingQ.data?.income;
    const expense = accountingQ.data?.totalExpense ?? accountingQ.data?.expense;
    const fmt = (v: number | undefined) =>
      v !== undefined ? new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", maximumFractionDigits: 0 }).format(v) : undefined;
    widgets.push(
      <StatCard key="accounting-income"
        icon={TrendingUp} iconColor="text-violet-600" iconBg="bg-violet-50"
        label="Total Income" value={fmt(income)}
        loading={accountingQ.isLoading}
      />,
      <StatCard key="accounting-expense"
        icon={BarChart2} iconColor="text-rose-600" iconBg="bg-rose-50"
        label="Total Expenses" value={fmt(expense)}
        trend="down"
        loading={accountingQ.isLoading}
      />,
    );
  }

  if (has("Front Desk")) {
    const visitors   = frontDeskQ.data?.todayVisitors ?? frontDeskQ.data?.visitorCount;
    const inquiries  = frontDeskQ.data?.pendingInquiries ?? frontDeskQ.data?.inquiryCount;
    widgets.push(
      <StatCard key="visitors"
        icon={ClipboardList} iconColor="text-blue-600" iconBg="bg-blue-50"
        label="Today's Visitors" value={visitors}
        sub={inquiries !== undefined ? `${inquiries} pending inquiries` : undefined}
        loading={frontDeskQ.isLoading}
      />,
    );
  }

  if (has("Curriculum")) {
    const books = curriculumQ.data?.totalBooks ?? curriculumQ.data?.books;
    widgets.push(
      <StatCard key="curriculum"
        icon={BookOpen} iconColor="text-purple-600" iconBg="bg-purple-50"
        label="Curriculum Books" value={books}
        loading={curriculumQ.isLoading}
      />,
    );
  }

  if (has("Timetable") || has("Date Sheet")) {
    widgets.push(
      <StatCard key="schedule"
        icon={Calendar} iconColor="text-sky-600" iconBg="bg-sky-50"
        label="Schedule Active" value="View →"
        sub="Timetable & date sheet"
        loading={false}
      />,
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1">{greeting}</p>
          <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">
            Logged in as{" "}
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-violet-100 text-violet-700">
              {role}
            </span>
          </p>
        </div>
        <div className="text-right text-sm text-slate-400 hidden sm:block">
          <p className="font-medium text-slate-600">{now.toLocaleDateString("en-US", { weekday: "long" })}</p>
          <p>{now.toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" })}</p>
        </div>
      </div>

      {/* Widgets */}
      {permsLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}
        </div>
      ) : widgets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-16 text-center">
          <div className="mx-auto w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-4">
            <Shield className="w-6 h-6 text-slate-400" />
          </div>
          <p className="text-base font-semibold text-slate-600">No modules assigned</p>
          <p className="text-sm text-slate-400 mt-1 max-w-sm mx-auto">
            Ask your administrator to enable module permissions for the{" "}
            <span className="font-medium text-slate-600">{role}</span> role under User Management → Permissions.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {widgets}
        </div>
      )}
    </div>
  );
}

// ── Portal router ────────────────────────────────────────────────────────────

export default function PortalRouter() {
  const { data: me, isLoading } = useGetMe({ query: { queryKey: getGetMeQueryKey(), staleTime: 0 } });
  // Preview state lives only in React memory — always false on page load.
  // Even if stale cache has activeRole="teacher", the isPlatformOwner&&!active guard
  // routes to PlatformDashboard until the owner explicitly activates a school preview.
  const { active: poPreviewActive } = usePoPreview();

  if (isLoading) {
    return (
      <Layout>
        <Skeleton className="w-full h-64" />
      </Layout>
    );
  }

  if (!me) return <Redirect to="/sign-in" />;

  // Platform owners land on owner dashboard unless they explicitly activated a school preview
  // in this page session via the context switcher (poPreviewActive = true).
  const rawRole = me.activeRole || (me.isPlatformOwner ? "platform_owner" : null);
  const role = me.isPlatformOwner && !poPreviewActive ? "platform_owner" : rawRole;
  const isCustomRole = !!role && !BUILT_IN_ROLES.includes(role);

  return (
    <Layout>
      {role === "platform_owner" && <PlatformDashboard />}
      {role === "school_admin" && <SchoolAdminDashboard />}
      {role === "teacher" && <TeacherDashboard />}
      {role === "student" && <StudentDashboard />}
      {role === "parent" && <ParentDashboard />}
      {isCustomRole && me.activeSchoolId && (
        <CustomRoleDashboard role={role!} schoolId={me.activeSchoolId} />
      )}
    </Layout>
  );
}
