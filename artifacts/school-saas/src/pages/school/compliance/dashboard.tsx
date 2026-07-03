import { useState, useEffect } from "react";
import { AlertTriangle, CheckCircle, Info, RefreshCw, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";

interface HealthBreakdown {
  score: number;
  weight: number;
}
interface HealthData {
  total: number;
  breakdown: {
    students: HealthBreakdown;
    staff: HealthBreakdown;
    attendance: HealthBreakdown;
    academic: HealthBreakdown;
    fee: HealthBreakdown;
  };
}
interface ScanIssue {
  module: string;
  category: string;
  severity: string;
  description: string;
  affectedCount: number;
}
interface ScanResult {
  health: HealthData;
  issues: ScanIssue[];
  criticalCount: number;
  warningCount: number;
  infoCount: number;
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
function scoreBg(n: number) {
  if (n >= 90) return "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800";
  if (n >= 75) return "bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800";
  if (n >= 60) return "bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800";
  return "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800";
}
function scoreLabel(n: number) {
  if (n >= 90) return "Excellent";
  if (n >= 75) return "Good";
  if (n >= 60) return "Needs Attention";
  return "Critical";
}

const MODULE_LABELS: Record<string, string> = {
  students: "Students", staff: "Staff", attendance: "Attendance",
  fee: "Fee", examination: "Examination", academic: "Academic", hr: "HR",
};

export default function ComplianceDashboard({ onNavigate }: { onNavigate: (s: string) => void }) {
  const [data, setData] = useState<ScanResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [lastScanned, setLastScanned] = useState<Date | null>(null);

  async function scan() {
    setLoading(true);
    try {
      const res = await apiFetch("/api/compliance/scan", { method: "POST" });
      if (res.ok) {
        const d = await res.json();
        setData(d);
        setLastScanned(new Date());
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { scan(); }, []);

  const byModule = data
    ? Object.entries(
        data.issues.reduce<Record<string, ScanIssue[]>>((acc, i) => {
          acc[i.module] = [...(acc[i.module] ?? []), i];
          return acc;
        }, {})
      )
    : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-800 dark:text-white">Compliance Dashboard</h2>
          {lastScanned && (
            <p className="text-xs text-gray-400 dark:text-gray-300 dark:text-gray-400 dark:text-gray-300 mt-0.5">
              Last scanned: {lastScanned.toLocaleTimeString()}
            </p>
          )}
        </div>
        <Button onClick={scan} disabled={loading} className="bg-[#1a2b4a] hover:bg-[#243860] text-white gap-2">
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          {loading ? "Scanning…" : "Run Scan"}
        </Button>
      </div>

      {!data && !loading && (
        <div className="text-center py-20 text-gray-400 dark:text-gray-300 dark:text-gray-400 dark:text-gray-300">
          Click <strong>Run Scan</strong> to detect compliance issues.
        </div>
      )}

      {loading && !data && (
        <div className="text-center py-20 text-gray-400 dark:text-gray-300 dark:text-gray-400 dark:text-gray-300 animate-pulse">Scanning all modules…</div>
      )}

      {data && (
        <>
          {/* Health Score + Severity Summary */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Health Score */}
            <div className={`rounded-xl border-2 p-6 flex flex-col items-center justify-center ${scoreBg(data.health.total)}`}>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-300 dark:text-gray-300 mb-1">School Health Score</p>
              <p className={`text-6xl font-bold ${scoreColor(data.health.total)}`}>{data.health.total}%</p>
              <p className={`text-sm font-semibold mt-1 ${scoreColor(data.health.total)}`}>{scoreLabel(data.health.total)}</p>
            </div>

            {/* Severity Cards */}
            <div className="rounded-xl border-2 border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 p-5 flex flex-col items-center justify-center">
              <AlertTriangle className="w-7 h-7 text-red-500 mb-2" />
              <p className="text-4xl font-bold text-red-600">{data.criticalCount}</p>
              <p className="text-sm text-red-500 dark:text-red-400 font-medium mt-1">Critical Issues</p>
              <button onClick={() => onNavigate("active")} className="text-xs text-red-400 hover:underline mt-2">View all →</button>
            </div>
            <div className="rounded-xl border-2 border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-900/20 p-5 flex flex-col items-center justify-center">
              <AlertTriangle className="w-7 h-7 text-orange-500 mb-2" />
              <p className="text-4xl font-bold text-orange-600">{data.warningCount}</p>
              <p className="text-sm text-orange-500 dark:text-orange-400 font-medium mt-1">Warnings</p>
              <button onClick={() => onNavigate("active")} className="text-xs text-orange-400 hover:underline mt-2">View all →</button>
            </div>
            <div className="rounded-xl border-2 border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 p-5 flex flex-col items-center justify-center">
              <Info className="w-7 h-7 text-blue-500 mb-2" />
              <p className="text-4xl font-bold text-blue-600">{data.infoCount}</p>
              <p className="text-sm text-blue-500 dark:text-blue-400 font-medium mt-1">Information</p>
            </div>
          </div>

          {/* Health Score Breakdown */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 shadow-sm dark:shadow-gray-900/20 p-5">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-[#1a2b4a] dark:text-blue-300" />
              <h3 className="font-semibold text-gray-800 dark:text-white">Score Breakdown</h3>
            </div>
            <div className="grid grid-cols-5 gap-3">
              {Object.entries(data.health.breakdown).map(([key, val]) => (
                <div key={key} className="text-center">
                  <p className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300 mb-1 capitalize">{key}</p>
                  <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-2 mb-1">
                    <div
                      className={`h-2 rounded-full ${val.score >= 90 ? "bg-green-500" : val.score >= 75 ? "bg-yellow-400" : val.score >= 60 ? "bg-orange-400" : "bg-red-500"}`}
                      style={{ width: `${val.score}%` }}
                    />
                  </div>
                  <p className={`text-sm font-bold ${scoreColor(val.score)}`}>{val.score}%</p>
                  <p className="text-xs text-gray-400 dark:text-gray-300 dark:text-gray-400 dark:text-gray-300">{val.weight}% weight</p>
                </div>
              ))}
            </div>
          </div>

          {/* Issues by Module */}
          {byModule.length === 0 ? (
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-8 text-center">
              <CheckCircle className="w-10 h-10 text-green-500 mx-auto mb-2" />
              <p className="text-green-700 dark:text-green-400 font-semibold text-lg">All Clear!</p>
              <p className="text-green-600 dark:text-green-500 text-sm">No compliance issues detected.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {byModule.map(([mod, issues]) => (
                <div key={mod} className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 shadow-sm dark:shadow-gray-900/20 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-gray-800 dark:text-white">{MODULE_LABELS[mod] ?? mod}</h4>
                    <span className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-full">
                      {issues.length} issue{issues.length !== 1 ? "s" : ""}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {issues.map((iss) => (
                      <div key={iss.category} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full shrink-0 ${iss.severity === "critical" ? "bg-red-500" : iss.severity === "warning" ? "bg-orange-400" : "bg-blue-400"}`} />
                          <span className="text-gray-700 dark:text-gray-300">{iss.description}</span>
                        </div>
                        <span className={`font-semibold shrink-0 ml-2 ${iss.severity === "critical" ? "text-red-600" : iss.severity === "warning" ? "text-orange-500" : "text-blue-500"}`}>
                          {iss.affectedCount}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
