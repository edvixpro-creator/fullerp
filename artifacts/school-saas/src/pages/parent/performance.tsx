import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useGetParentSummary, getGetParentSummaryQueryKey } from "@workspace/api-client-react";
import { TrendingUp, BarChart3, Star, MessageCircle, Activity, Lightbulb } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, AreaChart, Area, CartesianGrid } from "recharts";

const TABS = ["Subject Performance", "Monthly Progress", "Strengths & Weaknesses", "Teacher Remarks", "Improvement Tips"] as const;
type Tab = typeof TABS[number];

const CHILD_GRADIENTS = [
  "linear-gradient(135deg,#6d28d9,#7c3aed)",
  "linear-gradient(135deg,#0e7490,#0d9488)",
  "linear-gradient(135deg,#b45309,#d97706)",
  "linear-gradient(135deg,#1e3a8a,#2563eb)",
  "linear-gradient(135deg,#065f46,#059669)",
];

function gradeLetter(p: number) {
  if (p>=90) return "A+"; if (p>=80) return "A"; if (p>=70) return "B"; if (p>=60) return "C"; if (p>=50) return "D"; return "F";
}
function gradeColor(p: number) { return p>=80?"#7c3aed":p>=60?"#f59e0b":"#ef4444"; }

export default function ParentPerformancePage() {
  const [tab, setTab] = useState<Tab>("Subject Performance");
  const [activeChild, setActiveChild] = useState(0);

  const { data: summary } = useGetParentSummary({ query: { queryKey: getGetParentSummaryQueryKey() } });
  const children: any[] = summary?.children ?? [];
  const child = children[activeChild] ?? null;

  const { data: widgets } = useQuery<any>({
    queryKey: ["parent-widgets"],
    queryFn: async () => { const r = await fetch("/api/parent/widgets"); if (!r.ok) throw new Error(); return r.json(); },
    retry: false,
  });
  const wChild = widgets?.childData?.[activeChild] ?? null;

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center">
          <TrendingUp size={20} className="text-purple-600"/>
        </div>
        <div>
          <h1 className="text-xl font-black text-slate-800">Performance Analytics</h1>
          <p className="text-sm text-slate-500">Deep dive into academic performance</p>
        </div>
      </div>

      {children.length > 1 && (
        <div className="flex gap-2 mb-5 overflow-x-auto pb-1">
          {children.map((c: any, i: number) => (
            <button key={c.studentId} onClick={() => setActiveChild(i)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap transition-all ${i===activeChild?"text-white border-transparent":"bg-white dark:bg-gray-800 text-slate-600 border-slate-200"}`}
              style={i===activeChild?{background:CHILD_GRADIENTS[i%CHILD_GRADIENTS.length]}:{}}>
              {c.name?.split(" ")[0]}
            </button>
          ))}
        </div>
      )}

      {/* Overall stats */}
      {child && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
          {[
            { label:"Avg Grade", value: child.averagePercent!=null?`${child.averagePercent}%`:"—", sub: child.averagePercent!=null?gradeLetter(child.averagePercent):"No data", color:"text-purple-600" },
            { label:"Attendance", value:`${child.attendanceRate??0}%`, sub: (child.attendanceRate??0)>=75?"On Track":"At Risk", color:(child.attendanceRate??0)>=75?"text-emerald-600":"text-red-600" },
            { label:"Subjects", value: wChild?.subjectPerf?.length??0, sub:"with data", color:"text-blue-600" },
            { label:"Remarks", value: wChild?.remarks?.length??0, sub:"from teachers", color:"text-amber-600" },
          ].map(s=>(
            <div key={s.label} className="bg-white dark:bg-gray-800 rounded-xl border border-slate-100 p-4 shadow-sm">
              <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">{s.sub}</p>
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-5 border-b dark:border-gray-700 border-slate-100 overflow-x-auto">
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors border-b-2 -mb-px ${tab===t?"border-purple-500 text-purple-700":"border-transparent text-slate-500 hover:text-slate-700"}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === "Subject Performance" && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 shadow-sm p-5">
          <p className="font-semibold text-sm text-slate-800 mb-4">Subject-wise Average %</p>
          {(wChild?.subjectPerf?.length??0)===0 ? (
            <div className="py-12 text-center"><BarChart3 size={40} className="mx-auto text-slate-200 mb-2"/><p className="text-slate-400 text-sm">No exam data available yet</p></div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={wChild.subjectPerf} margin={{ top:0, right:0, left:-20, bottom:0 }}>
                <XAxis dataKey="name" tick={{ fontSize:11, fill:"#64748b" }} axisLine={false} tickLine={false}/>
                <YAxis domain={[0,100]} tick={{ fontSize:10, fill:"#94a3b8" }} axisLine={false} tickLine={false}/>
                <Tooltip formatter={(v:number)=>[`${v}% · ${gradeLetter(v)}`,"Avg"]} contentStyle={{ borderRadius:10, border:"none", fontSize:11 }}/>
                <Bar dataKey="avg" radius={[6,6,0,0]} maxBarSize={48}>
                  {wChild.subjectPerf.map((d:any,i:number)=>(<Cell key={i} fill={gradeColor(d.avg)}/>))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      )}

      {tab === "Monthly Progress" && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 shadow-sm p-5">
          <p className="font-semibold text-sm text-slate-800 mb-4">Monthly Attendance Trend</p>
          {(wChild?.monthlyAtt?.length??0)===0 ? (
            <div className="py-12 text-center"><Activity size={40} className="mx-auto text-slate-200 mb-2"/><p className="text-slate-400 text-sm">No attendance data available</p></div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={wChild.monthlyAtt} margin={{ top:0, right:0, left:-20, bottom:0 }}>
                <defs>
                  <linearGradient id="attG" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
                <XAxis dataKey="month" tick={{ fontSize:11, fill:"#64748b" }} axisLine={false} tickLine={false}/>
                <YAxis domain={[0,100]} tick={{ fontSize:10, fill:"#94a3b8" }} axisLine={false} tickLine={false}/>
                <Tooltip formatter={(v:number)=>[`${v}%`,"Attendance"]} contentStyle={{ borderRadius:10, border:"none", fontSize:11 }}/>
                <Area type="monotone" dataKey="pct" stroke="#7c3aed" strokeWidth={2.5} fill="url(#attG)" dot={{ r:4, fill:"#7c3aed", stroke:"#fff", strokeWidth:2 }}/>
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      )}

      {tab === "Strengths & Weaknesses" && (
        <div className="space-y-4">
          {(wChild?.subjectPerf?.length??0)===0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 p-10 text-center shadow-sm">
              <Star size={40} className="mx-auto text-slate-200 mb-2"/><p className="text-slate-400 text-sm">No data yet</p>
            </div>
          ) : (
            <>
              <div className="bg-white dark:bg-gray-800 rounded-2xl border border-emerald-100 p-5 shadow-sm">
                <p className="text-sm font-bold text-emerald-700 mb-3 flex items-center gap-2"><Star size={14}/> Strengths</p>
                <div className="space-y-2">
                  {[...wChild.subjectPerf].sort((a:any,b:any)=>b.avg-a.avg).slice(0,3).map((s:any,i:number)=>(
                    <div key={i} className="flex items-center gap-3">
                      <div className="w-7 h-7 rounded-lg bg-emerald-100 flex items-center justify-center text-[11px] font-black text-emerald-700">{i+1}</div>
                      <div className="flex-1"><p className="text-sm font-semibold text-slate-800">{s.name}</p></div>
                      <span className="text-sm font-black text-emerald-600">{s.avg}%</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-2xl border border-red-100 p-5 shadow-sm">
                <p className="text-sm font-bold text-red-600 mb-3 flex items-center gap-2"><TrendingUp size={14} className="rotate-180"/> Needs Improvement</p>
                <div className="space-y-2">
                  {[...wChild.subjectPerf].sort((a:any,b:any)=>a.avg-b.avg).slice(0,3).map((s:any,i:number)=>(
                    <div key={i} className="flex items-center gap-3">
                      <div className="w-7 h-7 rounded-lg bg-red-100 flex items-center justify-center text-[11px] font-black text-red-600">{i+1}</div>
                      <div className="flex-1"><p className="text-sm font-semibold text-slate-800">{s.name}</p></div>
                      <span className="text-sm font-black text-red-600">{s.avg}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {tab === "Teacher Remarks" && (
        <div className="space-y-3">
          {(wChild?.remarks?.length??0)===0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 p-10 text-center shadow-sm">
              <MessageCircle size={40} className="mx-auto text-slate-200 mb-2"/><p className="text-slate-400 text-sm">No teacher remarks recorded yet</p>
            </div>
          ) : (
            wChild.remarks.map((r:any,i:number)=>(
              <div key={i} className="bg-white dark:bg-gray-800 rounded-xl border border-amber-100 p-4 shadow-sm">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-[10px] font-bold bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full border border-amber-200">{r.subjectName}</span>
                  <span className="text-[10px] text-slate-400">{r.examName}</span>
                </div>
                <p className="text-sm text-slate-600 italic leading-relaxed">"{r.remark}"</p>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "Improvement Tips" && (
        <div className="space-y-3">
          {[
            { tip:"Focus on weak subjects by dedicating 30 extra minutes daily.", color:"bg-blue-50 border-blue-100 text-blue-700" },
            { tip:"Ensure your child completes all homework before sleeping.", color:"bg-amber-50 border-amber-100 text-amber-700" },
            { tip:"Review previous exam mistakes together to avoid repetition.", color:"bg-emerald-50 border-emerald-100 text-emerald-700" },
            { tip:"Maintain consistent attendance — missing class affects learning continuity.", color:"bg-purple-50 border-purple-100 text-purple-700" },
            { tip:"Attend PTM meetings to stay aligned with teacher expectations.", color:"bg-rose-50 border-rose-100 text-rose-700" },
          ].map((item,i)=>(
            <div key={i} className={`rounded-xl border p-4 flex items-start gap-3 ${item.color}`}>
              <Lightbulb size={16} className="shrink-0 mt-0.5"/>
              <p className="text-sm font-medium">{item.tip}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
