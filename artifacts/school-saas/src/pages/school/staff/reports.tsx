import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  useListStaff,
  getListStaffQueryKey,
  useGetMe,
  type Staff,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import {
  BarChart2, ClipboardList, TrendingUp, Users, Clock, PieChart as PieIcon,
  Calendar, Award, ArrowLeft, Download, ArrowRight, Printer,
} from "lucide-react";

/* ─────────────────────────── helpers ─────────────────────────── */

const apiFetch = (path: string) =>
  fetch(path, { credentials: "include" }).then((r) => (r.ok ? r.json() : null));

// Fetch each staff member's attendance records for a year, with bounded
// concurrency so large schools don't trigger a request storm.
async function fetchAttendanceByStaff(staff: { id: string }[], year: number) {
  const result: Record<string, any[]> = {};
  const CONCURRENCY = 8;
  let i = 0;
  async function worker() {
    while (i < staff.length) {
      const s = staff[i++];
      const recs = await apiFetch(`/api/staff/${s.id}/attendance?year=${year}`).catch(() => []);
      result[s.id] = Array.isArray(recs) ? recs : [];
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, staff.length) }, worker));
  return result;
}

const PALETTE = ["#6366f1", "#8b5cf6", "#3b82f6", "#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#ec4899"];

const fmtPKR = (n: number) => `PKR ${Math.round(n || 0).toLocaleString()}`;
const fullName = (s: { firstName?: string; lastName?: string | null }) =>
  `${s.firstName ?? ""} ${s.lastName ?? ""}`.trim() || "—";
const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const MONTHS_LABELS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
function monthKey(d: string | Date) {
  const dt = new Date(d);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
}
function monthLabel(key: string) {
  const [y, m] = key.split("-");
  return `${MONTHS_LABELS[parseInt(m) - 1] ?? m} ${y}`;
}
function leaveDays(from: string, to: string) {
  return Math.max(1, Math.round((new Date(to).getTime() - new Date(from).getTime()) / 86400000) + 1);
}

function downloadCSV(filename: string, rows: (string | number)[][]) {
  const csv = rows
    .map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const ANNUAL_LEAVE_ALLOWANCE = 24; // standard yearly entitlement used for "remaining" calc

const LEAVE_TYPE_LABELS: Record<string, string> = {
  casual: "Casual", sick: "Sick", annual: "Annual",
  maternity: "Maternity", paternity: "Paternity", unpaid: "Unpaid",
};

const REPORTS = [
  { id: "headcount",   icon: Users,      label: "Staff Headcount Report", desc: "Total staff by department, role, and status" },
  { id: "attendance",  icon: TrendingUp, label: "Attendance Summary",     desc: "Yearly attendance rates per staff member" },
  { id: "performance", icon: BarChart2,  label: "Performance Overview",   desc: "Assessment scores and grade distribution" },
  { id: "register",    icon: ClipboardList, label: "Staff Attendance Register", desc: "Daily attendance grid for the month" },
  { id: "leave",       icon: Clock,      label: "Leave Utilization",      desc: "Leave taken vs. remaining per employee" },
  { id: "department",  icon: PieIcon,    label: "Department Analytics",   desc: "Staff distribution across departments" },
  { id: "joining",     icon: Calendar,   label: "Joining & Exit Report",  desc: "New hires and separations by period" },
  { id: "top",         icon: Award,      label: "Top Performers",         desc: "Ranked staff by assessment results" },
] as const;

type ReportId = (typeof REPORTS)[number]["id"];

const THEAD = "bg-[#1e3a5f] text-white text-xs";

/* small presentational helpers */
function StatCard({ label, value, accent }: { label: string; value: string | number; accent?: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={`text-2xl font-bold mt-1 ${accent ?? "text-slate-800"}`}>{value}</p>
      </CardContent>
    </Card>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader className="pb-2 pt-4 px-5"><CardTitle className="text-sm">{title}</CardTitle></CardHeader>
      <CardContent className="px-2 pb-4">{children}</CardContent>
    </Card>
  );
}

function EmptyOrTable({ empty, loading, children }: { empty: boolean; loading: boolean; children: React.ReactNode }) {
  if (loading) return <div className="p-6"><Skeleton className="h-8 w-full" /></div>;
  if (empty) return <div className="p-12 text-center text-muted-foreground text-sm">No data available yet.</div>;
  return <>{children}</>;
}

/* ─────────────────────────── page ─────────────────────────── */

export default function StaffReportsPage() {
  const [active, setActive] = useState<ReportId | null>(null);
  const [registerMonth, setRegisterMonth] = useState(() => monthKey(new Date()));
  const registerYear = parseInt(registerMonth.split("-")[0], 10);

  const { data: staffData, isLoading: staffLoading } = useListStaff({
    query: { queryKey: getListStaffQueryKey() },
  });
  const staff: Staff[] = useMemo(() => (Array.isArray(staffData) ? staffData : []), [staffData]);

  // Expensive report data is only fetched once the matching report is opened,
  // so the landing grid stays lightweight.
  const { data: assessments = [], isLoading: assessLoading } = useQuery({
    queryKey: ["staff-reports-assessments"],
    enabled: active === "performance" || active === "top",
    queryFn: () => apiFetch("/api/staff-assessment/assessments"),
    select: (d: any) => (Array.isArray(d) ? d : []),
  });

  const { data: leaves = [], isLoading: leaveLoading } = useQuery({
    queryKey: ["staff-reports-leaves"],
    enabled: active === "leave",
    queryFn: () => apiFetch("/api/hr/leave-requests"),
    select: (d: any) => (Array.isArray(d) ? d : []),
  });

  const currentYear = new Date().getFullYear();
  const staffIds = staff.map((s) => s.id).join(",");
  const { data: attendanceByStaff = {}, isLoading: attLoading } = useQuery({
    queryKey: ["staff-reports-attendance", currentYear, staffIds],
    enabled: active === "attendance" && staff.length > 0,
    queryFn: () => fetchAttendanceByStaff(staff, currentYear),
  });

  const { data: registerByStaff = {}, isLoading: registerLoading } = useQuery({
    queryKey: ["staff-reports-register", registerYear, staffIds],
    enabled: active === "register" && staff.length > 0,
    queryFn: () => fetchAttendanceByStaff(staff, registerYear),
  });

  /* ── overview / landing grid ── */
  if (!active) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/40">
        <div className="max-w-4xl mx-auto px-6 py-12">
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 shadow-lg shadow-indigo-200 mb-5">
              <BarChart2 className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-slate-800 mb-2">Staff Reports</h1>
            <p className="text-slate-500 max-w-md mx-auto text-sm leading-relaxed">
              Comprehensive HR analytics built from your live staff, attendance, payroll, leave and assessment data.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {REPORTS.map(({ id, icon: Icon, label, desc }) => (
              <button
                key={id}
                onClick={() => setActive(id)}
                className="group flex items-start gap-4 bg-white/80 backdrop-blur-sm border border-slate-100 rounded-xl p-4 shadow-sm text-left transition hover:shadow-md hover:border-indigo-200 hover:-translate-y-0.5"
              >
                <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-indigo-50 flex items-center justify-center group-hover:bg-indigo-100 transition">
                  <Icon className="w-4 h-4 text-indigo-500" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-slate-700">{label}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{desc}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-400 transition mt-0.5" />
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const meta = REPORTS.find((r) => r.id === active)!;

  return (
    <div className="min-h-screen bg-slate-50/50">
      <div className="max-w-6xl mx-auto px-6 py-6">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="sm" onClick={() => setActive(null)} className="gap-1.5">
            <ArrowLeft size={15} /> Back
          </Button>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
              <meta.icon className="w-4 h-4 text-indigo-500" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-800 leading-tight">{meta.label}</h1>
              <p className="text-xs text-slate-400">{meta.desc}</p>
            </div>
          </div>
        </div>

        {active === "headcount"   && <HeadcountReport   staff={staff} loading={staffLoading} />}
        {active === "attendance"  && <AttendanceReport  staff={staff} data={attendanceByStaff} loading={staffLoading || attLoading} year={currentYear} />}
        {active === "performance" && <PerformanceReport staff={staff} assessments={assessments} loading={assessLoading} />}
        {active === "register"    && <RegisterReport    staff={staff} data={registerByStaff} loading={staffLoading || registerLoading} month={registerMonth} setMonth={setRegisterMonth} />}
        {active === "leave"       && <LeaveReport       staff={staff} leaves={leaves} loading={leaveLoading} />}
        {active === "department"  && <DepartmentReport  staff={staff} loading={staffLoading} />}
        {active === "joining"     && <JoiningReport     staff={staff} loading={staffLoading} />}
        {active === "top"         && <TopPerformersReport staff={staff} assessments={assessments} loading={assessLoading} />}
      </div>
    </div>
  );
}

/* ─────────────────────────── 1. Headcount ─────────────────────────── */

function HeadcountReport({ staff, loading }: { staff: Staff[]; loading: boolean }) {
  const stats = useMemo(() => {
    const active = staff.filter((s) => s.status === "active").length;
    const teachers = staff.filter((s) => s.role === "teacher").length;
    const admins = staff.filter((s) => s.role === "school_admin").length;
    const byDept = new Map<string, { total: number; teachers: number; admins: number; active: number }>();
    for (const s of staff) {
      const key = s.department || "Unassigned";
      const cur = byDept.get(key) ?? { total: 0, teachers: 0, admins: 0, active: 0 };
      cur.total++;
      if (s.role === "teacher") cur.teachers++;
      if (s.role === "school_admin") cur.admins++;
      if (s.status === "active") cur.active++;
      byDept.set(key, cur);
    }
    const rows = Array.from(byDept.entries())
      .map(([dept, v]) => ({ dept, ...v }))
      .sort((a, b) => b.total - a.total);
    return { active, inactive: staff.length - active, teachers, admins, rows };
  }, [staff]);

  const chart = stats.rows.slice(0, 8).map((r) => ({ name: r.dept, staff: r.total }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Total Staff" value={staff.length} />
        <StatCard label="Active" value={stats.active} accent="text-green-600" />
        <StatCard label="Teachers" value={stats.teachers} accent="text-indigo-600" />
        <StatCard label="Admins" value={stats.admins} accent="text-purple-600" />
      </div>

      {chart.length > 0 && (
        <ChartCard title="Headcount by Department">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chart}>
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="staff" fill="#6366f1" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      <div className="flex justify-end">
        <Button variant="outline" size="sm" className="gap-1.5" onClick={() =>
          downloadCSV("staff-headcount.csv", [
            ["Department", "Total", "Teachers", "Admins", "Active"],
            ...stats.rows.map((r) => [r.dept, r.total, r.teachers, r.admins, r.active]),
          ])
        }>
          <Download size={14} /> Export CSV
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <EmptyOrTable empty={stats.rows.length === 0} loading={loading}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className={THEAD}>Department</TableHead>
                  <TableHead className={`${THEAD} text-right`}>Total</TableHead>
                  <TableHead className={`${THEAD} text-right`}>Teachers</TableHead>
                  <TableHead className={`${THEAD} text-right`}>Admins</TableHead>
                  <TableHead className={`${THEAD} text-right`}>Active</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.rows.map((r) => (
                  <TableRow key={r.dept} className="hover:bg-muted/30">
                    <TableCell className="font-medium text-sm py-2">{r.dept}</TableCell>
                    <TableCell className="text-right text-sm py-2">{r.total}</TableCell>
                    <TableCell className="text-right text-sm py-2">{r.teachers}</TableCell>
                    <TableCell className="text-right text-sm py-2">{r.admins}</TableCell>
                    <TableCell className="text-right text-sm py-2 text-green-600">{r.active}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </EmptyOrTable>
        </CardContent>
      </Card>
    </div>
  );
}

/* ─────────────────────────── 2. Attendance ─────────────────────────── */

function AttendanceReport({
  staff, data, loading, year,
}: { staff: Staff[]; data: Record<string, any[]>; loading: boolean; year: number }) {
  const rows = useMemo(() => {
    return staff
      .map((s) => {
        const recs = data[s.id] ?? [];
        const c = { present: 0, absent: 0, late: 0, halfday: 0, leave: 0, holiday: 0 };
        for (const r of recs) {
          if (r.status in c) (c as any)[r.status]++;
        }
        const working = c.present + c.absent + c.late + c.halfday + c.leave;
        const rate = working > 0 ? ((c.present + c.late + c.halfday * 0.5) / working) * 100 : 0;
        return { id: s.id, name: fullName(s), dept: s.department || "—", ...c, working, rate };
      })
      .sort((a, b) => b.rate - a.rate);
  }, [staff, data]);

  const withData = rows.filter((r) => r.working > 0);
  const avgRate = withData.length > 0 ? withData.reduce((s, r) => s + r.rate, 0) / withData.length : 0;
  const totals = rows.reduce(
    (acc, r) => ({ present: acc.present + r.present, absent: acc.absent + r.absent, late: acc.late + r.late, leave: acc.leave + r.leave }),
    { present: 0, absent: 0, late: 0, leave: 0 },
  );

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">Attendance recorded in {year}.</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Avg Attendance Rate" value={`${avgRate.toFixed(1)}%`} accent="text-indigo-600" />
        <StatCard label="Total Present" value={totals.present} accent="text-green-600" />
        <StatCard label="Total Absent" value={totals.absent} accent="text-red-500" />
        <StatCard label="Total Late" value={totals.late} accent="text-amber-600" />
      </div>

      <div className="flex justify-end">
        <Button variant="outline" size="sm" className="gap-1.5" onClick={() =>
          downloadCSV(`staff-attendance-${year}.csv`, [
            ["Staff", "Department", "Present", "Absent", "Late", "Half Day", "Leave", "Rate %"],
            ...rows.map((r) => [r.name, r.dept, r.present, r.absent, r.late, r.halfday, r.leave, r.rate.toFixed(1)]),
          ])
        }>
          <Download size={14} /> Export CSV
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <EmptyOrTable empty={withData.length === 0} loading={loading}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className={THEAD}>Staff</TableHead>
                  <TableHead className={THEAD}>Department</TableHead>
                  <TableHead className={`${THEAD} text-right`}>Present</TableHead>
                  <TableHead className={`${THEAD} text-right`}>Absent</TableHead>
                  <TableHead className={`${THEAD} text-right`}>Late</TableHead>
                  <TableHead className={`${THEAD} text-right`}>Leave</TableHead>
                  <TableHead className={`${THEAD} text-right`}>Rate</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.filter((r) => r.working > 0).map((r) => (
                  <TableRow key={r.id} className="hover:bg-muted/30">
                    <TableCell className="font-medium text-sm py-2">{r.name}</TableCell>
                    <TableCell className="text-sm py-2 text-muted-foreground">{r.dept}</TableCell>
                    <TableCell className="text-right text-sm py-2 text-green-600">{r.present}</TableCell>
                    <TableCell className="text-right text-sm py-2 text-red-500">{r.absent}</TableCell>
                    <TableCell className="text-right text-sm py-2 text-amber-600">{r.late}</TableCell>
                    <TableCell className="text-right text-sm py-2">{r.leave}</TableCell>
                    <TableCell className="text-right text-sm py-2 font-semibold">
                      <Badge variant="outline" className={
                        r.rate >= 90 ? "bg-green-50 text-green-700" :
                        r.rate >= 75 ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-700"
                      }>{r.rate.toFixed(0)}%</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </EmptyOrTable>
        </CardContent>
      </Card>
    </div>
  );
}

/* ─────────────────────────── 3. Performance ─────────────────────────── */

function PerformanceReport({
  staff, assessments, loading,
}: { staff: Staff[]; assessments: any[]; loading: boolean }) {
  const nameById = useMemo(() => {
    const m = new Map<string, string>();
    staff.forEach((s) => m.set(s.id, fullName(s)));
    return m;
  }, [staff]);

  const { gradeDist, avgPercent, rows } = useMemo(() => {
    const dist = new Map<string, number>();
    let sum = 0, n = 0;
    const rs = assessments.map((a) => {
      const g = a.overallGrade || "N/A";
      dist.set(g, (dist.get(g) ?? 0) + 1);
      const p = num(a.overallPercent);
      if (a.overallPercent != null) { sum += p; n++; }
      return {
        id: a.id,
        name: nameById.get(a.staffId) ?? "—",
        score: a.overallScore,
        percent: p,
        grade: g,
      };
    });
    return {
      gradeDist: Array.from(dist.entries()).map(([grade, count]) => ({ grade, count })),
      avgPercent: n > 0 ? sum / n : 0,
      rows: rs.sort((a, b) => b.percent - a.percent),
    };
  }, [assessments, nameById]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <StatCard label="Assessments" value={assessments.length} />
        <StatCard label="Avg Score" value={`${avgPercent.toFixed(1)}%`} accent="text-indigo-600" />
        <StatCard label="Grades Awarded" value={gradeDist.length} accent="text-purple-600" />
      </div>

      {gradeDist.length > 0 && (
        <ChartCard title="Grade Distribution">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={gradeDist}>
              <XAxis dataKey="grade" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" radius={[3, 3, 0, 0]}>
                {gradeDist.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      <div className="flex justify-end">
        <Button variant="outline" size="sm" className="gap-1.5" onClick={() =>
          downloadCSV("staff-performance.csv", [
            ["Staff", "Score", "Percent", "Grade"],
            ...rows.map((r) => [r.name, r.score ?? "", r.percent.toFixed(1), r.grade]),
          ])
        }>
          <Download size={14} /> Export CSV
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <EmptyOrTable empty={rows.length === 0} loading={loading}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className={THEAD}>Staff</TableHead>
                  <TableHead className={`${THEAD} text-right`}>Score</TableHead>
                  <TableHead className={`${THEAD} text-right`}>Percent</TableHead>
                  <TableHead className={`${THEAD} text-center`}>Grade</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.id} className="hover:bg-muted/30">
                    <TableCell className="font-medium text-sm py-2">{r.name}</TableCell>
                    <TableCell className="text-right text-sm py-2">{r.score ?? "—"}</TableCell>
                    <TableCell className="text-right text-sm py-2 font-semibold">{r.percent.toFixed(1)}%</TableCell>
                    <TableCell className="text-center text-sm py-2">
                      <Badge variant="outline" className="bg-indigo-50 text-indigo-700">{r.grade}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </EmptyOrTable>
        </CardContent>
      </Card>
    </div>
  );
}

/* ─────────────────────────── 4. Staff Attendance Register ─────────────────────────── */

const REGISTER_CODES: Record<string, { code: string; cls: string }> = {
  present: { code: "P",  cls: "text-slate-700" },
  absent:  { code: "A",  cls: "text-red-600 font-semibold" },
  late:    { code: "Lt", cls: "text-orange-600 font-semibold" },
  halfday: { code: "SL", cls: "text-purple-600 font-semibold" },
  leave:   { code: "L",  cls: "text-rose-500 font-semibold" },
  holiday: { code: "H",  cls: "text-blue-500" },
};

const REGISTER_LEGEND = [
  ["P", "Present"], ["A", "Absent"], ["L", "Leave"],
  ["H", "Holiday"], ["SL", "Short Leave"], ["Lt", "Late"],
];

const REGISTER_PRINT_COLORS: Record<string, string> = {
  present: "#334155",
  absent: "#dc2626",
  late: "#ea580c",
  halfday: "#9333ea",
  leave: "#f43f5e",
  holiday: "#2563eb",
};

function RegisterReport({
  staff, data, loading, month, setMonth,
}: {
  staff: Staff[];
  data: Record<string, any[]>;
  loading: boolean;
  month: string;
  setMonth: (m: string) => void;
}) {
  const { data: me } = useGetMe();
  const schoolName    = (me as any)?.activeSchoolName    ?? "School Name";
  const schoolAddress = (me as any)?.activeSchoolAddress ?? "";
  const schoolPhone   = (me as any)?.activeSchoolPhone   ?? "";
  const schoolLogo    = (me as any)?.activeSchoolLogoUrl ?? "";

  const [y, m] = month.split("-").map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const dayList = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const rows = useMemo(() => {
    return staff.map((s) => {
      const recs = data[s.id] ?? [];
      const byDay: Record<number, string> = {};
      for (const r of recs) {
        const ds = String(r.date).slice(0, 10);
        const [ry, rm, rd] = ds.split("-").map(Number);
        if (ry === y && rm === m && rd >= 1 && rd <= daysInMonth) {
          byDay[rd] = r.status;
        }
      }
      // Derive counts from the final per-day map so duplicate records
      // for the same day cannot inflate the summary totals.
      const counts = { present: 0, late: 0, halfday: 0, absent: 0, leave: 0, holiday: 0 };
      for (const status of Object.values(byDay)) {
        if (status in counts) (counts as any)[status]++;
      }
      return { id: s.id, name: fullName(s), byDay, counts };
    });
  }, [staff, data, y, m, daysInMonth]);

  const hasAny = rows.some((r) => Object.keys(r.byDay).length > 0);

  function exportCSV() {
    const header = ["#", "Staff", ...dayList.map(String), "P", "Lt", "SL", "A", "L", "H"];
    const body = rows.map((r, i) => [
      i + 1, r.name,
      ...dayList.map((d) => REGISTER_CODES[r.byDay[d]]?.code ?? ""),
      r.counts.present, r.counts.late, r.counts.halfday, r.counts.absent, r.counts.leave, r.counts.holiday,
    ]);
    downloadCSV(`attendance-register-${month}.csv`, [header, ...body]);
  }

  function printRegister() {
    const w = window.open("", "_blank", "noopener,noreferrer");
    if (!w) return;
    try { (w as any).opener = null; } catch { /* ignore */ }

    const esc = (s: string) =>
      String(s)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    const printDate = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    const logoHtml = schoolLogo
      ? `<img src="${esc(schoolLogo)}" alt="logo" style="width:60px;height:60px;object-fit:contain;border-radius:4px;margin-right:14px;flex-shrink:0" />`
      : `<div style="width:54px;height:54px;border-radius:50%;border:2px solid #555;display:flex;align-items:center;justify-content:center;margin-right:14px;background:#f5f5f5;flex-shrink:0"><svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#555" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 3 7l9 5 9-5-9-5z"/><path d="M3 17l9 5 9-5"/><path d="M3 12l9 5 9-5"/></svg></div>`;

    const dayHeads = dayList.map((d) => `<th>${d}</th>`).join("");
    const bodyRows = rows.map((r, i) => {
      const cells = dayList.map((d) => {
        const status = r.byDay[d];
        const cfg = status ? REGISTER_CODES[status] : undefined;
        const bg = status === "holiday" ? "background:#eff6ff;" : "";
        const color = REGISTER_PRINT_COLORS[status] ?? "#111";
        return `<td style="${bg}color:${color};font-weight:${cfg && status !== "present" ? 700 : 400}">${cfg?.code ?? ""}</td>`;
      }).join("");
      return `<tr><td class="num">${i + 1}</td><td class="name">${esc(r.name)}</td>${cells}<td class="sum">${r.counts.present || ""}</td><td class="sum" style="color:#ea580c">${r.counts.late || ""}</td><td class="sum" style="color:#9333ea">${r.counts.halfday || ""}</td><td class="sum" style="color:#dc2626">${r.counts.absent || ""}</td><td class="sum" style="color:#f43f5e">${r.counts.leave || ""}</td><td class="sum" style="color:#3b82f6">${r.counts.holiday || ""}</td></tr>`;
    }).join("");

    const legendHtml = REGISTER_LEGEND
      .map(([code, label]) => `<span class="leg"><b>${code}</b> — ${label}</span>`)
      .join("");

    w.document.write(`<html><head><title>Staff Attendance Register — ${esc(monthLabel(month))}</title>
    <style>
      @page{size:A4 landscape;margin:12mm}
      *{box-sizing:border-box}body{font-family:Arial,Helvetica,sans-serif;margin:0;padding:24px 28px;font-size:11px;color:#111}
      .header{display:flex;align-items:center;justify-content:space-between;border-bottom:2.5px solid #222;padding-bottom:12px;margin-bottom:6px}
      .header-left{display:flex;align-items:center}.header-right{text-align:right}
      .school-name{font-size:18px;font-weight:800;color:#111;margin:0 0 3px;line-height:1.1}
      .school-sub{font-size:9.5px;color:#555;margin:1.5px 0}
      .doc-title{font-size:14px;font-weight:900;letter-spacing:0.5px;text-transform:uppercase;margin:0 0 4px;color:#111}
      .doc-meta{font-size:9.5px;color:#555;margin:2px 0}
      .report-title{text-align:center;font-size:13px;font-weight:700;margin:10px 0 12px;color:#111}
      table.reg{width:100%;border-collapse:collapse;table-layout:fixed}
      table.reg th,table.reg td{border:1px solid #cbd5e1;padding:3px 2px;text-align:center;font-size:8.5px;overflow:hidden}
      table.reg thead th{background:#f1f5f9;font-weight:700;color:#475569}
      table.reg td.num{width:22px;color:#64748b}
      table.reg td.name,table.reg th.name{text-align:left;width:120px;font-weight:600;color:#334155;white-space:nowrap;padding-left:5px}
      table.reg td.sum,table.reg th.sum{font-weight:700;width:20px;background:#fafafa}
      .legend{margin-top:14px;font-size:9.5px;color:#555;display:flex;flex-wrap:wrap;gap:4px 16px}
      .leg b{color:#111}
      .footer{margin-top:24px;display:flex;justify-content:space-between}
      .sig{text-align:center;width:30%}.sig-line{border-top:1px solid #333;margin-bottom:4px}.sig p{font-size:9px;color:#555;margin:0}
    </style></head><body>
    <div class="header">
      <div class="header-left">${logoHtml}<div><p class="school-name">${esc(schoolName)}</p>${schoolAddress ? `<p class="school-sub">📍 ${esc(schoolAddress)}</p>` : ""}${schoolPhone ? `<p class="school-sub">📞 ${esc(schoolPhone)}</p>` : ""}</div></div>
      <div class="header-right"><p class="doc-title">Staff Attendance Register</p><p class="doc-meta">Month: <b>${esc(monthLabel(month))}</b></p><p class="doc-meta">Printed on ${printDate}</p></div>
    </div>
    <table class="reg">
      <thead><tr><th class="num">#</th><th class="name">Staff</th>${dayHeads}<th class="sum">P</th><th class="sum">Lt</th><th class="sum">SL</th><th class="sum">A</th><th class="sum">L</th><th class="sum">H</th></tr></thead>
      <tbody>${bodyRows}</tbody>
    </table>
    <div class="legend">${legendHtml}</div>
    <div class="footer"><div class="sig"><div class="sig-line"></div><p>Prepared By</p></div><div class="sig"><div class="sig-line"></div><p>Checked By</p></div><div class="sig"><div class="sig-line"></div><p>Principal</p></div></div>
    </body></html>`);
    w.document.close();
    w.focus();
    w.print();
  }

  const th = "border border-slate-300 bg-slate-100 text-[10px] font-semibold text-slate-600 px-1 py-1 text-center whitespace-nowrap";
  const td = "border border-slate-200 text-[11px] text-center px-1 py-1";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Label className="text-sm shrink-0">Month:</Label>
        <Input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className="w-44" />
        <div className="flex-1" />
        <Button variant="outline" size="sm" className="gap-1.5" onClick={exportCSV}>
          <Download size={14} /> Export CSV
        </Button>
        <Button variant="default" size="sm" className="gap-1.5" onClick={printRegister} disabled={!hasAny}>
          <Printer size={14} /> Print
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <EmptyOrTable empty={!hasAny} loading={loading}>
            <div className="overflow-x-auto">
              <div className="px-4 pt-4 pb-2 text-center">
                <h2 className="text-sm font-bold text-slate-800">Staff Attendance Register — {monthLabel(month)}</h2>
              </div>
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className={`${th} sticky left-0 z-10`}>#</th>
                    <th className={`${th} text-left min-w-[140px]`}>Staff</th>
                    {dayList.map((d) => <th key={d} className={th}>{d}</th>)}
                    <th className={`${th} text-green-700`}>P</th>
                    <th className={`${th} text-orange-700`}>Lt</th>
                    <th className={`${th} text-purple-700`}>SL</th>
                    <th className={`${th} text-red-700`}>A</th>
                    <th className={`${th} text-rose-700`}>L</th>
                    <th className={`${th} text-blue-700`}>H</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className={`${td} bg-white sticky left-0 text-slate-500`}>{i + 1}</td>
                      <td className={`${td} text-left font-medium text-slate-700 whitespace-nowrap`}>{r.name}</td>
                      {dayList.map((d) => {
                        const status = r.byDay[d];
                        const cfg = status ? REGISTER_CODES[status] : undefined;
                        return (
                          <td key={d} className={`${td} ${cfg?.cls ?? "text-slate-300"} ${status === "holiday" ? "bg-blue-50" : ""}`}>
                            {cfg?.code ?? ""}
                          </td>
                        );
                      })}
                      <td className={`${td} font-semibold`}>{r.counts.present || ""}</td>
                      <td className={`${td} text-orange-600`}>{r.counts.late || ""}</td>
                      <td className={`${td} text-purple-600`}>{r.counts.halfday || ""}</td>
                      <td className={`${td} text-red-600`}>{r.counts.absent || ""}</td>
                      <td className={`${td} text-rose-500`}>{r.counts.leave || ""}</td>
                      <td className={`${td} text-blue-500`}>{r.counts.holiday || ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex flex-wrap gap-x-5 gap-y-1 px-4 py-3 text-[11px] text-slate-500">
                {REGISTER_LEGEND.map(([code, label]) => (
                  <span key={code}><span className="font-semibold text-slate-700">{code}:</span> {label}</span>
                ))}
              </div>
            </div>
          </EmptyOrTable>
        </CardContent>
      </Card>
    </div>
  );
}

/* ─────────────────────────── 5. Leave Utilization ─────────────────────────── */

function LeaveReport({ staff, leaves, loading }: { staff: Staff[]; leaves: any[]; loading: boolean }) {
  const rows = useMemo(() => {
    const approved = leaves.filter((l) => l.status === "approved");
    const map = new Map<string, { name: string; total: number; byType: Record<string, number> }>();
    for (const s of staff) map.set(s.id, { name: fullName(s), total: 0, byType: {} });
    for (const l of approved) {
      const entry = map.get(l.staffId) ?? { name: l.staffName ?? "—", total: 0, byType: {} };
      const d = leaveDays(l.fromDate, l.toDate);
      entry.total += d;
      entry.byType[l.leaveType] = (entry.byType[l.leaveType] ?? 0) + d;
      map.set(l.staffId, entry);
    }
    return Array.from(map.values())
      .map((v) => ({ ...v, remaining: Math.max(0, ANNUAL_LEAVE_ALLOWANCE - v.total) }))
      .sort((a, b) => b.total - a.total);
  }, [staff, leaves]);

  const withLeave = rows.filter((r) => r.total > 0);
  const totalTaken = rows.reduce((s, r) => s + r.total, 0);
  const pending = leaves.filter((l) => l.status === "pending").length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Total Leave Days" value={totalTaken} accent="text-indigo-600" />
        <StatCard label="Staff On Leave" value={withLeave.length} />
        <StatCard label="Pending Requests" value={pending} accent="text-amber-600" />
        <StatCard label="Annual Allowance" value={`${ANNUAL_LEAVE_ALLOWANCE} days`} />
      </div>
      <p className="text-xs text-muted-foreground">
        "Remaining" is based on a standard annual allowance of {ANNUAL_LEAVE_ALLOWANCE} days per employee.
      </p>

      <div className="flex justify-end">
        <Button variant="outline" size="sm" className="gap-1.5" onClick={() =>
          downloadCSV("leave-utilization.csv", [
            ["Staff", "Days Taken", "Remaining", "Breakdown"],
            ...rows.map((r) => [r.name, r.total, r.remaining,
              Object.entries(r.byType).map(([t, d]) => `${LEAVE_TYPE_LABELS[t] ?? t}:${d}`).join(" ")]),
          ])
        }>
          <Download size={14} /> Export CSV
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <EmptyOrTable empty={withLeave.length === 0} loading={loading}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className={THEAD}>Staff</TableHead>
                  <TableHead className={`${THEAD} text-right`}>Taken</TableHead>
                  <TableHead className={`${THEAD} text-right`}>Remaining</TableHead>
                  <TableHead className={THEAD}>Breakdown</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {withLeave.map((r) => (
                  <TableRow key={r.name} className="hover:bg-muted/30">
                    <TableCell className="font-medium text-sm py-2">{r.name}</TableCell>
                    <TableCell className="text-right text-sm py-2 font-semibold">{r.total}</TableCell>
                    <TableCell className="text-right text-sm py-2 text-green-600">{r.remaining}</TableCell>
                    <TableCell className="py-2">
                      <div className="flex flex-wrap gap-1">
                        {Object.entries(r.byType).map(([t, d]) => (
                          <span key={t} className="inline-flex rounded px-1.5 py-0.5 text-[10px] bg-indigo-50 text-indigo-700">
                            {LEAVE_TYPE_LABELS[t] ?? t}: {d}
                          </span>
                        ))}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </EmptyOrTable>
        </CardContent>
      </Card>
    </div>
  );
}

/* ─────────────────────────── 6. Department Analytics ─────────────────────────── */

function DepartmentReport({ staff, loading }: { staff: Staff[]; loading: boolean }) {
  const rows = useMemo(() => {
    const map = new Map<string, { count: number; salarySum: number; salaryCount: number }>();
    for (const s of staff) {
      const key = s.department || "Unassigned";
      const cur = map.get(key) ?? { count: 0, salarySum: 0, salaryCount: 0 };
      cur.count++;
      const sal = num(s.salary);
      if (sal > 0) { cur.salarySum += sal; cur.salaryCount++; }
      map.set(key, cur);
    }
    return Array.from(map.entries())
      .map(([dept, v]) => ({
        dept, count: v.count,
        avgSalary: v.salaryCount > 0 ? v.salarySum / v.salaryCount : 0,
        share: staff.length > 0 ? (v.count / staff.length) * 100 : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [staff]);

  const pie = rows.map((r) => ({ name: r.dept, value: r.count }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <StatCard label="Departments" value={rows.length} />
        <StatCard label="Total Staff" value={staff.length} accent="text-indigo-600" />
        <StatCard label="Largest Dept" value={rows[0]?.dept ?? "—"} accent="text-purple-600" />
      </div>

      {pie.length > 0 && (
        <ChartCard title="Staff Distribution">
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={pie} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} label={(e: any) => e.name}>
                {pie.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
              </Pie>
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      <div className="flex justify-end">
        <Button variant="outline" size="sm" className="gap-1.5" onClick={() =>
          downloadCSV("department-analytics.csv", [
            ["Department", "Staff", "Share %", "Avg Salary"],
            ...rows.map((r) => [r.dept, r.count, r.share.toFixed(1), Math.round(r.avgSalary)]),
          ])
        }>
          <Download size={14} /> Export CSV
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <EmptyOrTable empty={rows.length === 0} loading={loading}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className={THEAD}>Department</TableHead>
                  <TableHead className={`${THEAD} text-right`}>Staff</TableHead>
                  <TableHead className={`${THEAD} text-right`}>Share</TableHead>
                  <TableHead className={`${THEAD} text-right`}>Avg Salary</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.dept} className="hover:bg-muted/30">
                    <TableCell className="font-medium text-sm py-2">{r.dept}</TableCell>
                    <TableCell className="text-right text-sm py-2">{r.count}</TableCell>
                    <TableCell className="text-right text-sm py-2">{r.share.toFixed(1)}%</TableCell>
                    <TableCell className="text-right text-sm py-2">{r.avgSalary > 0 ? fmtPKR(r.avgSalary) : "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </EmptyOrTable>
        </CardContent>
      </Card>
    </div>
  );
}

/* ─────────────────────────── 7. Joining & Exit ─────────────────────────── */

function JoiningReport({ staff, loading }: { staff: Staff[]; loading: boolean }) {
  const { hiresByMonth, exits, recentHires } = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of staff) {
      if (!s.joinedAt) continue;
      const k = monthKey(s.joinedAt);
      map.set(k, (map.get(k) ?? 0) + 1);
    }
    const sortedHires = Array.from(map.entries())
      .map(([month, count]) => ({ month, count }))
      .sort((a, b) => a.month.localeCompare(b.month));

    const exitStaff = staff
      .filter((s) => s.status !== "active")
      .map((s) => ({ id: s.id, name: fullName(s), dept: s.department || "—", joinedAt: s.joinedAt }));

    const recents = [...staff]
      .filter((s) => s.joinedAt)
      .sort((a, b) => new Date(b.joinedAt!).getTime() - new Date(a.joinedAt!).getTime())
      .slice(0, 15)
      .map((s) => ({ id: s.id, name: fullName(s), dept: s.department || "—", joinedAt: s.joinedAt!, status: s.status }));

    return { hiresByMonth: sortedHires, exits: exitStaff, recentHires: recents };
  }, [staff]);

  const chart = hiresByMonth.slice(-12).map((h) => ({ month: monthLabel(h.month).slice(0, 6), hires: h.count }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <StatCard label="Total Staff" value={staff.length} accent="text-indigo-600" />
        <StatCard label="Active" value={staff.filter((s) => s.status === "active").length} accent="text-green-600" />
        <StatCard label="Separations" value={exits.length} accent="text-red-500" />
      </div>

      {chart.length > 0 && (
        <ChartCard title="New Hires by Month">
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={chart}>
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="hires" fill="#10b981" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      <div className="flex justify-end">
        <Button variant="outline" size="sm" className="gap-1.5" onClick={() =>
          downloadCSV("joining-exit.csv", [
            ["Staff", "Department", "Joined", "Status"],
            ...recentHires.map((r) => [r.name, r.dept, new Date(r.joinedAt).toLocaleDateString(), r.status]),
          ])
        }>
          <Download size={14} /> Export CSV
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-2 pt-4 px-5"><CardTitle className="text-sm">Recent Joiners</CardTitle></CardHeader>
        <CardContent className="p-0">
          <EmptyOrTable empty={recentHires.length === 0} loading={loading}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className={THEAD}>Staff</TableHead>
                  <TableHead className={THEAD}>Department</TableHead>
                  <TableHead className={THEAD}>Joined</TableHead>
                  <TableHead className={`${THEAD} text-center`}>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentHires.map((r) => (
                  <TableRow key={r.id} className="hover:bg-muted/30">
                    <TableCell className="font-medium text-sm py-2">{r.name}</TableCell>
                    <TableCell className="text-sm py-2 text-muted-foreground">{r.dept}</TableCell>
                    <TableCell className="text-sm py-2">{new Date(r.joinedAt).toLocaleDateString()}</TableCell>
                    <TableCell className="text-center py-2">
                      <Badge variant="outline" className={r.status === "active" ? "bg-green-50 text-green-700" : "bg-slate-100 text-slate-600"}>
                        {r.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </EmptyOrTable>
        </CardContent>
      </Card>

      {exits.length > 0 && (
        <Card>
          <CardHeader className="pb-2 pt-4 px-5"><CardTitle className="text-sm">Separations</CardTitle></CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className={THEAD}>Staff</TableHead>
                  <TableHead className={THEAD}>Department</TableHead>
                  <TableHead className={THEAD}>Joined</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {exits.map((r) => (
                  <TableRow key={r.id} className="hover:bg-muted/30">
                    <TableCell className="font-medium text-sm py-2">{r.name}</TableCell>
                    <TableCell className="text-sm py-2 text-muted-foreground">{r.dept}</TableCell>
                    <TableCell className="text-sm py-2">{r.joinedAt ? new Date(r.joinedAt).toLocaleDateString() : "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

/* ─────────────────────────── 8. Top Performers ─────────────────────────── */

function TopPerformersReport({
  staff, assessments, loading,
}: { staff: Staff[]; assessments: any[]; loading: boolean }) {
  const nameById = useMemo(() => {
    const m = new Map<string, { name: string; dept: string }>();
    staff.forEach((s) => m.set(s.id, { name: fullName(s), dept: s.department || "—" }));
    return m;
  }, [staff]);

  const rows = useMemo(() => {
    // keep the best assessment per staff member
    const best = new Map<string, { percent: number; grade: string; score: any }>();
    for (const a of assessments) {
      const p = num(a.overallPercent);
      const cur = best.get(a.staffId);
      if (!cur || p > cur.percent) best.set(a.staffId, { percent: p, grade: a.overallGrade || "—", score: a.overallScore });
    }
    return Array.from(best.entries())
      .map(([staffId, v]) => ({
        staffId,
        name: nameById.get(staffId)?.name ?? "—",
        dept: nameById.get(staffId)?.dept ?? "—",
        ...v,
      }))
      .sort((a, b) => b.percent - a.percent);
  }, [assessments, nameById]);

  const chart = rows.slice(0, 8).map((r) => ({ name: r.name.split(" ")[0], percent: Math.round(r.percent) }));

  return (
    <div className="space-y-4">
      {chart.length > 0 && (
        <ChartCard title="Top Performers by Score">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chart} layout="vertical" margin={{ left: 20 }}>
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={70} />
              <Tooltip formatter={(v: number) => [`${v}%`, "Score"]} />
              <Bar dataKey="percent" fill="#f59e0b" radius={[0, 3, 3, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      <div className="flex justify-end">
        <Button variant="outline" size="sm" className="gap-1.5" onClick={() =>
          downloadCSV("top-performers.csv", [
            ["Rank", "Staff", "Department", "Score", "Grade"],
            ...rows.map((r, i) => [i + 1, r.name, r.dept, r.percent.toFixed(1), r.grade]),
          ])
        }>
          <Download size={14} /> Export CSV
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <EmptyOrTable empty={rows.length === 0} loading={loading}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className={`${THEAD} w-14 text-center`}>Rank</TableHead>
                  <TableHead className={THEAD}>Staff</TableHead>
                  <TableHead className={THEAD}>Department</TableHead>
                  <TableHead className={`${THEAD} text-right`}>Score</TableHead>
                  <TableHead className={`${THEAD} text-center`}>Grade</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r, i) => (
                  <TableRow key={r.staffId} className="hover:bg-muted/30">
                    <TableCell className="text-center py-2">
                      <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                        i === 0 ? "bg-amber-100 text-amber-700" :
                        i === 1 ? "bg-slate-200 text-slate-700" :
                        i === 2 ? "bg-orange-100 text-orange-700" : "bg-slate-50 text-slate-500"
                      }`}>{i + 1}</span>
                    </TableCell>
                    <TableCell className="font-medium text-sm py-2">{r.name}</TableCell>
                    <TableCell className="text-sm py-2 text-muted-foreground">{r.dept}</TableCell>
                    <TableCell className="text-right text-sm py-2 font-bold">{r.percent.toFixed(1)}%</TableCell>
                    <TableCell className="text-center py-2">
                      <Badge variant="outline" className="bg-indigo-50 text-indigo-700">{r.grade}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </EmptyOrTable>
        </CardContent>
      </Card>
    </div>
  );
}
