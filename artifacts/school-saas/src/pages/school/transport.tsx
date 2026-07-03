import { useState } from "react";
import {
  LayoutDashboard, Bus, Users, Map, MapPin, UserCheck, Wrench,
  ChevronRight, Settings,
} from "lucide-react";
import DashboardPage from "./transport/dashboard";
import VehiclesPage from "./transport/vehicles";
import DriversPage from "./transport/drivers";
import RoutesPage from "./transport/routes";
import StopsPage from "./transport/stops";
import AssignmentsPage from "./transport/assignments";
import MaintenancePage from "./transport/maintenance";
import TransportSettingsPage from "./transport/settings";

const NAV = [
  {
    group: "OVERVIEW",
    items: [{ id: "dashboard", label: "Dashboard", Icon: LayoutDashboard }],
  },
  {
    group: "FLEET",
    items: [
      { id: "vehicles", label: "Vehicles", Icon: Bus },
      { id: "drivers", label: "Drivers", Icon: Users },
      { id: "maintenance", label: "Maintenance", Icon: Wrench },
    ],
  },
  {
    group: "ROUTES",
    items: [
      { id: "routes", label: "Routes", Icon: Map },
      { id: "stops", label: "Stops", Icon: MapPin },
    ],
  },
  {
    group: "STUDENTS",
    items: [
      { id: "assignments", label: "Student Assignment", Icon: UserCheck },
    ],
  },
  {
    group: "CONFIGURATION",
    items: [
      { id: "settings", label: "Transport Settings", Icon: Settings },
    ],
  },
];

export default function TransportPage() {
  const [section, setSection] = useState("dashboard");

  function renderContent() {
    if (section === "dashboard")   return <DashboardPage onNavigate={setSection} />;
    if (section === "vehicles")    return <VehiclesPage />;
    if (section === "drivers")     return <DriversPage />;
    if (section === "routes")      return <RoutesPage onNavigate={setSection} />;
    if (section === "stops")       return <StopsPage />;
    if (section === "assignments") return <AssignmentsPage />;
    if (section === "maintenance") return <MaintenancePage />;
    if (section === "settings")    return <TransportSettingsPage />;
    return null;
  }

  const activeLabel = NAV.flatMap(g => g.items).find(i => i.id === section)?.label ?? "";

  return (
    <div className="flex h-full min-h-0" style={{ minHeight: "calc(100vh - 80px)" }}>
      {/* Sidebar */}
      <aside className="w-52 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex-shrink-0 overflow-y-auto">
        <div className="px-4 py-4 border-b dark:border-gray-700 border-gray-100 dark:border-gray-700">
          <p className="text-xs font-bold text-[#1e3a5f] dark:text-blue-300 uppercase tracking-widest">Transport</p>
          <p className="text-[10px] text-muted-foreground mt-0.5">EdvixPro ERP</p>
        </div>
        <nav className="p-2 space-y-3">
          {NAV.map(({ group, items }) => (
            <div key={group}>
              <p className="px-3 py-1 text-[10px] font-bold text-gray-400 dark:text-gray-300 uppercase tracking-widest">{group}</p>
              {items.map(({ id, label, Icon }) => {
                const active = section === id;
                return (
                  <button key={id} onClick={() => setSection(id)}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left transition-colors"
                    style={{ background: active ? "#eff6ff" : "transparent", color: active ? "#1e3a5f" : "#374151", fontWeight: active ? 700 : 500, fontSize: 13 }}>
                    <Icon size={15} style={{ color: active ? "#1e3a5f" : "#9ca3af", flexShrink: 0 }} />
                    <span className="flex-1 truncate">{label}</span>
                    {active && <ChevronRight size={13} style={{ color: "#1e3a5f", flexShrink: 0 }} />}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-700/50">
        <div className="px-5 py-3 border-b dark:border-gray-700 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Transport</span>
          <ChevronRight size={12} className="text-muted-foreground" />
          <span className="text-xs font-medium text-[#1e3a5f] dark:text-blue-300">{activeLabel}</span>
        </div>
        <div className="p-5">{renderContent()}</div>
      </main>
    </div>
  );
}
