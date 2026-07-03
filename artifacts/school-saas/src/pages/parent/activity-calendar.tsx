import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Calendar, TreePine, Bell, CalendarDays, Clock } from "lucide-react";

const TABS = ["All Events", "Holidays", "Monthly View", "Reminders"] as const;
type Tab = typeof TABS[number];

const CATEGORY_COLOR: Record<string, string> = {
  holiday:   "bg-green-100 text-green-700 border-green-200",
  exam:      "bg-red-100 text-red-700 border-red-200",
  sport:     "bg-blue-100 text-blue-700 border-blue-200",
  cultural:  "bg-purple-100 text-purple-700 border-purple-200",
  meeting:   "bg-violet-100 text-violet-700 border-violet-200",
  general:   "bg-slate-100 text-slate-600 border-slate-200",
};

function EventCard({ ev }: { ev: any }) {
  const d = new Date(ev.startDate + "T12:00:00");
  const away = Math.ceil((d.getTime() - Date.now()) / 86400000);
  const cls = CATEGORY_COLOR[ev.category] ?? CATEGORY_COLOR.general;
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-slate-100 p-4 shadow-sm hover:shadow-md transition-shadow flex items-start gap-4">
      <div className="shrink-0 w-11 h-11 rounded-xl flex flex-col items-center justify-center bg-teal-50 text-teal-700 border border-teal-100">
        <p className="text-[8px] font-bold leading-none">{d.toLocaleString("default",{month:"short"}).toUpperCase()}</p>
        <p className="text-base font-black leading-tight">{d.getDate()}</p>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className="font-semibold text-slate-800 text-sm leading-tight">{ev.title}</p>
          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border shrink-0 capitalize ${cls}`}>{ev.category}</span>
        </div>
        {ev.location && <p className="text-[11px] text-slate-400 mt-1">{ev.location}</p>}
        {!ev.allDay && ev.startTime && <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5"><Clock size={9}/>{ev.startTime}</p>}
        <div className="mt-1.5">
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${away<0?"bg-slate-100 text-slate-400":away===0?"bg-red-100 text-red-700":away===1?"bg-amber-100 text-amber-700":away<=7?"bg-amber-50 text-amber-600":"bg-teal-50 text-teal-600"}`}>
            {away<0?"Past":away===0?"Today":away===1?"Tomorrow":`In ${away} days`}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function ParentCalendarPage() {
  const [tab, setTab] = useState<Tab>("All Events");

  const { data: widgets } = useQuery<any>({
    queryKey: ["parent-widgets"],
    queryFn: async () => { const r = await fetch("/api/parent/widgets"); if (!r.ok) throw new Error(); return r.json(); },
    retry: false,
  });

  const events: any[] = widgets?.events ?? [];
  const holidays: any[] = widgets?.holidays ?? [];

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-teal-100 flex items-center justify-center">
          <Calendar size={20} className="text-teal-600"/>
        </div>
        <div>
          <h1 className="text-xl font-black text-slate-800">Activity Calendar</h1>
          <p className="text-sm text-slate-500">School events, holidays, and reminders</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        {[
          { label:"Upcoming Events", value:events.length, color:"text-teal-600" },
          { label:"Holidays Soon",   value:holidays.length, color:"text-green-600" },
          { label:"This Week",       value:events.filter((e:any)=>{ const away=Math.ceil((new Date(e.startDate+"T12:00:00").getTime()-Date.now())/86400000); return away>=0&&away<=7; }).length, color:"text-violet-600" },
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
            className={`px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors border-b-2 -mb-px ${tab===t?"border-teal-500 text-teal-700":"border-transparent text-slate-500 hover:text-slate-700"}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === "All Events" && (
        <div className="space-y-3">
          {events.length===0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 p-10 text-center shadow-sm">
              <CalendarDays size={40} className="mx-auto text-slate-200 mb-2"/>
              <p className="font-semibold text-slate-700">No Upcoming Events</p>
              <p className="text-sm text-slate-400 mt-1">School events for the next 30 days will appear here.</p>
            </div>
          ) : (
            events.map(ev => <EventCard key={ev.id} ev={ev}/>)
          )}
        </div>
      )}

      {tab === "Holidays" && (
        <div className="space-y-3">
          {holidays.length===0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 p-10 text-center shadow-sm">
              <TreePine size={40} className="mx-auto text-slate-200 mb-2"/>
              <p className="font-semibold text-slate-700">No Holidays This Month</p>
              <p className="text-sm text-slate-400 mt-1">Upcoming holidays will appear here.</p>
            </div>
          ) : (
            holidays.map(h=>{
              const d=new Date(h.startDate+"T12:00:00");
              return (
                <div key={h.id} className="bg-white dark:bg-gray-800 rounded-xl border border-green-100 p-4 shadow-sm flex items-center gap-4">
                  <div className="w-11 h-11 rounded-xl bg-green-50 border border-green-100 flex flex-col items-center justify-center text-green-700 shrink-0">
                    <p className="text-[8px] font-bold">{d.toLocaleString("default",{month:"short"}).toUpperCase()}</p>
                    <p className="text-base font-black leading-tight">{d.getDate()}</p>
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-slate-800">{h.title}</p>
                    <p className="text-[11px] text-slate-400">{h.startDate===h.endDate?"1 day holiday":`${h.startDate} to ${h.endDate}`}</p>
                  </div>
                  <TreePine size={16} className="text-green-400 shrink-0"/>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === "Monthly View" && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 p-6 shadow-sm">
          <p className="font-semibold text-slate-800 mb-3">{new Date().toLocaleString("default",{month:"long",year:"numeric"})}</p>
          <div className="grid grid-cols-7 gap-1 mb-2">
            {["S","M","T","W","T","F","S"].map((d,i)=>(
              <div key={i} className="text-center text-[10px] font-semibold text-slate-400 py-1">{d}</div>
            ))}
          </div>
          {(() => {
            const now = new Date();
            const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).getDay();
            const daysInMonth = new Date(now.getFullYear(), now.getMonth()+1, 0).getDate();
            const cells: (number|null)[] = [];
            for (let i=0;i<firstDay;i++) cells.push(null);
            for (let d=1;d<=daysInMonth;d++) cells.push(d);
            const eventDays = new Set(events.map((e:any)=>parseInt(e.startDate.split("-")[2],10)));
            const holidayDays = new Set(holidays.map((h:any)=>parseInt(h.startDate.split("-")[2],10)));
            return (
              <div className="grid grid-cols-7 gap-1">
                {cells.map((day,i)=>{
                  const isToday = day===now.getDate();
                  const hasEvent = day && eventDays.has(day);
                  const isHoliday = day && holidayDays.has(day);
                  return (
                    <div key={i} className={`aspect-square rounded-lg flex flex-col items-center justify-center text-xs ${isToday?"bg-teal-600 text-white font-bold":isHoliday?"bg-green-100 text-green-700 font-semibold":hasEvent?"bg-teal-50 text-teal-700 font-medium":day?"text-slate-600":"text-transparent"}`}>
                      {day??"."}
                      {hasEvent && !isToday && <div className="w-1 h-1 rounded-full bg-teal-400 mt-0.5"/>}
                    </div>
                  );
                })}
              </div>
            );
          })()}
          <div className="flex gap-4 mt-4 text-[10px]">
            <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-teal-600"/><span className="text-slate-500">Today</span></div>
            <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-teal-50 border border-teal-200"/><span className="text-slate-500">Event</span></div>
            <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-green-100 border border-green-200"/><span className="text-slate-500">Holiday</span></div>
          </div>
        </div>
      )}

      {tab === "Reminders" && (
        <div className="space-y-3">
          {events.filter((e:any)=>{ const away=Math.ceil((new Date(e.startDate+"T12:00:00").getTime()-Date.now())/86400000); return away>=0&&away<=7; }).length===0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 p-10 text-center shadow-sm">
              <Bell size={40} className="mx-auto text-slate-200 mb-2"/>
              <p className="font-semibold text-slate-700">No Upcoming Reminders</p>
              <p className="text-sm text-slate-400 mt-1">Events in the next 7 days will appear here as reminders.</p>
            </div>
          ) : (
            events.filter((e:any)=>{ const away=Math.ceil((new Date(e.startDate+"T12:00:00").getTime()-Date.now())/86400000); return away>=0&&away<=7; }).map(ev=><EventCard key={ev.id} ev={ev}/>)
          )}
        </div>
      )}
    </div>
  );
}
