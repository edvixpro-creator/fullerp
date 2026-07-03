import { useQuery } from "@tanstack/react-query";
import { Bus, Users, Map, MapPin, UserCheck, Wrench, AlertTriangle, CheckCircle2 } from "lucide-react";

interface Stats {
  totalVehicles: number;
  activeVehicles: number;
  inMaintenance: number;
  activeDrivers: number;
  activeRoutes: number;
  totalStops: number;
  transportStudents: number;
  maintenanceRecords: number;
}

function StatCard({ icon: Icon, label, value, sub, color, onClick }: { icon: any; label: string; value: number | string; sub?: string; color: string; onClick?: () => void }) {
  return (
    <div onClick={onClick} className={`bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-4 flex items-center gap-4 shadow-sm dark:shadow-gray-900/20 ${onClick ? "cursor-pointer hover:shadow-md transition-shadow" : ""}`}>
      <div className="w-11 h-11 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${color}15` }}>
        <Icon size={22} style={{ color }} />
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold text-gray-800 dark:text-gray-200">{value}</p>
        <p className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300 truncate">{label}</p>
        {sub && <p className="text-[10px] text-gray-400 dark:text-gray-300">{sub}</p>}
      </div>
    </div>
  );
}

export default function DashboardPage({ onNavigate }: { onNavigate: (s: string) => void }) {
  const { data: stats, isLoading } = useQuery<Stats>({
    queryKey: ["transport-stats"],
    queryFn: () => fetch("/api/transport/stats").then(r => r.json()),
    staleTime: 30_000,
  });

  const s = stats ?? { totalVehicles: 0, activeVehicles: 0, inMaintenance: 0, activeDrivers: 0, activeRoutes: 0, totalStops: 0, transportStudents: 0, maintenanceRecords: 0 };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-gray-800 dark:text-gray-200">Transport Overview</h2>
        <p className="text-sm text-muted-foreground">Fleet, routes, and student transport at a glance</p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => <div key={i} className="h-20 bg-gray-100 dark:bg-gray-700 animate-pulse rounded-xl" />)}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={Bus}       label="Total Vehicles"      value={s.totalVehicles}     sub={`${s.activeVehicles} active`}  color="#2563eb" onClick={() => onNavigate("vehicles")} />
            <StatCard icon={Users}     label="Active Drivers"      value={s.activeDrivers}                                         color="#7c3aed" onClick={() => onNavigate("drivers")} />
            <StatCard icon={Map}       label="Active Routes"       value={s.activeRoutes}                                          color="#059669" onClick={() => onNavigate("routes")} />
            <StatCard icon={MapPin}    label="Total Stops"         value={s.totalStops}                                            color="#d97706" onClick={() => onNavigate("stops")} />
            <StatCard icon={UserCheck} label="Transport Students"  value={s.transportStudents}                                     color="#0891b2" onClick={() => onNavigate("assignments")} />
            <StatCard icon={Wrench}    label="In Maintenance"      value={s.inMaintenance}                                         color="#dc2626" onClick={() => onNavigate("maintenance")} />
            <StatCard icon={CheckCircle2} label="Maintenance Records" value={s.maintenanceRecords}                                color="#16a34a" onClick={() => onNavigate("maintenance")} />
            <StatCard icon={AlertTriangle} label="Alerts"          value={s.inMaintenance > 0 ? s.inMaintenance : "None"}         color="#ea580c" />
          </div>

          {/* Quick action cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { title: "Manage Fleet", desc: "Add and track vehicles & drivers", section: "vehicles", color: "#2563eb", Icon: Bus },
              { title: "Manage Routes", desc: "Configure routes and stops", section: "routes", color: "#059669", Icon: Map },
              { title: "Assign Students", desc: "Assign students to routes", section: "assignments", color: "#7c3aed", Icon: UserCheck },
            ].map(({ title, desc, section, color, Icon }) => (
              <button key={section} onClick={() => onNavigate(section)}
                className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-5 text-left hover:shadow-md transition-shadow flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${color}15` }}>
                  <Icon size={20} style={{ color }} />
                </div>
                <div>
                  <p className="font-semibold text-gray-800 dark:text-gray-200 text-sm">{title}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300 mt-0.5">{desc}</p>
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
