import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

interface Issue {
  id: string; module: string; category: string; severity: string;
  description: string; affectedCount: number; status: string;
  assignedTo: string | null; assignedName: string | null;
  dueDate: string | null; createdAt: string;
}

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
const apiFetch = (path: string, opts?: RequestInit) =>
  fetch(`${BASE}${path}`, { ...opts, credentials: "include", headers: { "Content-Type": "application/json", ...(opts?.headers ?? {}) } });

const SEVERITY_BADGE: Record<string, string> = {
  critical: "bg-red-100 text-red-700", warning: "bg-orange-100 text-orange-700", info: "bg-blue-100 text-blue-700",
};
const MODULE_LABELS: Record<string, string> = {
  students: "Students", staff: "Staff", attendance: "Attendance",
  fee: "Fee", examination: "Examination", academic: "Academic", hr: "HR",
};

export default function AssignedIssues() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const res = await apiFetch("/api/compliance/issues?status=assigned");
    if (res.ok) setIssues(await res.json());
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function handleResolve(id: string) {
    await apiFetch(`/api/compliance/issues/${id}`, { method: "PATCH", body: JSON.stringify({ status: "resolved" }) });
    await load();
  }

  const overdue = issues.filter((i) => i.dueDate && i.dueDate < new Date().toISOString().slice(0, 10));
  const upcoming = issues.filter((i) => !i.dueDate || i.dueDate >= new Date().toISOString().slice(0, 10));

  function renderTable(rows: Issue[], title: string, headerClass: string) {
    if (rows.length === 0) return null;
    return (
      <div className="space-y-2">
        <h3 className={`text-sm font-semibold px-3 py-1.5 rounded-lg ${headerClass}`}>{title}</h3>
        <div className="rounded-lg overflow-hidden border shadow-sm dark:shadow-gray-900/20">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#1a2b4a] text-white">
                <th className="px-4 py-3 text-left">Severity</th>
                <th className="px-4 py-3 text-left">Module</th>
                <th className="px-4 py-3 text-left">Description</th>
                <th className="px-4 py-3 text-center">Affected</th>
                <th className="px-4 py-3 text-left">Assigned To</th>
                <th className="px-4 py-3 text-left">Due Date</th>
                <th className="px-4 py-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-100 dark:divide-gray-700">
              {rows.map((iss) => (
                <tr key={iss.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/40 dark:bg-gray-700/50">
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${SEVERITY_BADGE[iss.severity] ?? ""}`}>{iss.severity}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{MODULE_LABELS[iss.module] ?? iss.module}</td>
                  <td className="px-4 py-3 text-gray-800 dark:text-gray-200">{iss.description}</td>
                  <td className="px-4 py-3 text-center font-semibold">{iss.affectedCount}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{iss.assignedName ?? "—"}</td>
                  <td className={`px-4 py-3 font-medium ${iss.dueDate && iss.dueDate < new Date().toISOString().slice(0,10) ? "text-red-600" : "text-gray-700 dark:text-gray-300"}`}>
                    {iss.dueDate ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => handleResolve(iss.id)}
                      className="text-xs px-2 py-1 bg-green-50 text-green-600 rounded hover:bg-green-100"
                    >
                      Mark Resolved
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-200">Assigned Issues</h2>
        <Button onClick={load} variant="outline" className="gap-2" disabled={loading}>
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400 dark:text-gray-300 animate-pulse">Loading…</div>
      ) : issues.length === 0 ? (
        <div className="text-center py-16 text-gray-400 dark:text-gray-300">No assigned issues. Use Active Issues to assign tasks.</div>
      ) : (
        <>
          {renderTable(overdue, `⚠️ Overdue (${overdue.length})`, "bg-red-50 text-red-700")}
          {renderTable(upcoming, `📋 Upcoming (${upcoming.length})`, "bg-blue-50 text-blue-700")}
        </>
      )}
    </div>
  );
}
