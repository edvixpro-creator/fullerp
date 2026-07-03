import { useState, useEffect } from "react";
import { TrendingUp, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BreakdownItem { score: number; weight: number; }
interface HealthData {
  total: number;
  breakdown: {
    students: BreakdownItem; staff: BreakdownItem;
    attendance: BreakdownItem; academic: BreakdownItem; fee: BreakdownItem;
  };
}

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
const apiFetch = (path: string, opts?: RequestInit) =>
  fetch(`${BASE}${path}`, { ...opts, credentials: "include", headers: { "Content-Type": "application/json", ...(opts?.headers ?? {}) } });

function scoreColor(n: number) {
  if (n >= 90) return "text-green-600";
  if (n >= 75) return "text-yellow-600";
  if (n >= 60) return "text-orange-500";
  return "text-red-600";
}
function barColor(n: number) {
  if (n >= 90) return "bg-green-500";
  if (n >= 75) return "bg-yellow-400";
  if (n >= 60) return "bg-orange-400";
  return "bg-red-500";
}
function scoreLabel(n: number) {
  if (n >= 90) return "Excellent";
  if (n >= 75) return "Good";
  if (n >= 60) return "Needs Attention";
  return "Critical";
}

const COMPONENT_LABELS: Record<string, string> = {
  students: "Student Data Completeness",
  staff: "Staff Data Completeness",
  attendance: "Attendance Compliance",
  academic: "Academic Compliance",
  fee: "Fee Compliance",
};
const COMPONENT_DESCS: Record<string, string> = {
  students: "Profile completeness across all active students (DOB, gender, guardian phone, class, CNIC, photo)",
  staff: "Profile completeness across active staff (CNIC, DOB, mobile, photo)",
  attendance: "Percentage of classes with attendance marked today",
  academic: "Timetable and academic structure setup",
  fee: "Students with fee invoices generated vs. total active students",
};

export default function HealthScores() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    const res = await apiFetch("/api/compliance/health");
    if (res.ok) setHealth(await res.json());
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-[#1a2b4a]" />
          <h2 className="text-xl font-bold text-gray-800 dark:text-gray-200">Health Scores</h2>
        </div>
        <Button onClick={load} disabled={loading} variant="outline" className="gap-2">
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      {loading && !health && (
        <div className="text-center py-16 text-gray-400 dark:text-gray-300 animate-pulse">Computing health scores…</div>
      )}

      {health && (
        <>
          {/* Total Score */}
          <div className={`rounded-2xl border-2 p-8 text-center ${
            health.total >= 90 ? "border-green-300 bg-green-50" :
            health.total >= 75 ? "border-yellow-300 bg-yellow-50" :
            health.total >= 60 ? "border-orange-300 bg-orange-50" :
            "border-red-300 bg-red-50"
          }`}>
            <p className="text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-300 dark:text-gray-300 mb-2">Overall School Health Score</p>
            <p className={`text-8xl font-bold ${scoreColor(health.total)}`}>{health.total}%</p>
            <p className={`text-xl font-semibold mt-2 ${scoreColor(health.total)}`}>{scoreLabel(health.total)}</p>
            <p className="text-sm text-gray-500 dark:text-gray-300 dark:text-gray-300 mt-2">Based on 5 weighted compliance components</p>
          </div>

          {/* Component Scores */}
          <div className="space-y-4">
            {Object.entries(health.breakdown).map(([key, val]) => (
              <div key={key} className="bg-white dark:bg-gray-800 rounded-xl border shadow-sm dark:shadow-gray-900/20 p-5">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h3 className="font-semibold text-gray-800 dark:text-gray-200">{COMPONENT_LABELS[key] ?? key}</h3>
                    <p className="text-xs text-gray-400 dark:text-gray-300">{COMPONENT_DESCS[key]}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-2xl font-bold ${scoreColor(val.score)}`}>{val.score}%</p>
                    <p className="text-xs text-gray-400 dark:text-gray-300">{val.weight}% of total score</p>
                  </div>
                </div>
                <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-3">
                  <div
                    className={`h-3 rounded-full transition-all duration-500 ${barColor(val.score)}`}
                    style={{ width: `${val.score}%` }}
                  />
                </div>
                <p className={`text-xs mt-1 font-medium ${scoreColor(val.score)}`}>{scoreLabel(val.score)}</p>
              </div>
            ))}
          </div>

          {/* Score formula */}
          <div className="bg-gray-50 dark:bg-gray-700/50 border rounded-xl p-4 text-sm text-gray-600 dark:text-gray-300 dark:text-gray-300">
            <p className="font-semibold text-gray-700 dark:text-gray-300 mb-2">Score Calculation Formula</p>
            <p>Student (30%) + Staff (20%) + Attendance (25%) + Academic (15%) + Fee (10%) = Total Score</p>
          </div>
        </>
      )}
    </div>
  );
}
