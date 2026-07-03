import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import { GraduationCap, TrendingUp, ChevronDown, Award, BookOpen } from "lucide-react";
import { EmptyState, ModuleDisabledPage } from "@/components/portal";
import { useModuleVisibility } from "@/contexts/module-visibility-context";
import { useGetParentChildren, getGetParentChildrenQueryKey } from "@workspace/api-client-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, ReferenceLine,
} from "recharts";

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

function gradeLetter(p: number) {
  if (p >= 90) return "A+"; if (p >= 80) return "A";
  if (p >= 70) return "B";  if (p >= 60) return "C";
  if (p >= 50) return "D";  return "F";
}
function gradeColor(p: number) {
  return p >= 80 ? "#7c3aed" : p >= 60 ? "#f59e0b" : "#ef4444";
}

export default function ParentResultsPage() {
  const { isEnabled } = useModuleVisibility();
  const { data: children, isLoading: childrenLoading } = useGetParentChildren({
    query: { queryKey: getGetParentChildrenQueryKey() },
  });

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [grades, setGrades]   = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const child = children?.[selectedIdx];

  useEffect(() => {
    if (!child) return;
    setLoading(true);
    fetch(`/api/parent/child/${child.studentId}/grades`)
      .then(r => r.ok ? r.json() : [])
      .then(setGrades)
      .catch(() => setGrades([]))
      .finally(() => setLoading(false));
  }, [child?.studentId]);

  if (!isEnabled("parent", "performance_view")) return <ModuleDisabledPage />;

  /* group by subject */
  const subjects = useMemo(() => {
    const map = new Map<string, any[]>();
    for (const g of grades) {
      const key = g.subjectName ?? "General";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(g);
    }
    return Array.from(map.entries()).map(([name, items]) => {
      const scored = items.filter(i => i.marks != null && i.maxMarks > 0);
      const avg = scored.length > 0
        ? Math.round(scored.reduce((s, i) => s + (i.marks / i.maxMarks) * 100, 0) / scored.length)
        : null;
      return { name, items, avg };
    }).sort((a, b) => (b.avg ?? -1) - (a.avg ?? -1));
  }, [grades]);

  const overallAvg = useMemo(() => {
    const scored = grades.filter(g => g.marks != null && g.maxMarks > 0);
    if (!scored.length) return null;
    return Math.round(scored.reduce((s, g) => s + (g.marks / g.maxMarks) * 100, 0) / scored.length);
  }, [grades]);

  const chartData = subjects
    .filter(s => s.avg != null)
    .map(s => ({ name: s.name, avg: s.avg }));

  if (childrenLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-10 w-64 rounded-xl" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1,2,3].map(i => <Skeleton key={i} className="h-24 rounded-2xl" />)}
        </div>
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    );
  }

  if (!children || children.length === 0) {
    return <EmptyState title="No children linked" sub="Contact school administration to link your children." icon={<GraduationCap size={40} />} />;
  }

  return (
    <div className="space-y-5">

      {/* Header */}
      <motion.div {...fadeUp(0)}>
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-black text-slate-800">Exam Results</h1>
            <p className="text-slate-400 text-sm mt-0.5">Subject-wise performance and grades</p>
          </div>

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

      {/* Child info + overall score */}
      {child && (
        <motion.div {...fadeUp(0.04)}>
          <div className="rounded-2xl overflow-hidden"
            style={{ background: CHILD_GRADIENTS[selectedIdx % CHILD_GRADIENTS.length] }}>
            <div className="px-6 py-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur border border-white/30 flex items-center justify-center text-white font-black text-lg">
                  {child.name?.charAt(0)}
                </div>
                <div>
                  <p className="text-white font-bold">{child.name}</p>
                  <p className="text-white/70 text-xs">{child.className ?? "No class"}</p>
                </div>
              </div>
              {overallAvg != null && (
                <div className="text-right">
                  <p className="text-white/70 text-xs font-medium">Overall Average</p>
                  <p className="text-white text-3xl font-black">{overallAvg}%</p>
                  <p className="text-white/60 text-xs mt-0.5">{gradeLetter(overallAvg)} grade · {grades.length} exam{grades.length !== 1 ? "s" : ""}</p>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[1,2,3].map(i => <Skeleton key={i} className="h-24 rounded-2xl" />)}
          </div>
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      ) : grades.length === 0 ? (
        <EmptyState title="No results yet" sub="Grades will appear once exams are marked by teachers." icon={<GraduationCap size={40} />} />
      ) : (
        <>
          {/* KPI row */}
          <motion.div {...fadeUp(0.08)}>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: "Overall Average", value: overallAvg != null ? `${overallAvg}%` : "—",   sub: overallAvg != null ? gradeLetter(overallAvg) + " grade" : "No data",       color: overallAvg != null ? gradeColor(overallAvg) : "#94a3b8", icon: Award },
                { label: "Total Exams",     value: grades.length,                                   sub: "recorded",                                                                color: "#2563eb", icon: BookOpen },
                { label: "Subjects",        value: subjects.length,                                 sub: "with results",                                                            color: "#0d9488", icon: GraduationCap },
                { label: "Best Subject",    value: subjects[0]?.name?.slice(0, 10) ?? "—",          sub: subjects[0]?.avg != null ? `${subjects[0].avg}%` : "",                    color: "#7c3aed", icon: TrendingUp },
              ].map(s => (
                <div key={s.label} className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 shadow-sm p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{s.label}</p>
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: s.color + "18" }}>
                      <s.icon size={13} style={{ color: s.color }} />
                    </div>
                  </div>
                  <p className="text-xl font-black text-slate-800">{s.value}</p>
                  {s.sub && <p className="text-[10px] text-slate-400 mt-0.5">{s.sub}</p>}
                </div>
              ))}
            </div>
          </motion.div>

          {/* Subject performance chart */}
          {chartData.length > 0 && (
            <motion.div {...fadeUp(0.12)}>
              <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 shadow-sm p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="font-bold text-slate-800 text-sm">Subject Performance</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Average score per subject</p>
                  </div>
                  <span className="text-[10px] font-semibold text-slate-400 bg-slate-50 border border-slate-100 px-3 py-1 rounded-full">
                    % score
                  </span>
                </div>
                <ResponsiveContainer width="100%" height={Math.max(chartData.length * 40, 180)}>
                  <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="name" width={100}
                      tick={{ fontSize: 10, fill: "#475569" }} axisLine={false} tickLine={false} />
                    <Tooltip
                      formatter={(v: number) => [`${v}% · ${gradeLetter(v)}`, "Avg"]}
                      contentStyle={{ borderRadius: 10, border: "none", boxShadow: "0 4px 20px rgba(0,0,0,0.09)", fontSize: 11 }} />
                    <ReferenceLine x={50}  stroke="#fca5a5" strokeDasharray="4 2" />
                    <ReferenceLine x={80}  stroke="#a7f3d0" strokeDasharray="4 2" />
                    <Bar dataKey="avg" radius={[0, 6, 6, 0]} maxBarSize={20}>
                      {chartData.map((d, i) => (
                        <Cell key={i} fill={gradeColor(d.avg ?? 0)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
                <div className="flex gap-4 mt-2 flex-wrap">
                  {[["#ef4444","< 60% (Fail)"], ["#f59e0b","60–79% (Pass)"], ["#7c3aed","≥ 80% (Good)"]].map(([c, l]) => (
                    <div key={l} className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded-full" style={{ background: c }} />
                      <span className="text-[10px] text-slate-400">{l}</span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* Detailed subject cards */}
          <motion.div {...fadeUp(0.18)}>
            <div className="space-y-3">
              {subjects.map((subj, si) => (
                <div key={subj.name} className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                  {/* Subject header */}
                  <div className="flex items-center justify-between px-5 py-3.5 border-b dark:border-gray-700 border-slate-100 bg-slate-50/60">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-black"
                        style={{ background: gradeColor(subj.avg ?? 0) }}>
                        {subj.name.charAt(0)}
                      </div>
                      <p className="font-semibold text-sm text-slate-800">{subj.name}</p>
                    </div>
                    {subj.avg != null && (
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black" style={{ color: gradeColor(subj.avg) }}>
                          {subj.avg}%
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                          style={{ color: gradeColor(subj.avg), background: gradeColor(subj.avg) + "18" }}>
                          {gradeLetter(subj.avg)}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Avg progress bar */}
                  {subj.avg != null && (
                    <div className="px-5 py-2 border-b dark:border-gray-700 border-slate-50">
                      <div className="w-full bg-slate-100 rounded-full h-1.5">
                        <div className="h-1.5 rounded-full transition-all"
                          style={{ width: `${subj.avg}%`, background: gradeColor(subj.avg) }} />
                      </div>
                    </div>
                  )}

                  {/* Exam rows */}
                  <div className="divide-y divide-slate-50">
                    {subj.items.map((g: any, gi: number) => {
                      const pct = g.marks != null && g.maxMarks > 0 ? Math.round((g.marks / g.maxMarks) * 100) : null;
                      return (
                        <div key={gi} className="flex items-center justify-between px-5 py-2.5 hover:bg-slate-50 transition-colors">
                          <div>
                            <p className="text-xs font-semibold text-slate-700">{g.examName}</p>
                            {g.date && <p className="text-[10px] text-slate-400">{g.date}</p>}
                          </div>
                          <div className="text-right">
                            {g.marks != null ? (
                              <>
                                <p className="text-sm font-black text-slate-700">
                                  {g.marks} <span className="text-slate-300 font-normal">/</span> {g.maxMarks}
                                </p>
                                {pct != null && (
                                  <p className="text-[10px] font-bold" style={{ color: gradeColor(pct) }}>
                                    {pct}% · {g.grade ?? gradeLetter(pct)}
                                  </p>
                                )}
                              </>
                            ) : (
                              <span className="text-[11px] text-slate-300">Not graded</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </>
      )}
    </div>
  );
}
