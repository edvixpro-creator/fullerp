import React, { useState } from "react";
import {
  useGetParentSummary,
  getGetParentSummaryQueryKey,
  useListFeeInvoices,
  getListFeeInvoicesQueryKey,
  useListExams,
  getListExamsQueryKey,
} from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import {
  Users, AlertCircle, CheckCircle, ArrowRight,
  CalendarDays, GraduationCap, ChevronRight,
  MessageSquare, Clock, TrendingUp, CreditCard,
  Megaphone, ShieldCheck, BookOpen, Bell, Star,
  Activity, Download, CalendarCheck, Zap,
  MessageCircle, FileText, UserCheck, TreePine,
  Target, BarChart3, ChevronDown, ChevronUp,
} from "lucide-react";
import { useModuleVisibility } from "@/contexts/module-visibility-context";
import { motion } from "framer-motion";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, Cell,
  LineChart, Line, CartesianGrid, Area, AreaChart,
} from "recharts";

/* ─── helpers ────────────────────────────────────────────────────────────── */
function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}
function gradeLetter(p: number) {
  if (p >= 90) return "A+"; if (p >= 80) return "A";
  if (p >= 70) return "B";  if (p >= 60) return "C";
  if (p >= 50) return "D";  return "F";
}
function attColor(r: number) { return r >= 90 ? "#10b981" : r >= 75 ? "#f59e0b" : "#ef4444"; }
function gradeColor(p: number) { return p >= 80 ? "#7c3aed" : p >= 60 ? "#f59e0b" : "#ef4444"; }
function todayLabel() {
  return new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}
function fmtPKR(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return String(n);
}
function daysAway(dateStr: string) {
  const d = new Date(dateStr + "T12:00:00");
  return Math.ceil((d.getTime() - Date.now()) / 86400000);
}

const CHILD_GRADIENTS = [
  "linear-gradient(135deg,#6d28d9,#7c3aed)",
  "linear-gradient(135deg,#0e7490,#0d9488)",
  "linear-gradient(135deg,#b45309,#d97706)",
  "linear-gradient(135deg,#1e3a8a,#2563eb)",
  "linear-gradient(135deg,#065f46,#059669)",
];
const CHILD_ACCENT = ["#7c3aed","#0d9488","#d97706","#2563eb","#059669"];

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, delay, type: "spring" as const, damping: 22 },
});

/* ─── Ring SVG ───────────────────────────────────────────────────────────── */
function Ring({ value, color, size = 52 }: { value: number; color: string; size?: number }) {
  const r = (size - 8) / 2;
  const circ = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} className="rotate-[-90deg]">
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#f1f5f9" strokeWidth={6}/>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={6}
        strokeDasharray={circ} strokeDashoffset={circ * (1 - Math.min(value,100)/100)}
        strokeLinecap="round" style={{ transition:"stroke-dashoffset 0.8s ease" }}/>
    </svg>
  );
}

/* ─── Section header ─────────────────────────────────────────────────────── */
function SectionHeader({ icon: Icon, title, sub, color = "bg-violet-100 text-violet-600" }: any) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <div className={`p-1.5 rounded-lg ${color}`}><Icon size={14}/></div>
      <div>
        <p className="font-semibold text-sm text-slate-800">{title}</p>
        {sub && <p className="text-[11px] text-slate-400">{sub}</p>}
      </div>
    </div>
  );
}

/* ─── KPI card ───────────────────────────────────────────────────────────── */
function KpiCard({ icon: Icon, label, value, sub, color, bg }: any) {
  return (
    <div className={`rounded-2xl border p-4 flex flex-col gap-2 ${bg}`}>
      <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${color}`}>
        <Icon size={15}/>
      </div>
      <div>
        <p className="text-lg font-black text-slate-800 leading-tight">{value}</p>
        {sub && <p className="text-[10px] text-slate-500 mt-0.5">{sub}</p>}
      </div>
      <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mt-auto">{label}</p>
    </div>
  );
}

/* ─── Main ───────────────────────────────────────────────────────────────── */
export default function ParentDashboard() {
  const { isEnabled } = useModuleVisibility();
  const [activeChild, setActiveChild] = useState<number>(0);
  const [remarksOpen, setRemarksOpen] = useState(false);

  const { data: summary, isLoading } = useGetParentSummary({
    query: { queryKey: getGetParentSummaryQueryKey() },
  });
  const { data: invoices } = useListFeeInvoices(
    {}, { query: { queryKey: getListFeeInvoicesQueryKey() } },
  );
  const { data: exams } = useListExams(
    {}, { query: { queryKey: getListExamsQueryKey() } },
  );
  const { data: widgets } = useQuery<{
    childData: {
      studentId: string;
      latestTest: { subjectName: string; marks: number; maxMarks: number; pct: number; examName: string; date: string | null } | null;
      monthlyAtt: { month: string; pct: number; present: number; total: number }[];
      remarks: { remark: string; subjectName: string; examName: string }[];
      subjectPerf: { name: string; avg: number }[];
      nextDueDate: string | null;
      nextDueAmount: number;
      lastPaymentDate: string | null;
      lastPaymentAmount: number;
    }[];
    events: { id: string; title: string; startDate: string; endDate: string; category: string; location: string | null; allDay: boolean; startTime: string | null }[];
    holidays: { id: string; title: string; startDate: string; endDate: string }[];
    circulars: { id: string; title: string; createdAt: string; audience: string; category: string }[];
    ptmSessions: { id: string; title: string; date: string; venue: string | null; ptmType: string; status: string }[];
  }>({
    queryKey: ["parent-widgets"],
    queryFn: async () => { const r = await fetch("/api/parent/widgets"); if (!r.ok) throw new Error("failed"); return r.json(); },
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-44 rounded-2xl"/>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">{[1,2,3,4,5].map(i=><Skeleton key={i} className="h-28 rounded-2xl"/>)}</div>
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          <div className="lg:col-span-3 space-y-5">
            {[1,2,3].map(i=><Skeleton key={i} className="h-52 rounded-2xl"/>)}
          </div>
          <div className="lg:col-span-2 space-y-4">
            {[1,2,3,4].map(i=><Skeleton key={i} className="h-40 rounded-2xl"/>)}
          </div>
        </div>
      </div>
    );
  }

  const s = summary ?? { parentName: "Parent", children: [] as any[] };
  const children: any[] = s.children ?? [];
  const child = children[activeChild] ?? null;
  const childAccent = CHILD_ACCENT[activeChild % CHILD_ACCENT.length];
  const childGrad  = CHILD_GRADIENTS[activeChild % CHILD_GRADIENTS.length];

  const wChild = widgets?.childData?.[activeChild] ?? null;

  const totalDue  = children.reduce((a: number, c: any) => a + (c.feesDue ?? 0), 0);
  const totalPaid = invoices?.reduce((a, i) => a + i.amountPaid, 0) ?? 0;
  const unpaid    = invoices?.filter(i => i.status !== "paid") ?? [];

  const today = new Date().toISOString().slice(0, 10);
  const upcomingExams = exams
    ?.filter(e => e.date && e.date >= today && e.status !== "draft")
    .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""))
    .slice(0, 5) ?? [];

  const firstName = (s.parentName ?? "").split(" ")[0] || "Parent";

  /* ── attendance stat for active child */
  const att   = child?.attendanceRate ?? 0;
  const grade = child?.averagePercent ?? null;
  const hasDue = (child?.feesDue ?? 0) > 0;

  return (
    <div className="space-y-5">

      {/* ── HERO ─────────────────────────────────────────────────────────── */}
      <motion.div {...fadeUp(0)}>
        <div className="rounded-2xl overflow-hidden relative"
          style={{ background:"linear-gradient(135deg,#065f46 0%,#0f766e 50%,#0d9488 100%)" }}>
          <div className="absolute inset-0 pointer-events-none"
            style={{ backgroundImage:"radial-gradient(circle,rgba(255,255,255,0.12) 1.5px,transparent 1.5px)", backgroundSize:"22px 22px" }}/>

          <div className="relative px-6 py-5 flex flex-wrap items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <p className="text-emerald-200 text-sm font-medium">{getGreeting()} 👋</p>
              <h1 className="text-white text-2xl font-black mt-0.5">{firstName}</h1>
              <p className="text-emerald-300/80 text-xs mt-1">{todayLabel()}</p>
              <p className="text-emerald-100/70 text-xs mt-2">
                {children.length
                  ? `Monitoring ${children.length} child${children.length!==1?"ren":""} · ${upcomingExams.length} upcoming exam${upcomingExams.length!==1?"s":""}`
                  : "No children linked — contact school admin"}
              </p>
            </div>
            <div className="flex gap-2.5 shrink-0 flex-wrap">
              {[
                { val: children.length, lbl: "Children",    color: "" },
                { val: upcomingExams.length, lbl: "Exams Soon", color: "" },
                { val: widgets?.ptmSessions?.length ?? 0, lbl: "PTM Soon", color: "" },
              ].map(p => (
                <div key={p.lbl} className="bg-white/15 backdrop-blur rounded-2xl px-4 py-3 text-center border border-white/20 min-w-[68px]">
                  <p className="text-2xl font-black text-white">{p.val}</p>
                  <p className="text-[10px] text-emerald-200 mt-0.5 font-medium">{p.lbl}</p>
                </div>
              ))}
              {totalDue > 0 ? (
                <div className="bg-red-500/20 backdrop-blur rounded-2xl px-4 py-3 text-center border border-red-300/30 min-w-[80px]">
                  <AlertCircle size={11} className="text-red-300 mx-auto mb-0.5"/>
                  <p className="text-sm font-black text-white">{fmtPKR(totalDue)}</p>
                  <p className="text-[10px] text-red-300 mt-0.5 font-medium">PKR Due</p>
                </div>
              ) : (
                <div className="bg-emerald-400/20 backdrop-blur rounded-2xl px-4 py-3 text-center border border-emerald-300/30 min-w-[68px]">
                  <CheckCircle size={11} className="text-emerald-300 mx-auto mb-0.5"/>
                  <p className="text-sm font-black text-white">Fees</p>
                  <p className="text-[10px] text-emerald-200 mt-0.5 font-medium">All Clear</p>
                </div>
              )}
            </div>
          </div>

          {/* Fee alert strip */}
          {totalDue > 0 && isEnabled("parent","fee_payments") && (
            <div className="relative mx-4 mb-4 flex items-center gap-3 px-4 py-2.5 rounded-xl bg-red-500/20 border border-red-300/30 backdrop-blur">
              <AlertCircle size={13} className="text-red-200 shrink-0"/>
              <p className="text-xs text-red-100 flex-1">
                PKR {totalDue.toLocaleString()} outstanding · {unpaid.length} unpaid invoice{unpaid.length!==1?"s":""}
              </p>
              <Link href="/fee-payments">
                <button className="shrink-0 text-[11px] font-bold text-white bg-red-500 hover:bg-red-600 px-3 py-1 rounded-lg transition-colors">
                  Pay Now
                </button>
              </Link>
            </div>
          )}
        </div>
      </motion.div>

      {/* ── CHILD SWITCHER TABS ───────────────────────────────────────────── */}
      {children.length > 1 && (
        <motion.div {...fadeUp(0.04)}>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {children.map((c: any, i: number) => (
              <button key={c.studentId}
                onClick={() => setActiveChild(i)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap border transition-all shrink-0 ${
                  i===activeChild
                    ? "text-white border-transparent shadow-sm"
                    : "bg-white dark:bg-gray-800 text-slate-600 border-slate-200 hover:border-slate-300"
                }`}
                style={i===activeChild ? { background:childGrad } : {}}>
                <div className="w-5 h-5 rounded-lg flex items-center justify-center text-[9px] font-black text-white"
                  style={{ background: CHILD_GRADIENTS[i%CHILD_GRADIENTS.length] }}>
                  {c.name?.charAt(0)}
                </div>
                {c.name?.split(" ")[0]}
                {(c.feesDue??0)>0 && <span className={`w-1.5 h-1.5 rounded-full bg-red-400 ${i===activeChild?"":"bg-red-400"}`}/>}
              </button>
            ))}
          </div>
        </motion.div>
      )}

      {/* ── ACADEMIC KPI STRIP (5 cards) ─────────────────────────────────── */}
      {child && isEnabled("parent","children") && (
        <motion.div {...fadeUp(0.07)}>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Academic Overview · {child.name?.split(" ")[0]}</p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <KpiCard
              icon={GraduationCap}
              label="Current Class"
              value={child.className ?? "—"}
              sub={`Grade ${child.className?.match(/\d+/)?.[0] ?? "—"}`}
              color="bg-violet-100 text-violet-600"
              bg="bg-white dark:bg-gray-800 border-slate-100"
            />
            <KpiCard
              icon={CalendarCheck}
              label="Attendance"
              value={`${att}%`}
              sub={att>=90?"Excellent":att>=75?"On Track":"At Risk"}
              color={att>=90?"bg-emerald-100 text-emerald-600":att>=75?"bg-amber-100 text-amber-600":"bg-red-100 text-red-600"}
              bg="bg-white dark:bg-gray-800 border-slate-100"
            />
            <KpiCard
              icon={Target}
              label="Performance"
              value={grade!=null?`${grade}%`:"—"}
              sub={grade!=null?`Grade ${gradeLetter(grade)}`:"No data yet"}
              color="bg-blue-100 text-blue-600"
              bg="bg-white dark:bg-gray-800 border-slate-100"
            />
            <KpiCard
              icon={Zap}
              label="Latest Test"
              value={wChild?.latestTest ? `${wChild.latestTest.pct}%` : "—"}
              sub={wChild?.latestTest ? wChild.latestTest.subjectName : "No tests yet"}
              color="bg-amber-100 text-amber-600"
              bg="bg-white dark:bg-gray-800 border-slate-100"
            />
            <KpiCard
              icon={CalendarDays}
              label="Upcoming Exams"
              value={upcomingExams.length}
              sub={upcomingExams.length>0?`Next: ${upcomingExams[0].name?.slice(0,14)}`:"No exams soon"}
              color="bg-pink-100 text-pink-600"
              bg="bg-white dark:bg-gray-800 border-slate-100"
            />
          </div>
        </motion.div>
      )}

      {/* ── TWO-COLUMN MAIN ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

        {/* ── LEFT (3/5) ── Student Insights ─────────────────────────────── */}
        <div className="lg:col-span-3 space-y-5">

          {/* Subject Performance Chart */}
          {isEnabled("parent","performance_view") && (wChild?.subjectPerf?.length ?? 0) > 0 && (
            <motion.div {...fadeUp(0.1)}>
              <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 shadow-sm p-5">
                <SectionHeader icon={BarChart3} title="Subject Performance" sub="Average % across all exams" color="bg-purple-100 text-purple-600"/>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={wChild!.subjectPerf} margin={{ top:0, right:0, left:-20, bottom:0 }}>
                    <XAxis dataKey="name" tick={{ fontSize:10, fill:"#64748b" }} axisLine={false} tickLine={false}/>
                    <YAxis domain={[0,100]} tick={{ fontSize:10, fill:"#94a3b8" }} axisLine={false} tickLine={false}/>
                    <Tooltip formatter={(v:number)=>[`${v}% · ${gradeLetter(v)}`,"Avg"]} contentStyle={{ borderRadius:10,border:"none",boxShadow:"0 4px 20px rgba(0,0,0,0.09)",fontSize:11 }}/>
                    <Bar dataKey="avg" radius={[6,6,0,0]} maxBarSize={44}>
                      {wChild!.subjectPerf.map((d,i)=>(
                        <Cell key={i} fill={gradeColor(d.avg)}/>
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
                <div className="flex gap-3 mt-1 flex-wrap">
                  {[["#7c3aed","≥80% A"],["#f59e0b","60–79%"],["#ef4444","<60% Fail"]].map(([c,l])=>(
                    <div key={l} className="flex items-center gap-1">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ background:c }}/>
                      <span className="text-[10px] text-slate-400">{l}</span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* Monthly Attendance Graph */}
          {isEnabled("parent","attendance_view") && (wChild?.monthlyAtt?.length ?? 0) > 0 && (
            <motion.div {...fadeUp(0.14)}>
              <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 shadow-sm p-5">
                <SectionHeader icon={Activity} title="Monthly Attendance Graph" sub="Last 6 months" color="bg-emerald-100 text-emerald-600"/>
                <ResponsiveContainer width="100%" height={160}>
                  <AreaChart data={wChild!.monthlyAtt} margin={{ top:0, right:0, left:-20, bottom:0 }}>
                    <defs>
                      <linearGradient id="attGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
                    <XAxis dataKey="month" tick={{ fontSize:10, fill:"#64748b" }} axisLine={false} tickLine={false}/>
                    <YAxis domain={[0,100]} tick={{ fontSize:10, fill:"#94a3b8" }} axisLine={false} tickLine={false}/>
                    <Tooltip formatter={(v:number)=>[`${v}%`,"Attendance"]} contentStyle={{ borderRadius:10,border:"none",boxShadow:"0 4px 20px rgba(0,0,0,0.09)",fontSize:11 }}/>
                    <Area type="monotone" dataKey="pct" stroke="#10b981" strokeWidth={2.5} fill="url(#attGrad)" dot={{ r:4, fill:"#10b981", strokeWidth:2, stroke:"#fff" }}/>
                  </AreaChart>
                </ResponsiveContainer>
                {/* 75% threshold note */}
                <p className="text-[10px] text-slate-400 mt-2">Minimum required attendance: 75%</p>
              </div>
            </motion.div>
          )}

          {/* Progress Trend (grade bar per child comparison) */}
          {isEnabled("parent","performance_view") && children.length > 0 && (
            <motion.div {...fadeUp(0.17)}>
              <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 shadow-sm p-5">
                <SectionHeader icon={TrendingUp} title="Progress Trend" sub="All-children grade comparison" color="bg-blue-100 text-blue-600"/>
                <div className="space-y-3 mt-1">
                  {children.map((c:any,i:number)=>{
                    const g = c.averagePercent ?? 0;
                    const color = gradeColor(g);
                    const a = c.attendanceRate ?? 0;
                    return (
                      <div key={i} className={`rounded-xl p-3 border transition-all ${i===activeChild?"border-slate-200 bg-slate-50":"border-transparent bg-transparent"}`}>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-white text-xs font-black"
                            style={{ background:CHILD_GRADIENTS[i%CHILD_GRADIENTS.length] }}>
                            {c.name?.charAt(0)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <p className="text-sm font-semibold text-slate-700 truncate">{c.name}</p>
                              <div className="flex gap-2 shrink-0 ml-2">
                                <span className="text-[10px] font-bold" style={{ color }}>{g??0}%</span>
                                <span className="text-[10px]" style={{ color:attColor(a) }}>{a}% att</span>
                              </div>
                            </div>
                            <div className="w-full bg-slate-100 rounded-full h-1.5">
                              <div className="h-1.5 rounded-full transition-all" style={{ width:`${Math.min(g??0,100)}%`, background:color }}/>
                            </div>
                          </div>
                          <div className="shrink-0 text-[11px] font-black" style={{ color }}>{gradeLetter(g??0)}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {/* Teacher Remarks Card */}
          {isEnabled("parent","performance_view") && (wChild?.remarks?.length ?? 0) > 0 && (
            <motion.div {...fadeUp(0.2)}>
              <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <button className="w-full flex items-center justify-between px-5 py-4 border-b dark:border-gray-700 border-slate-100 bg-slate-50/60 hover:bg-slate-100/60 transition-colors"
                  onClick={()=>setRemarksOpen(o=>!o)}>
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-amber-100 text-amber-600"><MessageCircle size={14}/></div>
                    <div className="text-left">
                      <p className="font-semibold text-sm text-slate-800">Teacher Remarks</p>
                      <p className="text-[11px] text-slate-400">{wChild!.remarks.length} remark{wChild!.remarks.length!==1?"s":""} from teachers</p>
                    </div>
                  </div>
                  {remarksOpen ? <ChevronUp size={14} className="text-slate-400"/> : <ChevronDown size={14} className="text-slate-400"/>}
                </button>
                {remarksOpen && (
                  <div className="divide-y divide-slate-50">
                    {wChild!.remarks.map((r,i)=>(
                      <div key={i} className="px-5 py-3.5">
                        <div className="flex items-center gap-2 mb-1.5">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">{r.subjectName}</span>
                          <span className="text-[10px] text-slate-400">{r.examName}</span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed italic">"{r.remark}"</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* Activity — Upcoming Events & Holiday Alerts */}
          {isEnabled("parent","announcements") && (
            <motion.div {...fadeUp(0.23)}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                {/* Upcoming Events */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                  <div className="px-4 py-3.5 border-b dark:border-gray-700 border-slate-100 bg-slate-50/60 flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-teal-100 text-teal-600"><CalendarDays size={13}/></div>
                    <p className="font-semibold text-sm text-slate-800">Upcoming Events</p>
                    {(widgets?.events?.length??0)>0&&(
                      <span className="text-[10px] font-bold bg-teal-100 text-teal-700 px-1.5 py-0.5 rounded-full ml-auto">
                        {widgets!.events.length}
                      </span>
                    )}
                  </div>
                  {(widgets?.events?.length ?? 0) === 0 ? (
                    <div className="p-5 text-center">
                      <CalendarDays size={22} className="mx-auto text-slate-200 mb-1.5"/>
                      <p className="text-xs text-slate-400">No upcoming events</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-50">
                      {widgets!.events.slice(0,4).map(ev=>{
                        const d = new Date(ev.startDate+"T12:00:00");
                        const away = Math.ceil((d.getTime()-Date.now())/86400000);
                        return (
                          <div key={ev.id} className="flex items-center gap-3 px-4 py-2.5">
                            <div className="shrink-0 w-9 h-9 rounded-lg flex flex-col items-center justify-center bg-teal-50 text-teal-700 border border-teal-100">
                              <p className="text-[8px] font-bold leading-none">{d.toLocaleString("default",{month:"short"}).toUpperCase()}</p>
                              <p className="text-sm font-black leading-tight">{d.getDate()}</p>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-slate-800 truncate">{ev.title}</p>
                              {ev.location&&<p className="text-[10px] text-slate-400 truncate">{ev.location}</p>}
                            </div>
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ${away<=1?"bg-red-100 text-red-700":away<=7?"bg-amber-100 text-amber-700":"bg-slate-100 text-slate-500"}`}>
                              {away===0?"Today":away===1?"Tomorrow":`${away}d`}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Holiday Alerts */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                  <div className="px-4 py-3.5 border-b dark:border-gray-700 border-slate-100 bg-slate-50/60 flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-green-100 text-green-600"><TreePine size={13}/></div>
                    <p className="font-semibold text-sm text-slate-800">Holiday Alerts</p>
                  </div>
                  {(widgets?.holidays?.length ?? 0) === 0 ? (
                    <div className="p-5 text-center">
                      <TreePine size={22} className="mx-auto text-slate-200 mb-1.5"/>
                      <p className="text-xs text-slate-400">No holidays in next 30 days</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-50">
                      {widgets!.holidays.slice(0,4).map(h=>{
                        const d = new Date(h.startDate+"T12:00:00");
                        return (
                          <div key={h.id} className="flex items-center gap-3 px-4 py-2.5">
                            <div className="shrink-0 w-9 h-9 rounded-lg flex flex-col items-center justify-center bg-green-50 text-green-700 border border-green-100">
                              <p className="text-[8px] font-bold leading-none">{d.toLocaleString("default",{month:"short"}).toUpperCase()}</p>
                              <p className="text-sm font-black leading-tight">{d.getDate()}</p>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-slate-800 truncate">{h.title}</p>
                              <p className="text-[10px] text-slate-400">{h.startDate===h.endDate?"1 day":h.startDate+" – "+h.endDate}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </div>

        {/* ── RIGHT (2/5) ─────────────────────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-4">

          {/* Fee Widgets */}
          {isEnabled("parent","fee_payments") && (
            <motion.div {...fadeUp(0.09)}>
              <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b dark:border-gray-700 border-slate-100 bg-slate-50/60 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-emerald-100 text-emerald-600"><CreditCard size={13}/></div>
                    <p className="font-semibold text-sm text-slate-800">Fee Widgets</p>
                  </div>
                  <Link href="/fee-payments">
                    <span className="text-xs text-emerald-600 hover:underline cursor-pointer font-medium flex items-center gap-0.5">
                      Pay <ChevronRight size={11}/>
                    </span>
                  </Link>
                </div>
                <div className="p-4 space-y-3">
                  {/* Outstanding + Paid */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl p-3 text-center border border-red-100 bg-gradient-to-br from-red-50 to-rose-50">
                      <p className="text-[9px] text-red-500 font-bold uppercase tracking-wide">Outstanding</p>
                      <p className="text-lg font-black text-red-700 mt-1">{fmtPKR(totalDue)}</p>
                      <p className="text-[9px] text-red-400 mt-0.5">{unpaid.length} pending</p>
                    </div>
                    <div className="rounded-xl p-3 text-center border border-emerald-100 bg-gradient-to-br from-emerald-50 to-green-50">
                      <p className="text-[9px] text-emerald-600 font-bold uppercase tracking-wide">Paid</p>
                      <p className="text-lg font-black text-emerald-700 mt-1">{fmtPKR(totalPaid)}</p>
                      <p className="text-[9px] text-emerald-400 mt-0.5">{invoices?.filter(i=>i.status==="paid").length??0} invoices</p>
                    </div>
                  </div>

                  {/* Next Due Date */}
                  {wChild?.nextDueDate && (
                    <div className="rounded-xl border border-amber-100 bg-amber-50/60 px-3 py-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Clock size={13} className="text-amber-600 shrink-0"/>
                        <div>
                          <p className="text-[10px] font-bold text-amber-700">Next Due Date</p>
                          <p className="text-xs text-amber-600">{new Date(wChild.nextDueDate+"T12:00:00").toLocaleDateString()}</p>
                        </div>
                      </div>
                      <span className="text-xs font-black text-amber-700">PKR {fmtPKR(wChild.nextDueAmount)}</span>
                    </div>
                  )}

                  {/* Last Payment */}
                  {wChild?.lastPaymentDate && (
                    <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CheckCircle size={13} className="text-emerald-500 shrink-0"/>
                        <div>
                          <p className="text-[10px] font-bold text-slate-600">Last Payment</p>
                          <p className="text-xs text-slate-500">{new Date(wChild.lastPaymentDate+"T12:00:00").toLocaleDateString()}</p>
                        </div>
                      </div>
                      <span className="text-xs font-black text-emerald-600">PKR {fmtPKR(wChild.lastPaymentAmount)}</span>
                    </div>
                  )}

                  {/* Progress bar */}
                  {(totalDue+totalPaid)>0 && (
                    <div>
                      <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                        <span>Payment progress</span>
                        <span className="font-bold text-emerald-600">{Math.round((totalPaid/(totalDue+totalPaid))*100)}% paid</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2">
                        <div className="h-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all"
                          style={{ width:`${Math.min((totalPaid/(totalDue+totalPaid))*100,100)}%` }}/>
                      </div>
                    </div>
                  )}

                  {/* Download Challan Button */}
                  <Link href="/fee-payments">
                    <button className="w-full flex items-center justify-center gap-2 text-xs font-bold py-2.5 rounded-xl text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-colors">
                      <Download size={13}/>
                      Download Fee Challan
                    </button>
                  </Link>
                </div>
              </div>
            </motion.div>
          )}

          {/* Communication Widgets */}
          <motion.div {...fadeUp(0.13)}>
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b dark:border-gray-700 border-slate-100 bg-slate-50/60">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-blue-100 text-blue-600"><MessageSquare size={13}/></div>
                  <p className="font-semibold text-sm text-slate-800">Communication</p>
                </div>
              </div>
              <div className="divide-y divide-slate-50">

                {/* Messages */}
                {isEnabled("parent","messages") && (
                  <Link href="/messages">
                    <div className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition-colors cursor-pointer group">
                      <div className="w-9 h-9 rounded-xl bg-blue-100 flex items-center justify-center shrink-0">
                        <MessageSquare size={15} className="text-blue-600"/>
                      </div>
                      <div className="flex-1">
                        <p className="text-xs font-semibold text-slate-700">Messages</p>
                        <p className="text-[10px] text-slate-400">View inbox</p>
                      </div>
                      <ChevronRight size={13} className="text-slate-300 group-hover:text-slate-500 transition-colors"/>
                    </div>
                  </Link>
                )}

                {/* Unread Circulars */}
                {isEnabled("parent","announcements") && (
                  <Link href="/announcements">
                    <div className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition-colors cursor-pointer group">
                      <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
                        <FileText size={15} className="text-amber-600"/>
                      </div>
                      <div className="flex-1">
                        <p className="text-xs font-semibold text-slate-700">Circulars</p>
                        <p className="text-[10px] text-slate-400">
                          {(widgets?.circulars?.length??0)>0?`${widgets!.circulars.length} recent notices`:"No new circulars"}
                        </p>
                      </div>
                      {(widgets?.circulars?.length??0)>0 && (
                        <span className="text-[10px] font-bold bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full shrink-0">
                          {widgets!.circulars.length}
                        </span>
                      )}
                    </div>
                  </Link>
                )}

                {/* School Announcements */}
                {isEnabled("parent","announcements") && (
                  <Link href="/announcements">
                    <div className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition-colors cursor-pointer group">
                      <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center shrink-0">
                        <Megaphone size={15} className="text-emerald-600"/>
                      </div>
                      <div className="flex-1">
                        <p className="text-xs font-semibold text-slate-700">School Announcements</p>
                        <p className="text-[10px] text-slate-400">Stay updated</p>
                      </div>
                      <ChevronRight size={13} className="text-slate-300 group-hover:text-slate-500 transition-colors"/>
                    </div>
                  </Link>
                )}

                {/* PTM Invitations */}
                {isEnabled("parent","ptm") && (
                  <Link href="/ptm">
                    <div className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition-colors cursor-pointer group">
                      <div className="w-9 h-9 rounded-xl bg-violet-100 flex items-center justify-center shrink-0">
                        <UserCheck size={15} className="text-violet-600"/>
                      </div>
                      <div className="flex-1">
                        <p className="text-xs font-semibold text-slate-700">PTM Invitations</p>
                        <p className="text-[10px] text-slate-400">
                          {(widgets?.ptmSessions?.length??0)>0
                            ? `${widgets!.ptmSessions.length} session${widgets!.ptmSessions.length!==1?"s":""} coming up`
                            : "No upcoming PTMs"}
                        </p>
                      </div>
                      {(widgets?.ptmSessions?.length??0)>0 && (
                        <span className="text-[10px] font-bold bg-violet-100 text-violet-700 px-1.5 py-0.5 rounded-full shrink-0">
                          {widgets!.ptmSessions.length}
                        </span>
                      )}
                    </div>
                  </Link>
                )}
              </div>

              {/* Recent circulars preview */}
              {(widgets?.circulars?.length??0)>0 && (
                <div className="px-4 pb-3 pt-1 space-y-1.5">
                  {widgets!.circulars.slice(0,3).map(c=>(
                    <div key={c.id} className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 border border-slate-100">
                      <Bell size={11} className="text-amber-500 shrink-0"/>
                      <p className="text-[11px] text-slate-600 truncate flex-1">{c.title}</p>
                      <p className="text-[10px] text-slate-400 shrink-0">{new Date(c.createdAt).toLocaleDateString("en-US",{month:"short",day:"numeric"})}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>

          {/* PTM Sessions Widget */}
          {isEnabled("parent","ptm") && (widgets?.ptmSessions?.length??0)>0 && (
            <motion.div {...fadeUp(0.17)}>
              <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="px-5 py-3.5 border-b dark:border-gray-700 border-slate-100 bg-gradient-to-r from-violet-50 to-purple-50 flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-violet-100 text-violet-600"><Users size={13}/></div>
                  <p className="font-semibold text-sm text-slate-800">Upcoming PTMs</p>
                </div>
                <div className="divide-y divide-slate-50">
                  {widgets!.ptmSessions.map(p=>{
                    const d=new Date(p.date+"T12:00:00");
                    const away=Math.ceil((d.getTime()-Date.now())/86400000);
                    return (
                      <div key={p.id} className="flex items-center gap-3 px-4 py-3">
                        <div className="shrink-0 w-10 h-10 rounded-xl flex flex-col items-center justify-center bg-violet-50 text-violet-700 border border-violet-100">
                          <p className="text-[8px] font-bold leading-none">{d.toLocaleString("default",{month:"short"}).toUpperCase()}</p>
                          <p className="text-sm font-black leading-tight">{d.getDate()}</p>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-slate-800 truncate">{p.title}</p>
                          {p.venue&&<p className="text-[10px] text-slate-400 truncate">{p.venue}</p>}
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${away<=3?"bg-red-100 text-red-700":away<=7?"bg-amber-100 text-amber-700":"bg-violet-100 text-violet-700"}`}>
                          {away===0?"Today":away===1?"Tomorrow":`${away}d`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {/* Upcoming Exams widget */}
          {(isEnabled("parent","date_sheet")||isEnabled("parent","children")) && (
            <motion.div {...fadeUp(0.2)}>
              <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="px-5 py-3.5 border-b dark:border-gray-700 border-slate-100 bg-slate-50/60 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-pink-100 text-pink-600"><CalendarDays size={13}/></div>
                    <p className="font-semibold text-sm text-slate-800">Upcoming Exams</p>
                  </div>
                  {upcomingExams.length>0&&(
                    <span className="text-[10px] font-bold bg-pink-100 text-pink-700 px-1.5 py-0.5 rounded-full">{upcomingExams.length}</span>
                  )}
                </div>
                {upcomingExams.length===0 ? (
                  <div className="p-5 text-center">
                    <CalendarDays size={22} className="mx-auto text-slate-200 mb-1.5"/>
                    <p className="text-xs text-slate-400">No upcoming exams</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-50">
                    {upcomingExams.map((exam:any)=>{
                      const d=exam.date?new Date(exam.date+"T12:00:00"):null;
                      const away=d?Math.ceil((d.getTime()-Date.now())/86400000):null;
                      const urgent=away!=null&&away<=3;
                      return (
                        <div key={exam.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50/80 transition-colors">
                          <div className="shrink-0 w-9 h-9 rounded-xl flex flex-col items-center justify-center text-white"
                            style={{ background:urgent?"#dc2626":"linear-gradient(135deg,#7c3aed,#6d28d9)" }}>
                            {d?<><p className="text-[7px] font-bold leading-none opacity-80">{d.toLocaleString("default",{month:"short"}).toUpperCase()}</p><p className="text-sm font-black leading-tight">{d.getDate()}</p></>:<CalendarDays size={11}/>}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-slate-800 truncate">{exam.name}</p>
                            <p className="text-[10px] text-slate-400">{exam.maxMarks?`${exam.maxMarks} marks`:""}{exam.category?` · ${exam.category}`:""}</p>
                          </div>
                          {away!=null&&(
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ${away<=3?"bg-red-100 text-red-700":away<=7?"bg-amber-100 text-amber-700":"bg-emerald-100 text-emerald-700"}`}>
                              {away===0?"Today":away===1?"Tomorrow":`${away}d`}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* Quick Nav */}
          <motion.div {...fadeUp(0.24)}>
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 shadow-sm p-4">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">Quick Links</p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label:"Attendance",  href:"/parent-attendance", icon:CalendarCheck, color:"bg-emerald-100 text-emerald-600", key:"attendance_view" },
                  { label:"Timetable",   href:"/parent-timetable",  icon:Clock,         color:"bg-teal-100 text-teal-600",       key:"timetable" },
                  { label:"Results",     href:"/parent-results",    icon:Star,          color:"bg-purple-100 text-purple-600",   key:"performance_view" },
                  { label:"Messages",    href:"/messages",          icon:MessageSquare, color:"bg-blue-100 text-blue-600",       key:"messages" },
                  { label:"Notices",     href:"/announcements",     icon:Megaphone,     color:"bg-amber-100 text-amber-600",     key:"announcements" },
                  { label:"Children",    href:"/children",          icon:BookOpen,      color:"bg-rose-100 text-rose-600",       key:"children" },
                ].filter(a=>isEnabled("parent",a.key)).slice(0,6).map(a=>(
                  <Link key={a.label} href={a.href}>
                    <div className="flex flex-col items-center gap-1.5 p-2 rounded-xl bg-slate-50 border border-slate-100 hover:bg-violet-50 hover:border-violet-200 cursor-pointer transition-all text-center">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${a.color}`}>
                        <a.icon size={13}/>
                      </div>
                      <p className="text-[9px] font-semibold text-slate-500 leading-tight">{a.label}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
