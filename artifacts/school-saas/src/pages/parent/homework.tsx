import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useGetParentSummary, getGetParentSummaryQueryKey } from "@workspace/api-client-react";
import { BookMarked, Download, CheckSquare, FileText, Clock } from "lucide-react";
import { EmptyState } from "@/components/portal";

const TABS = ["Daily Homework", "Submissions", "Study Materials", "Attachments"] as const;
type Tab = typeof TABS[number];

const CHILD_GRADIENTS = [
  "linear-gradient(135deg,#6d28d9,#7c3aed)",
  "linear-gradient(135deg,#0e7490,#0d9488)",
  "linear-gradient(135deg,#b45309,#d97706)",
  "linear-gradient(135deg,#1e3a8a,#2563eb)",
  "linear-gradient(135deg,#065f46,#059669)",
];

function Header({ icon: Icon, title, sub }: any) {
  return (
    <div className="flex items-center gap-3 mb-6">
      <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-amber-100">
        <Icon size={20} className="text-amber-600"/>
      </div>
      <div>
        <h1 className="text-xl font-black text-slate-800">{title}</h1>
        <p className="text-sm text-slate-500">{sub}</p>
      </div>
    </div>
  );
}

export default function ParentHomeworkPage() {
  const [tab, setTab] = useState<Tab>("Daily Homework");
  const [activeChild, setActiveChild] = useState(0);

  const { data: summary, isLoading } = useGetParentSummary({
    query: { queryKey: getGetParentSummaryQueryKey() },
  });
  const children: any[] = summary?.children ?? [];
  const child = children[activeChild] ?? null;

  const { data: homeworkItems = [] } = useQuery<any[]>({
    queryKey: ["parent-homework", child?.studentId],
    queryFn: async () => {
      if (!child?.studentId) return [];
      const r = await fetch(`/api/curriculum/student/${child.studentId}/homework`);
      if (!r.ok) return [];
      return r.json();
    },
    enabled: !!child?.studentId,
    retry: false,
  });

  return (
    <div>
      <Header icon={BookMarked} title="Homework & Assignments" sub="Track daily homework and study materials"/>

      {/* Child selector */}
      {children.length > 1 && (
        <div className="flex gap-2 mb-5 overflow-x-auto pb-1">
          {children.map((c: any, i: number) => (
            <button key={c.studentId} onClick={() => setActiveChild(i)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap transition-all ${i===activeChild?"text-white border-transparent":"bg-white dark:bg-gray-800 text-slate-600 border-slate-200"}`}
              style={i===activeChild?{background:CHILD_GRADIENTS[i%CHILD_GRADIENTS.length]}:{}}>
              {c.name?.split(" ")[0]}
            </button>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-5 border-b dark:border-gray-700 border-slate-100 overflow-x-auto">
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors border-b-2 -mb-px ${tab===t?"border-amber-500 text-amber-700":"border-transparent text-slate-500 hover:text-slate-700"}`}>
            {t}
          </button>
        ))}
      </div>

      {/* Content */}
      {tab === "Daily Homework" && (
        <div className="space-y-3">
          {homeworkItems.length === 0 ? (
            <EmptyState icon={<BookMarked size={40} />} title="No homework recorded" sub="Today's homework will appear here once teachers log it." />
          ) : (
            homeworkItems.map((h: any, i: number) => (
              <div key={i} className="bg-white dark:bg-gray-800 rounded-xl border border-slate-100 p-4 flex items-start gap-3 shadow-sm hover:shadow-md transition-shadow">
                <div className="w-9 h-9 rounded-lg bg-amber-100 flex items-center justify-center shrink-0">
                  <BookMarked size={15} className="text-amber-600"/>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-800 text-sm">{h.subject ?? "Subject"}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{h.homework ?? h.description ?? "No description"}</p>
                  {h.dueDate && <p className="text-[10px] text-slate-400 mt-1.5 flex items-center gap-1"><Clock size={10}/> Due: {h.dueDate}</p>}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "Submissions" && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 p-8 text-center shadow-sm">
          <CheckSquare size={40} className="mx-auto text-slate-200 mb-3"/>
          <p className="font-semibold text-slate-700">Submission Tracking</p>
          <p className="text-sm text-slate-400 mt-1">Assignment submission status will be shown here once teachers update records.</p>
        </div>
      )}

      {tab === "Study Materials" && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 p-8 text-center shadow-sm">
          <FileText size={40} className="mx-auto text-slate-200 mb-3"/>
          <p className="font-semibold text-slate-700">Study Materials</p>
          <p className="text-sm text-slate-400 mt-1">Shared study resources and notes from teachers will appear here.</p>
        </div>
      )}

      {tab === "Attachments" && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 p-8 text-center shadow-sm">
          <Download size={40} className="mx-auto text-slate-200 mb-3"/>
          <p className="font-semibold text-slate-700">Downloadable Attachments</p>
          <p className="text-sm text-slate-400 mt-1">PDFs, worksheets, and other attachments shared by teachers will appear here.</p>
        </div>
      )}
    </div>
  );
}
