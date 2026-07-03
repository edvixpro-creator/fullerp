import { useState } from "react";
import {
  LayoutDashboard, Users, UserPlus, MessageSquare, ChevronRight, ClipboardCheck,
} from "lucide-react";
import DashboardPage from "./front-desk/dashboard";
import VisitorsPage from "./front-desk/visitors";
import InquiriesPage from "./front-desk/inquiries";
import ComplaintsPage from "./front-desk/complaints";
import GatePassesPage from "./front-desk/gate-passes";

const NAV = [
  {
    group: "OVERVIEW",
    items: [{ id: "dashboard", label: "Dashboard", Icon: LayoutDashboard }],
  },
  {
    group: "VISITORS",
    items: [{ id: "visitors", label: "Visitor Register", Icon: Users }],
  },
  {
    group: "ADMISSIONS",
    items: [{ id: "inquiries", label: "Admission Inquiries", Icon: UserPlus }],
  },
  {
    group: "COMPLAINTS",
    items: [{ id: "complaints", label: "Complaints", Icon: MessageSquare }],
  },
  {
    group: "SECURITY",
    items: [{ id: "gate-passes", label: "Gate Passes", Icon: ClipboardCheck }],
  },
];

export default function FrontDeskPage() {
  const [section, setSection] = useState("dashboard");

  function renderContent() {
    if (section === "dashboard") return <DashboardPage onNavigate={setSection} />;
    if (section === "visitors") return <VisitorsPage />;
    if (section === "inquiries") return <InquiriesPage />;
    if (section === "complaints") return <ComplaintsPage />;
    if (section === "gate-passes") return <GatePassesPage />;
    return null;
  }

  const activeLabel = NAV.flatMap(g => g.items).find(i => i.id === section)?.label ?? "";

  return (
    <div className="flex h-full min-h-0" style={{ minHeight: "calc(100vh - 80px)" }}>
      {/* Sidebar */}
      <aside className="w-52 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700 flex-shrink-0 overflow-y-auto">
        <div className="px-4 py-4 border-b dark:border-gray-700 border-gray-100 dark:border-gray-700">
          <p className="text-xs font-bold text-[#1e3a5f] dark:text-blue-300 uppercase tracking-widest">Front Desk</p>
          <p className="text-[10px] text-muted-foreground mt-0.5">EdvixPro ERP</p>
        </div>
        <nav className="p-2 space-y-3">
          {NAV.map(({ group, items }) => (
            <div key={group}>
              <p className="px-3 py-1 text-[10px] font-bold text-gray-400 dark:text-gray-300 dark:text-gray-400 dark:text-gray-300 uppercase tracking-widest">{group}</p>
              {items.map(({ id, label, Icon }) => {
                const active = section === id;
                return (
                  <button key={id} onClick={() => setSection(id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left transition-colors text-[13px] ${
                      active
                        ? "bg-blue-50 dark:bg-blue-900/30 text-[#1e3a5f] dark:text-blue-300 font-bold"
                        : "text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-100 dark:bg-gray-700 dark:hover:bg-gray-800"
                    }`}>
                    <Icon size={15} className={active ? "text-[#1e3a5f] dark:text-blue-300 shrink-0" : "text-gray-400 dark:text-gray-300 dark:text-gray-400 dark:text-gray-300 shrink-0"} />
                    <span className="flex-1 truncate">{label}</span>
                    {active && <ChevronRight size={13} className="text-[#1e3a5f] dark:text-blue-300 shrink-0" />}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-950">
        <div className="px-5 py-3 border-b dark:border-gray-700 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Front Desk</span>
          <ChevronRight size={12} className="text-muted-foreground" />
          <span className="text-xs font-semibold text-[#1e3a5f] dark:text-blue-300">{activeLabel}</span>
        </div>
        <div className="p-6">
          {renderContent()}
        </div>
      </main>
    </div>
  );
}
