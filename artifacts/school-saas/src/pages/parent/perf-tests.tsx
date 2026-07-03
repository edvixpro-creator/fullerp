import React, { useState } from "react";
import { useGetParentSummary, getGetParentSummaryQueryKey, useListExams, getListExamsQueryKey } from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";
import { ClipboardList, CalendarDays, BarChart3, Star, TrendingUp } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from "recharts";

const TABS = ["Test Schedule", "Test Results", "Comparative Analysis", "Teacher Feedback"] as const;
type Tab = typeof TABS[number];

const CHILD_GRADIENTS = [
  "linear-gradient(135deg,#6d28d9,#7c3aed)",
  "linear-gradient(135deg,#0e7490,#0d9488)",
  "linear-gradient(135deg,#b45309,#d97706)",
  "linear-gradient(135deg,#1e3a8a,#2563eb)",
];

function gradeLetter(p: number) { if (p>=90) return "A+"; if (p>=80) return "A"; if (p>=70) return "B"; if (p>=60) return "C"; if (p>=50) return "D"; return "F"; }
function gradeColor(p: number) { return p>=80?"#7c3aed":p>=60?"#f59e0b":"#ef4444"; }

export default function ParentPerfTestsPage() {
  const [tab, setTab] = useState<Tab>("Test Schedule");
  const [activeChild, setActiveChild] = useState(0);

  const { data: summary } = useGetParentSummary({ query: { queryKey: getGetParentSummaryQueryKey() } });
  const children: any[] = summary?.children ?? [];

  const today = new Date().toISOString().slice(0,10);
  const { data: exams = [] } = useListExams({}, { query: { queryKey: getListExamsQueryKey() } });

  const upcoming = (exams as any[]).filter((e:any) => e.date && e.date >= today && e.status !== "draft")
    .sort((a:any,b:any) => (a.date??"").localeCompare(b.date??"")).slice(0,10);
  const past = (exams as any[]).filter((e:any) => e.date && e.date < today && e.status !== "draft")
    .sort((a:any,b:any) => (b.date??"").localeCompare(a.date??"")).slice(0,10);

  const { data: widgets } = useQuery<any>({
    queryKey: ["parent-widgets"],
    queryFn: async () => { const r = await fetch("/api/parent/widgets"); if (!r.ok) throw new Error(); return r.json(); },
    retry: false,
  });
  const wChild = widgets?.childData?.[activeChild] ?? null;

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-pink-100 flex items-center justify-center">
          <ClipboardList size={20} className="text-pink-600"/>
        </div>
        <div>
          <h1 className="text-xl font-black text-slate-800">Performance Tests</h1>
          <p className="text-sm text-slate-500">Test schedules, results, and analysis</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        {[
          { label:"Upcoming Tests", value:upcoming.length, color:"text-pink-600" },
          { label:"Past Tests",     value:past.length,     color:"text-slate-600" },
          { label:"Avg Score",      value: wChild?.latestTest?`${wChild.latestTest.pct}%`:"—", color:"text-purple-600" },
        ].map(s=>(
          <div key={s.label} className="bg-white dark:bg-gray-800 rounded-xl border border-slate-100 p-4 shadow-sm text-center">
            <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
            <p className="text-[10px] font-medium text-slate-400 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {children.length > 1 && (
        <div className="flex gap-2 mb-5 overflow-x-auto pb-1">
          {children.map((c:any,i:number)=>(
            <button key={c.studentId} onClick={()=>setActiveChild(i)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap transition-all ${i===activeChild?"text-white border-transparent":"bg-white dark:bg-gray-800 text-slate-600 border-slate-200"}`}
              style={i===activeChild?{background:CHILD_GRADIENTS[i%CHILD_GRADIENTS.length]}:{}}>
              {c.name?.split(" ")[0]}
            </button>
          ))}
        </div>
      )}

      <div className="flex gap-1 mb-5 border-b dark:border-gray-700 border-slate-100 overflow-x-auto">
        {TABS.map(t=>(
          <button key={t} onClick={()=>setTab(t)}
            className={`px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors border-b-2 -mb-px ${tab===t?"border-pink-500 text-pink-700":"border-transparent text-slate-500 hover:text-slate-700"}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === "Test Schedule" && (
        <div className="space-y-3">
          {upcoming.length===0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 p-10 text-center shadow-sm">
              <CalendarDays size={40} className="mx-auto text-slate-200 mb-2"/>
              <p className="font-semibold text-slate-700">No Upcoming Tests</p>
              <p className="text-sm text-slate-400 mt-1">Scheduled tests will appear here.</p>
            </div>
          ) : (
            upcoming.map((exam:any)=>{
              const d = new Date(exam.date+"T12:00:00");
              const away = Math.ceil((d.getTime()-Date.now())/86400000);
              const urgent = away<=3;
              return (
                <div key={exam.id} className="bg-white dark:bg-gray-800 rounded-xl border border-slate-100 p-4 shadow-sm flex items-start gap-4">
                  <div className="shrink-0 w-11 h-11 rounded-xl flex flex-col items-center justify-center text-white"
                    style={{ background:urgent?"#dc2626":"linear-gradient(135deg,#7c3aed,#6d28d9)" }}>
                    <p className="text-[8px] font-bold opacity-80">{d.toLocaleString("default",{month:"short"}).toUpperCase()}</p>
                    <p className="text-base font-black leading-tight">{d.getDate()}</p>
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-slate-800">{exam.name}</p>
                    <p className="text-xs text-slate-500">{exam.maxMarks?`${exam.maxMarks} marks`:""}{exam.category?` · ${exam.category}`:""}</p>
                    <span className={`inline-block mt-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full ${away<=3?"bg-red-100 text-red-700":away<=7?"bg-amber-100 text-amber-700":"bg-emerald-100 text-emerald-700"}`}>
                      {away===0?"Today":away===1?"Tomorrow":`In ${away} days`}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === "Test Results" && (
        <div className="space-y-3">
          {wChild?.latestTest ? (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-purple-100 p-5 shadow-sm">
              <p className="text-[10px] font-bold text-purple-600 uppercase tracking-wide mb-3">Latest Test</p>
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl flex flex-col items-center justify-center" style={{ background:"linear-gradient(135deg,#7c3aed,#6d28d9)" }}>
                  <p className="text-xl font-black text-white">{wChild.latestTest.pct}%</p>
                  <p className="text-[10px] text-purple-200 font-medium">{gradeLetter(wChild.latestTest.pct)}</p>
                </div>
                <div>
                  <p className="font-bold text-slate-800">{wChild.latestTest.subjectName}</p>
                  <p className="text-sm text-slate-500">{wChild.latestTest.examName}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{wChild.latestTest.marks}/{wChild.latestTest.maxMarks} marks</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 p-10 text-center shadow-sm">
              <BarChart3 size={40} className="mx-auto text-slate-200 mb-2"/>
              <p className="font-semibold text-slate-700">No Test Results</p>
              <p className="text-sm text-slate-400 mt-1">Results will appear after exams are graded.</p>
            </div>
          )}
          {wChild?.subjectPerf?.length>0 && (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-slate-100 p-5 shadow-sm">
              <p className="font-semibold text-sm text-slate-800 mb-3">Subject-wise Performance</p>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={wChild.subjectPerf} margin={{ top:0, right:0, left:-20, bottom:0 }}>
                  <XAxis dataKey="name" tick={{ fontSize:10, fill:"#64748b" }} axisLine={false} tickLine={false}/>
                  <YAxis domain={[0,100]} tick={{ fontSize:10, fill:"#94a3b8" }} axisLine={false} tickLine={false}/>
                  <Tooltip formatter={(v:number)=>[`${v}%`,"Avg"]} contentStyle={{ borderRadius:10, border:"none", fontSize:11 }}/>
                  <Bar dataKey="avg" radius={[4,4,0,0]} maxBarSize={44}>
                    {wChild.subjectPerf.map((d:any,i:number)=>(<Cell key={i} fill={gradeColor(d.avg)}/>))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {tab === "Comparative Analysis" && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 p-10 text-center shadow-sm">
          <TrendingUp size={40} className="mx-auto text-slate-200 mb-2"/>
          <p className="font-semibold text-slate-700">Comparative Analysis</p>
          <p className="text-sm text-slate-400 mt-1">Class-wide performance comparison will appear here.</p>
        </div>
      )}

      {tab === "Teacher Feedback" && (
        <div className="space-y-3">
          {(wChild?.remarks?.length??0)===0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 p-10 text-center shadow-sm">
              <Star size={40} className="mx-auto text-slate-200 mb-2"/>
              <p className="font-semibold text-slate-700">No Feedback Yet</p>
            </div>
          ) : (
            wChild.remarks.map((r:any,i:number)=>(
              <div key={i} className="bg-white dark:bg-gray-800 rounded-xl border border-amber-100 p-4 shadow-sm">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-[10px] font-bold bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full border border-amber-200">{r.subjectName}</span>
                  <span className="text-[10px] text-slate-400">{r.examName}</span>
                </div>
                <p className="text-sm text-slate-600 italic">"{r.remark}"</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
