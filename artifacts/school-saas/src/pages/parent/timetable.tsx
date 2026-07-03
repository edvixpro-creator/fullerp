import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarClock, ChevronDown } from "lucide-react";
import { WeekCalendar, EmptyState, ModuleDisabledPage } from "@/components/portal";
import { useModuleVisibility } from "@/contexts/module-visibility-context";
import { useGetParentChildren, getGetParentChildrenQueryKey } from "@workspace/api-client-react";

const CHILD_GRADIENTS = [
  "linear-gradient(135deg, #6d28d9 0%, #7c3aed 100%)",
  "linear-gradient(135deg, #0e7490 0%, #0d9488 100%)",
  "linear-gradient(135deg, #b45309 0%, #d97706 100%)",
  "linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)",
  "linear-gradient(135deg, #065f46 0%, #059669 100%)",
];

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const DAY_COLORS = [
  "#7c3aed", "#0d9488", "#d97706", "#2563eb", "#059669", "#dc2626", "#6b7280",
];

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, delay, type: "spring" as const, damping: 22 },
});

export default function ParentTimetablePage() {
  const { isEnabled } = useModuleVisibility();
  const { data: children, isLoading: childrenLoading } = useGetParentChildren({
    query: { queryKey: getGetParentChildrenQueryKey() },
  });

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [entries, setEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const child = children?.[selectedIdx];
  const today = new Date().getDay();

  useEffect(() => {
    if (!child) return;
    setLoading(true);
    fetch(`/api/parent/child/${child.studentId}/timetable`)
      .then(r => r.ok ? r.json() : [])
      .then(setEntries)
      .catch(() => setEntries([]))
      .finally(() => setLoading(false));
  }, [child?.studentId]);

  if (!isEnabled("parent", "timetable")) return <ModuleDisabledPage />;

  if (childrenLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-10 w-64 rounded-xl" />
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {[1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-16 rounded-xl" />)}
        </div>
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    );
  }

  if (!children || children.length === 0) {
    return <EmptyState title="No children linked" sub="Contact school administration to link your children." icon={<CalendarClock size={40} />} />;
  }

  const todayEntries = entries.filter(e => e.dayOfWeek === today);

  return (
    <div className="space-y-5">

      {/* Header */}
      <motion.div {...fadeUp(0)}>
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-black text-slate-800">Timetable</h1>
            <p className="text-slate-400 text-sm mt-0.5">Weekly class schedule for your children</p>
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

      {/* Child info */}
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
            <div className="ml-auto">
              <span className="text-xs font-semibold bg-violet-100 text-violet-700 px-3 py-1 rounded-full">
                {entries.length} period{entries.length !== 1 ? "s" : ""} / week
              </span>
            </div>
          </div>
        </motion.div>
      )}

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
            {[1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-16 rounded-xl" />)}
          </div>
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      ) : entries.length === 0 ? (
        <EmptyState title="No timetable" sub="The class schedule has not been assigned yet." icon={<CalendarClock size={40} />} />
      ) : (
        <>
          {/* Today's classes highlight */}
          {todayEntries.length > 0 && (
            <motion.div {...fadeUp(0.08)}>
              <div className="rounded-2xl overflow-hidden"
                style={{ background: "linear-gradient(135deg, #6d28d9 0%, #7c3aed 100%)" }}>
                <div className="px-5 py-4 border-b dark:border-gray-700 border-white/10">
                  <p className="text-white font-bold text-sm">Today's Classes</p>
                  <p className="text-violet-200 text-xs mt-0.5">{DAYS[today]} · {todayEntries.length} period{todayEntries.length !== 1 ? "s" : ""}</p>
                </div>
                <div className="px-5 py-3 flex gap-2 flex-wrap">
                  {todayEntries.map((e: any, i: number) => (
                    <div key={i} className="bg-white/15 backdrop-blur border border-white/20 rounded-xl px-3 py-2">
                      <p className="text-white text-xs font-bold">{e.subjectName ?? e.subject ?? "Period"}</p>
                      <p className="text-violet-200 text-[10px] mt-0.5">
                        {e.startTime} – {e.endTime}
                        {e.teacherName ? ` · ${e.teacherName}` : ""}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* Day summary pills */}
          <motion.div {...fadeUp(0.12)}>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((day, idx) => {
                const count = entries.filter(e => e.dayOfWeek === idx).length;
                if (count === 0) return null;
                const isToday = idx === today;
                return (
                  <div key={day} className={`rounded-xl px-4 py-2 text-sm font-semibold border transition-all ${
                    isToday
                      ? "text-white border-transparent shadow-md"
                      : "bg-white dark:bg-gray-800 text-slate-700 border-slate-200 hover:border-slate-300"
                  }`}
                    style={isToday ? { background: DAY_COLORS[idx % DAY_COLORS.length] } : {}}>
                    {day.slice(0, 3)} · {count}
                    {isToday && <span className="ml-1 text-xs opacity-70">Today</span>}
                  </div>
                );
              })}
            </div>
          </motion.div>

          {/* Full week calendar */}
          <motion.div {...fadeUp(0.16)}>
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 shadow-sm p-5">
              <WeekCalendar entries={entries} showTeacher />
            </div>
          </motion.div>
        </>
      )}
    </div>
  );
}
