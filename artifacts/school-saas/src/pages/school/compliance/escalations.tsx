import { useState, useEffect } from "react";
import { AlertTriangle } from "lucide-react";

interface Issue {
  id: string; module: string; severity: string; description: string;
  affectedCount: number; status: string; assignedName: string | null;
  dueDate: string | null; createdAt: string;
}

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
const apiFetch = (path: string) =>
  fetch(`${BASE}${path}`, { credentials: "include" });

const MODULE_LABELS: Record<string, string> = {
  students: "Students", staff: "Staff", attendance: "Attendance",
  fee: "Fee", examination: "Examination", academic: "Academic", hr: "HR",
};

function daysSince(dateStr: string) {
  return Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000);
}

function escalationLevel(created: string, dueDate: string | null): { level: number; label: string; color: string } {
  const days = dueDate
    ? Math.floor((Date.now() - new Date(dueDate).getTime()) / 86400000)
    : daysSince(created);
  if (days >= 15) return { level: 4, label: "Platform Owner Alert", color: "text-red-700 bg-red-100 border-red-300" };
  if (days >= 7) return { level: 3, label: "Principal Notified", color: "text-orange-700 bg-orange-100 border-orange-300" };
  if (days >= 3) return { level: 2, label: "Reminder Sent", color: "text-yellow-700 bg-yellow-100 border-yellow-300" };
  return { level: 1, label: "Open", color: "text-blue-700 bg-blue-100 border-blue-300" };
}

export default function Escalations() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch("/api/compliance/issues?status=open,assigned").then(async (r) => {
      if (r.ok) {
        const all: Issue[] = await r.json();
        const overdue = all.filter((i) => {
          if (i.dueDate) return i.dueDate < new Date().toISOString().slice(0, 10);
          return daysSince(i.createdAt) >= 3;
        });
        setIssues(overdue);
      }
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-800 dark:text-gray-200">Escalations</h2>
      <p className="text-sm text-gray-500 dark:text-gray-300 dark:text-gray-300">Issues that have been open for extended periods and require escalated attention.</p>

      <div className="grid grid-cols-4 gap-3 text-center text-sm">
        {[
          { days: "Day 1+", label: "Level 1 – Notify Admin", color: "bg-blue-50 border-blue-200 text-blue-700" },
          { days: "Day 3+", label: "Level 2 – Reminder", color: "bg-yellow-50 border-yellow-200 text-yellow-700" },
          { days: "Day 7+", label: "Level 3 – Notify Principal", color: "bg-orange-50 border-orange-200 text-orange-700" },
          { days: "Day 15+", label: "Level 4 – Platform Owner", color: "bg-red-50 border-red-200 text-red-700" },
        ].map((l) => (
          <div key={l.days} className={`rounded-lg border p-3 ${l.color}`}>
            <p className="font-bold text-lg">{l.days}</p>
            <p className="text-xs">{l.label}</p>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400 dark:text-gray-300 animate-pulse">Loading…</div>
      ) : issues.length === 0 ? (
        <div className="text-center py-16 text-gray-400 dark:text-gray-300">No escalated issues. All issues are being resolved on time.</div>
      ) : (
        <div className="rounded-lg overflow-hidden border shadow-sm dark:shadow-gray-900/20">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#1a2b4a] text-white">
                <th className="px-4 py-3 text-left">Module</th>
                <th className="px-4 py-3 text-left">Description</th>
                <th className="px-4 py-3 text-center">Affected</th>
                <th className="px-4 py-3 text-left">Due Date</th>
                <th className="px-4 py-3 text-left">Escalation Level</th>
                <th className="px-4 py-3 text-left">Assigned To</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-100 dark:divide-gray-700">
              {issues.map((iss) => {
                const esc = escalationLevel(iss.createdAt, iss.dueDate);
                return (
                  <tr key={iss.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/40 dark:bg-gray-700/50">
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{MODULE_LABELS[iss.module] ?? iss.module}</td>
                    <td className="px-4 py-3 text-gray-800 dark:text-gray-200">{iss.description}</td>
                    <td className="px-4 py-3 text-center font-semibold text-gray-800 dark:text-gray-200">{iss.affectedCount}</td>
                    <td className="px-4 py-3 text-red-600 font-medium">{iss.dueDate ?? "—"}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-1 rounded-full border font-medium ${esc.color}`}>
                        L{esc.level} — {esc.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300 dark:text-gray-300">{iss.assignedName ?? "Unassigned"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
