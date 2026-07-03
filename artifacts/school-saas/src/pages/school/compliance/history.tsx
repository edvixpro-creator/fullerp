import { useState, useEffect } from "react";
import { CheckCircle } from "lucide-react";

interface Issue {
  id: string; module: string; severity: string; description: string;
  affectedCount: number; status: string; resolvedAt: string | null;
  resolvedNote: string | null; assignedName: string | null; createdAt: string;
}

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
const apiFetch = (path: string) => fetch(`${BASE}${path}`, { credentials: "include" });
const MODULE_LABELS: Record<string, string> = {
  students: "Students", staff: "Staff", attendance: "Attendance",
  fee: "Fee", examination: "Examination", academic: "Academic", hr: "HR",
};

export default function ResolutionHistory() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch("/api/compliance/issues?status=resolved,dismissed").then(async (r) => {
      if (r.ok) setIssues(await r.json());
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <CheckCircle className="w-5 h-5 text-green-600" />
        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-200">Resolution History</h2>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400 dark:text-gray-300 animate-pulse">Loading…</div>
      ) : issues.length === 0 ? (
        <div className="text-center py-16 text-gray-400 dark:text-gray-300">No resolved or dismissed issues yet.</div>
      ) : (
        <div className="rounded-lg overflow-hidden border shadow-sm dark:shadow-gray-900/20">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#1a2b4a] text-white">
                <th className="px-4 py-3 text-left">Module</th>
                <th className="px-4 py-3 text-left">Description</th>
                <th className="px-4 py-3 text-center">Affected</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Resolved At</th>
                <th className="px-4 py-3 text-left">Assigned To</th>
                <th className="px-4 py-3 text-left">Note</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-100 dark:divide-gray-700">
              {issues.map((iss) => (
                <tr key={iss.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/40 dark:bg-gray-700/50">
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{MODULE_LABELS[iss.module] ?? iss.module}</td>
                  <td className="px-4 py-3 text-gray-800 dark:text-gray-200">{iss.description}</td>
                  <td className="px-4 py-3 text-center font-semibold">{iss.affectedCount}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                      iss.status === "resolved" ? "bg-green-100 text-green-700" : "bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300 dark:text-gray-300"
                    }`}>
                      {iss.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300 dark:text-gray-300">
                    {iss.resolvedAt ? new Date(iss.resolvedAt).toLocaleDateString() : "—"}
                  </td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300 dark:text-gray-300">{iss.assignedName ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-300 dark:text-gray-300 text-xs">{iss.resolvedNote ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
