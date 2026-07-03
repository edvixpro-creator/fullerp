import { useState, useEffect } from "react";
import { FileText } from "lucide-react";

interface Issue {
  module: string; severity: string; affectedCount: number; status: string;
}

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
const apiFetch = (path: string) => fetch(`${BASE}${path}`, { credentials: "include" });

const MODULES = ["students", "staff", "attendance", "fee", "examination", "academic", "hr"];
const MODULE_LABELS: Record<string, string> = {
  students: "Student Data Completeness", staff: "Staff Data Completeness",
  attendance: "Attendance Compliance", fee: "Fee Compliance",
  examination: "Examination Compliance", academic: "Academic Compliance", hr: "HR Compliance",
};
const MODULE_ICONS: Record<string, string> = {
  students: "👩‍🎓", staff: "👔", attendance: "✅", fee: "💰", examination: "📝", academic: "📚", hr: "🏢",
};

export default function ComplianceReports() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch("/api/compliance/issues").then(async (r) => {
      if (r.ok) setIssues(await r.json());
      setLoading(false);
    });
  }, []);

  function moduleStats(mod: string) {
    const mIssues = issues.filter((i) => i.module === mod);
    const critical = mIssues.filter((i) => i.severity === "critical").reduce((s, i) => s + i.affectedCount, 0);
    const warning = mIssues.filter((i) => i.severity === "warning").reduce((s, i) => s + i.affectedCount, 0);
    const info = mIssues.filter((i) => i.severity === "info").reduce((s, i) => s + i.affectedCount, 0);
    const resolved = mIssues.filter((i) => i.status === "resolved").length;
    return { total: mIssues.length, critical, warning, info, resolved };
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <FileText className="w-5 h-5 text-[#1a2b4a]" />
        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-200">Compliance Reports</h2>
      </div>
      <p className="text-sm text-gray-500 dark:text-gray-300 dark:text-gray-300">Summary of compliance status across all modules.</p>

      {loading ? (
        <div className="text-center py-16 text-gray-400 dark:text-gray-300 animate-pulse">Loading…</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {MODULES.map((mod) => {
            const stats = moduleStats(mod);
            const hasIssues = stats.total > 0;
            return (
              <div key={mod} className={`bg-white dark:bg-gray-800 rounded-xl border shadow-sm dark:shadow-gray-900/20 p-5 ${hasIssues ? "" : "opacity-70"}`}>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{MODULE_ICONS[mod]}</span>
                    <div>
                      <h3 className="font-semibold text-gray-800 dark:text-gray-200">{MODULE_LABELS[mod]}</h3>
                      <p className="text-xs text-gray-400 dark:text-gray-300">{stats.total} issue{stats.total !== 1 ? "s" : ""} detected</p>
                    </div>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                    stats.total === 0 ? "bg-green-100 text-green-700" :
                    stats.critical > 0 ? "bg-red-100 text-red-700" : "bg-orange-100 text-orange-700"
                  }`}>
                    {stats.total === 0 ? "✓ Clean" : stats.critical > 0 ? "⚠ Critical" : "⚡ Warning"}
                  </span>
                </div>
                {stats.total > 0 && (
                  <div className="grid grid-cols-3 gap-2 text-center text-sm">
                    <div className="bg-red-50 rounded-lg p-2">
                      <p className="font-bold text-red-600">{stats.critical}</p>
                      <p className="text-xs text-red-500">Critical</p>
                    </div>
                    <div className="bg-orange-50 rounded-lg p-2">
                      <p className="font-bold text-orange-600">{stats.warning}</p>
                      <p className="text-xs text-orange-500">Warning</p>
                    </div>
                    <div className="bg-blue-50 rounded-lg p-2">
                      <p className="font-bold text-blue-600">{stats.info}</p>
                      <p className="text-xs text-blue-500">Info</p>
                    </div>
                  </div>
                )}
                {stats.total === 0 && (
                  <p className="text-sm text-green-600">No compliance issues detected in this module.</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
