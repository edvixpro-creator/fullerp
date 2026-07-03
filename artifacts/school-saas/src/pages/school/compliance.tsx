import { useState, useEffect, Fragment, useMemo } from "react";
import {
  LayoutDashboard, AlertTriangle, UserCheck, ChevronRight, ChevronDown,
  FileText, TrendingUp, CheckCircle, Settings, ShieldAlert,
  School, RefreshCw, AlertCircle, CheckCircle2, Info,
  Activity, ShieldCheck, Zap, Building2, Search, X,
} from "lucide-react";
import { useGetMe } from "@workspace/api-client-react";
import ComplianceDashboard from "./compliance/dashboard";
import ActiveIssues from "./compliance/active-issues";
import AssignedIssues from "./compliance/assigned-issues";
import Escalations from "./compliance/escalations";
import ComplianceReports from "./compliance/reports";
import HealthScores from "./compliance/health-scores";
import ResolutionHistory from "./compliance/history";
import ComplianceSettings from "./compliance/settings";

type Section =
  | "dashboard" | "active" | "assigned" | "escalations"
  | "reports" | "health" | "history" | "settings";

const NAV: { key: Section; label: string; icon: React.ElementType }[] = [
  { key: "dashboard",   label: "Dashboard",          icon: LayoutDashboard },
  { key: "active",      label: "Active Issues",       icon: AlertTriangle },
  { key: "assigned",    label: "Assigned Issues",     icon: UserCheck },
  { key: "escalations", label: "Escalations",         icon: ShieldAlert },
  { key: "reports",     label: "Compliance Reports",  icon: FileText },
  { key: "health",      label: "Health Scores",       icon: TrendingUp },
  { key: "history",     label: "Resolution History",  icon: CheckCircle },
  { key: "settings",    label: "Settings",            icon: Settings },
];

function renderContent(section: Section, navigate: (s: Section) => void) {
  switch (section) {
    case "dashboard":   return <ComplianceDashboard onNavigate={navigate} />;
    case "active":      return <ActiveIssues />;
    case "assigned":    return <AssignedIssues />;
    case "escalations": return <Escalations />;
    case "reports":     return <ComplianceReports />;
    case "health":      return <HealthScores />;
    case "history":     return <ResolutionHistory />;
    case "settings":    return <ComplianceSettings />;
    default:            return <ComplianceDashboard onNavigate={navigate} />;
  }
}

/* ─── Platform-Owner cross-school view ───────────────────────────────── */

type BreakdownItem = { score: number; weight: number };
type HealthBreakdown = {
  students: BreakdownItem;
  staff: BreakdownItem;
  attendance: BreakdownItem;
  academic: BreakdownItem;
  fee: BreakdownItem;
};

type SchoolHealth = {
  id: string;
  name: string;
  critical: number;
  warning: number;
  healthStatus: "healthy" | "attention" | "warning" | "critical";
  healthScore: number | null;
  breakdown: HealthBreakdown | null;
};

function scoreColor(score: number) {
  if (score >= 90) return "text-emerald-600";
  if (score >= 75) return "text-amber-600";
  if (score >= 60) return "text-orange-600";
  return "text-red-600";
}

function scoreBarColor(score: number) {
  if (score >= 90) return "bg-emerald-500";
  if (score >= 75) return "bg-amber-400";
  if (score >= 60) return "bg-orange-500";
  return "bg-red-500";
}

const BREAKDOWN_ROWS: { key: keyof HealthBreakdown; label: string }[] = [
  { key: "students", label: "Students" },
  { key: "staff", label: "Staff" },
  { key: "attendance", label: "Attendance" },
  { key: "academic", label: "Academic" },
  { key: "fee", label: "Fee" },
];

function ScoreBreakdown({ breakdown }: { breakdown: HealthBreakdown }) {
  return (
    <div className="mx-4 my-3 rounded-2xl border border-indigo-100 dark:border-indigo-900/40 bg-gradient-to-br from-slate-50 to-indigo-50/30 dark:from-gray-800/80 dark:to-indigo-950/20 p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-5">
        <div className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center">
          <Activity className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
        </div>
        <span className="font-semibold text-gray-800 dark:text-gray-100 text-sm">Score Breakdown</span>
        <span className="ml-auto text-[11px] text-gray-400 dark:text-gray-500 bg-white dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 px-2 py-0.5 rounded-full">Component weights</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {BREAKDOWN_ROWS.map(({ key, label }) => {
          const item = breakdown[key];
          return (
            <div key={key} className="bg-white dark:bg-gray-700/50 rounded-xl p-3 border border-gray-100 dark:border-gray-600/50 text-center shadow-sm">
              <p className="text-[11px] font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">{label}</p>
              <p className={`text-xl font-bold mb-2 ${scoreColor(item.score)}`}>{item.score}%</p>
              <div className="h-1.5 rounded-full bg-gray-100 dark:bg-gray-600 overflow-hidden mb-2">
                <div className={`h-full rounded-full transition-all ${scoreBarColor(item.score)}`} style={{ width: `${item.score}%` }} />
              </div>
              <p className="text-[10px] text-gray-400 dark:text-gray-500">{item.weight}% weight</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const HEALTH_CONFIG: Record<SchoolHealth["healthStatus"], {
  label: string; bg: string; text: string; border: string;
  icon: React.ElementType; dot: string;
}> = {
  critical:  { label: "Critical",  bg: "bg-red-100 dark:bg-red-900/40",    text: "text-red-700 dark:text-red-300",    border: "border-red-300 dark:border-red-700",    icon: AlertCircle,   dot: "bg-red-500" },
  warning:   { label: "Warning",   bg: "bg-amber-100 dark:bg-amber-900/40", text: "text-amber-700 dark:text-amber-300", border: "border-amber-300 dark:border-amber-700", icon: AlertTriangle, dot: "bg-amber-500" },
  attention: { label: "Attention", bg: "bg-yellow-50 dark:bg-yellow-900/30",text: "text-yellow-700 dark:text-yellow-300",border: "border-yellow-300 dark:border-yellow-700",icon: Info,         dot: "bg-yellow-400" },
  healthy:   { label: "Healthy",   bg: "bg-green-50 dark:bg-green-900/30",  text: "text-green-700 dark:text-green-300",  border: "border-green-200 dark:border-green-700",  icon: CheckCircle2,  dot: "bg-green-500" },
};

function SchoolAvatar({ name }: { name: string }) {
  const initials = name.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const colors = ["from-violet-500 to-indigo-600", "from-blue-500 to-cyan-600", "from-emerald-500 to-teal-600", "from-orange-500 to-rose-600", "from-pink-500 to-purple-600"];
  const color = colors[name.charCodeAt(0) % colors.length];
  return (
    <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center text-white text-xs font-bold shadow-sm shrink-0`}>
      {initials || <School className="w-4 h-4" />}
    </div>
  );
}

function PlatformOwnerCompliance() {
  const BASE = (import.meta.env.BASE_URL ?? "").replace(/\/$/, "");
  const [schools, setSchools] = useState<SchoolHealth[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  async function load() {
    setLoading(true);
    try {
      const r = await fetch(`/api/compliance/schools`, { credentials: "include" });
      if (r.ok) setSchools(await r.json());
    } finally {
      setLoading(false);
      setLastRefresh(new Date());
    }
  }

  useEffect(() => { load(); }, []);

  async function scanSchool(schoolId: string) {
    setScanning(schoolId);
    try {
      await fetch(`/api/compliance/scan`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", "x-school-id": schoolId },
      });
      await load();
    } finally {
      setScanning(null);
    }
  }

  const totals = schools.reduce(
    (acc, s) => ({ critical: acc.critical + s.critical, warning: acc.warning + s.warning }),
    { critical: 0, warning: 0 },
  );
  const healthyCount = schools.filter((s) => s.healthStatus === "healthy").length;
  const avgScore = schools.length > 0
    ? Math.round(schools.filter((s) => s.healthScore != null).reduce((a, s) => a + (s.healthScore ?? 0), 0) / schools.filter((s) => s.healthScore != null).length)
    : null;

  const HEALTH_ORDER: Record<SchoolHealth["healthStatus"], number> = { critical: 0, warning: 1, attention: 2, healthy: 3 };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...schools]
      .filter((s) => !q || s.name.toLowerCase().includes(q))
      .sort((a, b) => HEALTH_ORDER[a.healthStatus] - HEALTH_ORDER[b.healthStatus]);
  }, [schools, search]);

  const statCards = [
    {
      label: "Total Schools",
      value: schools.length,
      icon: Building2,
      iconBg: "bg-indigo-100 dark:bg-indigo-900/40",
      iconColor: "text-indigo-600 dark:text-indigo-400",
      accent: "border-t-indigo-500",
      valueColor: "text-gray-900 dark:text-white",
    },
    {
      label: "Critical Issues",
      value: totals.critical,
      icon: AlertCircle,
      iconBg: "bg-red-100 dark:bg-red-900/40",
      iconColor: "text-red-600 dark:text-red-400",
      accent: "border-t-red-500",
      valueColor: totals.critical > 0 ? "text-red-600" : "text-gray-900 dark:text-white",
    },
    {
      label: "Warnings",
      value: totals.warning,
      icon: AlertTriangle,
      iconBg: "bg-amber-100 dark:bg-amber-900/40",
      iconColor: "text-amber-600 dark:text-amber-400",
      accent: "border-t-amber-500",
      valueColor: totals.warning > 0 ? "text-amber-600" : "text-gray-900 dark:text-white",
    },
    {
      label: "Healthy Schools",
      value: healthyCount,
      icon: ShieldCheck,
      iconBg: "bg-emerald-100 dark:bg-emerald-900/40",
      iconColor: "text-emerald-600 dark:text-emerald-400",
      accent: "border-t-emerald-500",
      valueColor: "text-emerald-600",
    },
  ];

  return (
    <div className="flex h-full gap-0 -m-6 min-h-screen">
      {/* Sidebar */}
      <aside className="w-60 shrink-0 bg-gradient-to-b from-[#1a2b4a] to-[#0f1e35] text-white flex flex-col">
        <div className="px-5 py-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-red-500 to-rose-700 flex items-center justify-center shadow-lg shadow-red-900/40">
              <ShieldAlert className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-bold text-sm leading-tight">Compliance</p>
              <p className="text-[11px] text-white/50 mt-0.5">Platform Monitor</p>
            </div>
          </div>
        </div>

        {avgScore != null && (
          <div className="mx-4 mt-4 rounded-xl bg-white/5 border border-white/10 p-3.5">
            <p className="text-[11px] text-white/50 uppercase tracking-wide mb-1">Avg Health Score</p>
            <p className={`text-2xl font-bold ${scoreColor(avgScore)}`}>{avgScore}%</p>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden mt-2">
              <div className={`h-full rounded-full ${scoreBarColor(avgScore)}`} style={{ width: `${avgScore}%` }} />
            </div>
          </div>
        )}

        <div className="px-4 py-4 space-y-1 flex-1">
          <p className="text-[11px] text-white/40 uppercase tracking-wider font-medium px-1 mb-2">Health Legend</p>
          {(["critical", "warning", "attention", "healthy"] as const).map((status) => {
            const count = status === "healthy" ? healthyCount : schools.filter((s) => s.healthStatus === status).length;
            return (
              <div key={status} className="flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-white/5 transition-colors">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${HEALTH_CONFIG[status].dot}`} />
                  <span className="text-xs text-white/70">{HEALTH_CONFIG[status].label}</span>
                </div>
                <span className="text-xs font-semibold text-white/50 bg-white/10 rounded-full px-2 py-0.5">{count}</span>
              </div>
            );
          })}
        </div>

        <div className="px-5 py-4 border-t border-white/10 flex items-center gap-2">
          <Zap className="w-3.5 h-3.5 text-white/30" />
          <span className="text-[11px] text-white/30">Compliance Monitor v1.0</span>
        </div>
      </aside>

      {/* Content */}
      <main className="flex-1 overflow-auto bg-[#F0F2F8] dark:bg-gray-950">
        {/* Top bar */}
        <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-7 py-4 flex items-center justify-between sticky top-0 z-10 shadow-sm">
          <div>
            <h1 className="text-lg font-bold text-gray-900 dark:text-white tracking-tight">All Schools — Compliance Health</h1>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
              {lastRefresh ? `Last refreshed: ${lastRefresh.toLocaleTimeString()}` : "Loading…"}
            </p>
          </div>
          <button
            onClick={load}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1a2b4a] hover:bg-[#243b5e] text-white text-sm font-medium shadow-sm disabled:opacity-50 transition-all"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh All
          </button>
        </div>

        <div className="p-7 space-y-6">
          {/* Stat cards */}
          <div className="grid grid-cols-4 gap-4">
            {statCards.map(({ label, value, icon: Icon, iconBg, iconColor, accent, valueColor }) => (
              <div key={label} className={`bg-white dark:bg-gray-800 rounded-2xl border-t-4 ${accent} shadow-sm hover:shadow-md transition-shadow p-5`}>
                <div className="flex items-start justify-between mb-3">
                  <div className={`w-10 h-10 rounded-xl ${iconBg} flex items-center justify-center`}>
                    <Icon className={`w-5 h-5 ${iconColor}`} />
                  </div>
                </div>
                <p className={`text-3xl font-extrabold ${valueColor} mb-1`}>{loading ? "…" : value}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">{label}</p>
              </div>
            ))}
          </div>

          {/* Schools table */}
          {loading ? (
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-16 text-center">
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-900/40 flex items-center justify-center mx-auto mb-4">
                <RefreshCw className="w-6 h-6 animate-spin text-indigo-500" />
              </div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Loading school compliance data…</p>
            </div>
          ) : schools.length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-16 text-center">
              <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center mx-auto mb-4">
                <School className="w-6 h-6 text-gray-400 dark:text-gray-500" />
              </div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">No schools found.</p>
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center gap-4">
                <div className="flex items-center gap-2 shrink-0">
                  <Activity className="w-4 h-4 text-indigo-500" />
                  <span className="font-semibold text-gray-800 dark:text-gray-100 text-sm">School Directory</span>
                  <span className="bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 text-xs px-2 py-0.5 rounded-full">
                    {search ? `${filtered.length} / ${schools.length}` : schools.length}
                  </span>
                </div>
                <div className="flex-1 relative max-w-xs">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search schools…"
                    className="w-full pl-8 pr-8 py-1.5 text-sm bg-gray-50 dark:bg-gray-700/60 border border-gray-200 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:border-indigo-400 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-500 transition"
                  />
                  {search && (
                    <button onClick={() => setSearch("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <p className="text-xs text-gray-400 dark:text-gray-500 shrink-0 ml-auto">Click a row for score breakdown</p>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-750/50 border-b border-gray-100 dark:border-gray-700">
                    <th className="text-left px-6 py-3 text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">School</th>
                    <th className="text-center px-4 py-3 text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Health Score</th>
                    <th className="text-center px-4 py-3 text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="text-center px-4 py-3 text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Critical</th>
                    <th className="text-center px-4 py-3 text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Warnings</th>
                    <th className="text-right px-6 py-3 text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-gray-700/60">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center">
                        <Search className="w-6 h-6 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                        <p className="text-sm text-gray-400 dark:text-gray-500">No schools match "<span className="font-medium text-gray-600 dark:text-gray-300">{search}</span>"</p>
                        <button onClick={() => setSearch("")} className="mt-2 text-xs text-indigo-500 hover:text-indigo-600 font-medium">Clear search</button>
                      </td>
                    </tr>
                  ) : filtered.map((school) => {
                      const cfg = HEALTH_CONFIG[school.healthStatus];
                      const Icon = cfg.icon;
                      const isOpen = expanded === school.id;
                      return (
                        <Fragment key={school.id}>
                          <tr
                            onClick={() => school.breakdown && setExpanded(isOpen ? null : school.id)}
                            className={`group transition-colors ${school.breakdown ? "cursor-pointer" : ""} ${isOpen ? "bg-indigo-50/60 dark:bg-indigo-950/20" : "hover:bg-gray-50/80 dark:hover:bg-gray-700/30"}`}
                          >
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <SchoolAvatar name={school.name} />
                                <div>
                                  <p className="font-semibold text-gray-800 dark:text-gray-100 text-sm">{school.name}</p>
                                  <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5 font-mono">{school.id.slice(0, 8)}…</p>
                                </div>
                                {school.breakdown && (
                                  <ChevronDown className={`ml-1 w-4 h-4 text-gray-300 dark:text-gray-600 group-hover:text-gray-400 transition-all ${isOpen ? "rotate-180 text-indigo-400" : ""}`} />
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-4 text-center">
                              {school.healthScore != null ? (
                                <div className="inline-flex flex-col items-center gap-1">
                                  <span className={`text-xl font-extrabold ${scoreColor(school.healthScore)}`}>{school.healthScore}%</span>
                                  <div className="w-16 h-1.5 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
                                    <div className={`h-full rounded-full ${scoreBarColor(school.healthScore)}`} style={{ width: `${school.healthScore}%` }} />
                                  </div>
                                </div>
                              ) : (
                                <span className="text-gray-300 dark:text-gray-600 text-lg">—</span>
                              )}
                            </td>
                            <td className="px-4 py-4 text-center">
                              <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
                                <Icon className="w-3.5 h-3.5" />
                                {cfg.label}
                              </span>
                            </td>
                            <td className="px-4 py-4 text-center">
                              {school.critical > 0 ? (
                                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400 text-xs font-bold">
                                  {school.critical}
                                </span>
                              ) : (
                                <span className="text-gray-300 dark:text-gray-600">—</span>
                              )}
                            </td>
                            <td className="px-4 py-4 text-center">
                              {school.warning > 0 ? (
                                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 text-xs font-bold">
                                  {school.warning}
                                </span>
                              ) : (
                                <span className="text-gray-300 dark:text-gray-600">—</span>
                              )}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <button
                                onClick={(e) => { e.stopPropagation(); scanSchool(school.id); }}
                                disabled={scanning !== null}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1a2b4a] hover:bg-[#243b5e] text-white text-xs font-medium shadow-sm disabled:opacity-50 transition-all"
                              >
                                <RefreshCw className={`w-3 h-3 ${scanning === school.id ? "animate-spin" : ""}`} />
                                {scanning === school.id ? "Scanning…" : "Run Scan"}
                              </button>
                            </td>
                          </tr>
                          {isOpen && school.breakdown && (
                            <tr>
                              <td colSpan={6} className="p-0 bg-indigo-50/40 dark:bg-indigo-950/10">
                                <ScoreBreakdown breakdown={school.breakdown} />
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

/* ─── Main export ─────────────────────────────────────────────────────── */

export default function CompliancePage() {
  const { data: me } = useGetMe();
  const [section, setSection] = useState<Section>("dashboard");

  if (me?.isPlatformOwner && !me?.activeSchoolId) {
    return <PlatformOwnerCompliance />;
  }

  return (
    <div className="flex h-full gap-0 -m-6 min-h-screen">
      {/* Sidebar — always dark themed */}
      <aside className="w-56 shrink-0 bg-[#1a2b4a] text-white flex flex-col">
        <div className="px-4 py-5 border-b dark:border-gray-700 border-white/10">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-red-400" />
            <span className="font-bold text-sm leading-tight">Critical Notifications<br />&amp; Compliance</span>
          </div>
        </div>
        <nav className="flex-1 py-3 space-y-0.5 px-2">
          {NAV.map(({ key, label, icon: Icon }) => {
            const active = section === key;
            return (
              <button
                key={key}
                onClick={() => setSection(key)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                  active
                    ? "bg-white/20 text-white font-semibold"
                    : "text-white/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Icon className="w-4 h-4 shrink-0" />
                  {label}
                </span>
                {active && <ChevronRight className="w-3 h-3" />}
              </button>
            );
          })}
        </nav>
        <div className="px-4 py-3 border-t border-white/10 text-xs text-white/40">
          Compliance Monitor v1.0
        </div>
      </aside>

      {/* Content */}
      <main className="flex-1 overflow-auto p-6 bg-[#F5F6FA] dark:bg-gray-950">
        {renderContent(section, setSection)}
      </main>
    </div>
  );
}
