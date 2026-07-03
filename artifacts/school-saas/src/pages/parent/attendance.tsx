import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckSquare, AlertCircle, CalendarCheck, Clock, ChevronDown } from "lucide-react";
import { AttendanceHeatmap, EmptyState, ModuleDisabledPage } from "@/components/portal";
import { useModuleVisibility } from "@/contexts/module-visibility-context";
import { useGetParentChildren, getGetParentChildrenQueryKey } from "@workspace/api-client-react";

const CHILD_GRADIENTS = [
  "linear-gradient(135deg, #6d28d9 0%, #7c3aed 100%)",
  "linear-gradient(135deg, #0e7490 0%, #0d9488 100%)",
  "linear-gradient(135deg, #b45309 0%, #d97706 100%)",
  "linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)",
  "linear-gradient(135deg, #065f46 0%, #059669 100%)",
];

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, delay, type: "spring" as const, damping: 22 },
});

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; border: string }> = {
  present: { label: "Present", color: "#15803d", bg: "#f0fdf4", border: "#bbf7d0" },
  absent:  { label: "Absent",  color: "#dc2626", bg: "#fef2f2", border: "#fecaca" },
  late:    { label: "Late",    color: "#d97706", bg: "#fffbeb", border: "#fde68a" },
  excused: { label: "Excused", color: "#2563eb", bg: "#eff6ff", border: "#bfdbfe" },
};

export default function ParentAttendancePage() {
  const { isEnabled } = useModuleVisibility();
  const { data: children, isLoading: childrenLoading } = useGetParentChildren({
    query: { queryKey: getGetParentChildrenQueryKey() },
  });

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [records, setRecords] = useState<{ date: string; status: string }[]>([]);
  const [loading, setLoading] = useState(false);

  const child = children?.[selectedIdx];

  useEffect(() => {
    if (!child) return;
    setLoading(true);
    fetch(`/api/parent/child/${child.studentId}/attendance`)
      .then(r => r.ok ? r.json() : [])
      .then(setRecords)
      .catch(() => setRecords([]))
      .finally(() => setLoading(false));
  }, [child?.studentId]);

  if (!isEnabled("parent", "attendance_view")) return <ModuleDisabledPage />;

  const present = records.filter(r => r.status === "present" || r.status === "late").length;
  const absent  = records.filter(r => r.status === "absent").length;
  const excused = records.filter(r => r.status === "excused").length;
  const total   = records.length;
  const rate    = total > 0 ? Math.round((present / total) * 100) : 0;
  const rateColor = rate >= 90 ? "#15803d" : rate >= 75 ? "#d97706" : "#dc2626";

  if (childrenLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-10 w-64 rounded-xl" />
        <div className="grid grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-24 rounded-2xl" />)}
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  if (!children || children.length === 0) {
    return <EmptyState title="No children linked" sub="Contact school administration to link your children." icon={<CalendarCheck size={40} />} />;
  }

  return (
    <div className="space-y-5">

      {/* Header */}
      <motion.div {...fadeUp(0)}>
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-black text-slate-800">Attendance</h1>
            <p className="text-slate-400 text-sm mt-0.5">Daily attendance records for your children</p>
          </div>

          {/* Child switcher */}
          {children.length > 1 && (
            <div className="relative">
              <select
                value={selectedIdx}
                onChange={e => setSelectedIdx(Number(e.target.value))}
                className="appearance-none pl-4 pr-8 py-2.5 rounded-xl border border-slate-200 bg-white dark:bg-gray-800 text-sm font-semibold text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-violet-300 cursor-pointer"
              >
                {children.map((c, i) => (
                  <option key={c.studentId} value={i}>{c.name}</option>
                ))}
              </select>
              <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          )}
        </div>
      </motion.div>

      {/* Active child badge */}
      {child && (
        <motion.div {...fadeUp(0.04)}>
          <div className="flex items-center gap-3 px-4 py-3 rounded-2xl border border-slate-100 bg-white dark:bg-gray-800 shadow-sm">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-black text-sm"
              style={{ background: CHILD_GRADIENTS[selectedIdx % CHILD_GRADIENTS.length] }}>
              {child.name?.charAt(0)}
            </div>
            <div>
              <p className="font-bold text-slate-800">{child.name}</p>
              <p className="text-xs text-slate-400">{child.className ?? "No class assigned"}</p>
            </div>
            <div className="ml-auto text-right">
              <p className="text-2xl font-black" style={{ color: rateColor }}>{rate}%</p>
              <p className="text-[10px] text-slate-400 font-medium">attendance rate</p>
            </div>
          </div>
        </motion.div>
      )}

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[1,2,3,4].map(i => <Skeleton key={i} className="h-24 rounded-2xl" />)}
          </div>
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      ) : (
        <>
          {/* Stats row */}
          <motion.div {...fadeUp(0.08)}>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: "Attendance Rate", value: `${rate}%`, sub: rate >= 90 ? "Excellent" : rate >= 75 ? "Good" : "Needs attention", color: rateColor, icon: CalendarCheck },
                { label: "Days Present",    value: present,    sub: "Including late",       color: "#15803d", icon: CheckSquare },
                { label: "Days Absent",     value: absent,     sub: "Unexcused absences",   color: "#dc2626", icon: AlertCircle },
                { label: "Excused",         value: excused,    sub: "Approved absences",    color: "#2563eb", icon: Clock },
              ].map(s => (
                <div key={s.label} className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 shadow-sm p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{s.label}</p>
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: s.color + "18" }}>
                      <s.icon size={13} style={{ color: s.color }} />
                    </div>
                  </div>
                  <p className="text-2xl font-black text-slate-800">{s.value}</p>
                  <p className="text-[10px] text-slate-400 mt-1">{s.sub}</p>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Status legend */}
          <motion.div {...fadeUp(0.12)}>
            <div className="flex flex-wrap gap-2">
              {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                <span key={k} className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border"
                  style={{ color: v.color, background: v.bg, borderColor: v.border }}>
                  <span className="w-2 h-2 rounded-full inline-block" style={{ background: v.color }} />
                  {v.label}
                </span>
              ))}
            </div>
          </motion.div>

          {/* Attendance heatmap / calendar */}
          {records.length > 0 ? (
            <motion.div {...fadeUp(0.16)}>
              <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 shadow-sm p-6">
                <p className="font-bold text-slate-800 mb-4">Attendance Calendar</p>
                <AttendanceHeatmap records={records} />
              </div>
            </motion.div>
          ) : (
            <EmptyState title="No records yet" sub="Attendance data will appear here once the school starts recording." />
          )}

          {/* Recent records table */}
          {records.length > 0 && (
            <motion.div {...fadeUp(0.2)}>
              <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b dark:border-gray-700 border-slate-100 bg-slate-50/60">
                  <p className="font-semibold text-sm text-slate-800">Recent Records</p>
                </div>
                <div className="divide-y divide-slate-50">
                  {records.slice(-20).reverse().map((r, i) => {
                    const cfg = STATUS_CONFIG[r.status] ?? { label: r.status, color: "#6b7280", bg: "#f9fafb", border: "#e5e7eb" };
                    const d = new Date(r.date + "T12:00:00");
                    return (
                      <div key={i} className="flex items-center justify-between px-5 py-2.5 hover:bg-slate-50 transition-colors">
                        <div>
                          <p className="text-sm font-semibold text-slate-700">
                            {d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                          </p>
                          <p className="text-[10px] text-slate-400">{r.date}</p>
                        </div>
                        <span className="text-xs font-bold px-3 py-1 rounded-full border"
                          style={{ color: cfg.color, background: cfg.bg, borderColor: cfg.border }}>
                          {cfg.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </>
      )}
    </div>
  );
}
