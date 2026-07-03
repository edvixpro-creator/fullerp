import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useGetParentSummary, getGetParentSummaryQueryKey } from "@workspace/api-client-react";
import { BookOpen, CheckSquare, ChevronRight, Clock } from "lucide-react";

const TABS = ["Subject Syllabus", "Completion Status", "Learning Outcomes", "Upcoming Topics"] as const;
type Tab = typeof TABS[number];

const CHILD_GRADIENTS = [
  "linear-gradient(135deg,#6d28d9,#7c3aed)",
  "linear-gradient(135deg,#0e7490,#0d9488)",
  "linear-gradient(135deg,#b45309,#d97706)",
  "linear-gradient(135deg,#1e3a8a,#2563eb)",
  "linear-gradient(135deg,#065f46,#059669)",
];

export default function ParentCurriculumPage() {
  const [tab, setTab] = useState<Tab>("Subject Syllabus");
  const [activeChild, setActiveChild] = useState(0);
  const [expandedSubject, setExpandedSubject] = useState<string|null>(null);

  const { data: summary } = useGetParentSummary({ query: { queryKey: getGetParentSummaryQueryKey() } });
  const children: any[] = summary?.children ?? [];
  const child = children[activeChild] ?? null;

  const { data: curriculum = [] } = useQuery<any[]>({
    queryKey: ["parent-curriculum", child?.studentId],
    queryFn: async () => {
      if (!child?.studentId) return [];
      const r = await fetch(`/api/curriculum/topics?classId=${child.classId ?? ""}`);
      if (!r.ok) return [];
      return r.json();
    },
    enabled: !!child,
    retry: false,
  });

  // Group by subject
  const bySubject: Record<string, any[]> = {};
  for (const t of curriculum) {
    const s = t.subjectName ?? t.subject ?? "General";
    if (!bySubject[s]) bySubject[s] = [];
    bySubject[s].push(t);
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
          <BookOpen size={20} className="text-blue-600"/>
        </div>
        <div>
          <h1 className="text-xl font-black text-slate-800">Curriculum & Syllabus</h1>
          <p className="text-sm text-slate-500">Track subject syllabus and completion</p>
        </div>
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
            className={`px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors border-b-2 -mb-px ${tab===t?"border-blue-500 text-blue-700":"border-transparent text-slate-500 hover:text-slate-700"}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === "Subject Syllabus" && (
        <div className="space-y-3">
          {Object.entries(bySubject).length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 p-10 text-center shadow-sm">
              <BookOpen size={40} className="mx-auto text-slate-200 mb-2"/>
              <p className="font-semibold text-slate-700">No Curriculum Data</p>
              <p className="text-sm text-slate-400 mt-1">Syllabus will appear here once teachers upload curriculum.</p>
            </div>
          ) : (
            Object.entries(bySubject).map(([subject, topics])=>(
              <div key={subject} className="bg-white dark:bg-gray-800 rounded-xl border border-slate-100 shadow-sm overflow-hidden">
                <button className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-slate-50 transition-colors"
                  onClick={()=>setExpandedSubject(expandedSubject===subject?null:subject)}>
                  <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-xs font-black text-blue-700 shrink-0">
                    {subject.charAt(0)}
                  </div>
                  <div className="flex-1 text-left">
                    <p className="font-semibold text-slate-800 text-sm">{subject}</p>
                    <p className="text-[10px] text-slate-400">{topics.length} topic{topics.length!==1?"s":""}</p>
                  </div>
                  <ChevronRight size={14} className={`text-slate-400 transition-transform ${expandedSubject===subject?"rotate-90":""}`}/>
                </button>
                {expandedSubject===subject && (
                  <div className="border-t border-slate-50 divide-y divide-slate-50">
                    {topics.map((t:any,i:number)=>(
                      <div key={i} className="flex items-center gap-3 px-4 py-2.5 pl-14">
                        <div className={`w-2 h-2 rounded-full shrink-0 ${t.status==="completed"?"bg-emerald-500":"bg-slate-200"}`}/>
                        <div className="flex-1">
                          <p className="text-xs font-medium text-slate-700">{t.title ?? t.name ?? `Topic ${i+1}`}</p>
                          {t.completedDate && <p className="text-[10px] text-slate-400">Completed: {t.completedDate}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === "Completion Status" && (
        <div className="space-y-4">
          {Object.entries(bySubject).length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 p-10 text-center shadow-sm">
              <CheckSquare size={40} className="mx-auto text-slate-200 mb-2"/>
              <p className="font-semibold text-slate-700">No Data Available</p>
            </div>
          ) : (
            Object.entries(bySubject).map(([subject, topics])=>{
              const completed = topics.filter((t:any)=>t.status==="completed").length;
              const pct = topics.length>0?Math.round((completed/topics.length)*100):0;
              return (
                <div key={subject} className="bg-white dark:bg-gray-800 rounded-xl border border-slate-100 p-4 shadow-sm">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-semibold text-slate-800 text-sm">{subject}</p>
                    <span className={`text-xs font-black ${pct>=80?"text-emerald-600":pct>=50?"text-amber-600":"text-red-600"}`}>{pct}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2">
                    <div className={`h-2 rounded-full transition-all ${pct>=80?"bg-emerald-500":pct>=50?"bg-amber-500":"bg-red-500"}`} style={{ width:`${pct}%` }}/>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1.5">{completed}/{topics.length} topics completed</p>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === "Learning Outcomes" && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 p-10 text-center shadow-sm">
          <BookOpen size={40} className="mx-auto text-slate-200 mb-2"/>
          <p className="font-semibold text-slate-700">Learning Outcomes</p>
          <p className="text-sm text-slate-400 mt-1">Expected learning outcomes per subject will appear here.</p>
        </div>
      )}

      {tab === "Upcoming Topics" && (
        <div className="space-y-3">
          {curriculum.filter((t:any)=>t.status!=="completed").slice(0,10).length===0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 p-10 text-center shadow-sm">
              <Clock size={40} className="mx-auto text-slate-200 mb-2"/>
              <p className="font-semibold text-slate-700">No Upcoming Topics</p>
              <p className="text-sm text-slate-400 mt-1">Pending topics will appear here.</p>
            </div>
          ) : (
            curriculum.filter((t:any)=>t.status!=="completed").slice(0,10).map((t:any,i:number)=>(
              <div key={i} className="bg-white dark:bg-gray-800 rounded-xl border border-blue-100 p-4 shadow-sm flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-xs font-black text-blue-600 shrink-0">{i+1}</div>
                <div>
                  <p className="font-semibold text-sm text-slate-800">{t.title ?? t.name ?? `Topic ${i+1}`}</p>
                  <p className="text-[10px] text-slate-400">{t.subjectName ?? "Subject"}</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
