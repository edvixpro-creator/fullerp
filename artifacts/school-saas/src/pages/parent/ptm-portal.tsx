import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Users, CalendarDays, MessageSquare, Star, History, Clock } from "lucide-react";

const TABS = ["PTM Schedule", "Meeting Requests", "Teacher Feedback", "PTM History", "Meeting Notes"] as const;
type Tab = typeof TABS[number];

function daysAway(dateStr: string) {
  const d = new Date(dateStr + "T12:00:00");
  return Math.ceil((d.getTime() - Date.now()) / 86400000);
}

export default function ParentPTMPage() {
  const [tab, setTab] = useState<Tab>("PTM Schedule");

  const { data: sessions = [] } = useQuery<any[]>({
    queryKey: ["parent-ptm-sessions"],
    queryFn: async () => {
      const r = await fetch("/api/parent/widgets");
      if (!r.ok) return [];
      const d = await r.json();
      return d.ptmSessions ?? [];
    },
    retry: false,
  });

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center">
          <Users size={20} className="text-violet-600"/>
        </div>
        <div>
          <h1 className="text-xl font-black text-slate-800">PTM — Parent Teacher Meeting</h1>
          <p className="text-sm text-slate-500">Manage meetings and teacher communication</p>
        </div>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        {[
          { label:"Upcoming PTMs", value: sessions.length, color:"text-violet-600" },
          { label:"This Month",    value: sessions.filter((s:any)=>{ const d=new Date(s.date); const n=new Date(); return d.getMonth()===n.getMonth()&&d.getFullYear()===n.getFullYear(); }).length, color:"text-blue-600" },
          { label:"Status",       value: sessions.length>0?"Scheduled":"None", color:"text-emerald-600" },
        ].map(s=>(
          <div key={s.label} className="bg-white dark:bg-gray-800 rounded-xl border border-slate-100 p-4 shadow-sm text-center">
            <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
            <p className="text-[10px] font-medium text-slate-400 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-1 mb-5 border-b dark:border-gray-700 border-slate-100 overflow-x-auto">
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors border-b-2 -mb-px ${tab===t?"border-violet-500 text-violet-700":"border-transparent text-slate-500 hover:text-slate-700"}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === "PTM Schedule" && (
        <div className="space-y-3">
          {sessions.length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 p-10 text-center shadow-sm">
              <CalendarDays size={40} className="mx-auto text-slate-200 mb-2"/>
              <p className="font-semibold text-slate-700">No Upcoming PTMs</p>
              <p className="text-sm text-slate-400 mt-1">The school has not scheduled any upcoming parent-teacher meetings yet.</p>
            </div>
          ) : (
            sessions.map((s: any) => {
              const d = new Date(s.date + "T12:00:00");
              const away = daysAway(s.date);
              return (
                <div key={s.id} className="bg-white dark:bg-gray-800 rounded-xl border border-slate-100 p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-start gap-4">
                    <div className="shrink-0 w-12 h-12 rounded-xl flex flex-col items-center justify-center text-white"
                      style={{ background:"linear-gradient(135deg,#7c3aed,#6d28d9)" }}>
                      <p className="text-[8px] font-bold opacity-80">{d.toLocaleString("default",{month:"short"}).toUpperCase()}</p>
                      <p className="text-lg font-black leading-tight">{d.getDate()}</p>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-slate-800">{s.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{s.ptmType?.replace(/_/g," ")} · {s.venue ?? "Venue TBD"}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${away<=3?"bg-red-100 text-red-700":away<=7?"bg-amber-100 text-amber-700":"bg-violet-100 text-violet-700"}`}>
                          {away===0?"Today":away===1?"Tomorrow":`In ${away} days`}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 capitalize">{s.status}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === "Meeting Requests" && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 p-10 text-center shadow-sm">
          <MessageSquare size={40} className="mx-auto text-slate-200 mb-2"/>
          <p className="font-semibold text-slate-700">Meeting Requests</p>
          <p className="text-sm text-slate-400 mt-1 mb-4">Request one-on-one meetings with specific teachers.</p>
          <button className="px-4 py-2 rounded-lg bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 transition-colors">
            Request a Meeting
          </button>
        </div>
      )}

      {tab === "Teacher Feedback" && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 p-10 text-center shadow-sm">
          <Star size={40} className="mx-auto text-slate-200 mb-2"/>
          <p className="font-semibold text-slate-700">Teacher Feedback</p>
          <p className="text-sm text-slate-400 mt-1">Feedback from teachers after PTM sessions will appear here.</p>
        </div>
      )}

      {tab === "PTM History" && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 p-10 text-center shadow-sm">
          <History size={40} className="mx-auto text-slate-200 mb-2"/>
          <p className="font-semibold text-slate-700">PTM History</p>
          <p className="text-sm text-slate-400 mt-1">Past PTM sessions and attendance records will appear here.</p>
        </div>
      )}

      {tab === "Meeting Notes" && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 p-10 text-center shadow-sm">
          <Clock size={40} className="mx-auto text-slate-200 mb-2"/>
          <p className="font-semibold text-slate-700">Meeting Notes</p>
          <p className="text-sm text-slate-400 mt-1">Notes and action items from PTM meetings will appear here.</p>
        </div>
      )}
    </div>
  );
}
