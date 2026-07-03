import { useState, useEffect, useMemo } from "react";
import { RefreshCw, AlertTriangle, Info, Search, Plus, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

interface Issue {
  id: string;
  module: string;
  category: string;
  severity: string;
  description: string;
  affectedCount: number;
  status: string;
  assignedTo: string | null;
  assignedName: string | null;
  dueDate: string | null;
  createdAt: string;
}

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
const apiFetch = (path: string, opts?: RequestInit) =>
  fetch(`${BASE}${path}`, { ...opts, credentials: "include", headers: { "Content-Type": "application/json", ...(opts?.headers ?? {}) } });

const SEVERITY_BADGE: Record<string, string> = {
  critical: "bg-red-100 text-red-700 border border-red-200",
  warning: "bg-orange-100 text-orange-700 border border-orange-200",
  info: "bg-blue-100 text-blue-700 border border-blue-200",
};
const MODULE_LABELS: Record<string, string> = {
  students: "Students", staff: "Staff", attendance: "Attendance",
  fee: "Fee", examination: "Examination", academic: "Academic", hr: "HR",
  payroll: "Payroll", accounting: "Accounting", general: "General",
};

const EMPTY_FORM = {
  module: "general",
  category: "",
  severity: "critical" as "critical" | "warning" | "info",
  description: "",
  affectedCount: 0,
  dueDate: "",
  assignedName: "",
};

function healthLabel(score: number) {
  if (score >= 90) return { text: "Excellent", color: "text-emerald-600" };
  if (score >= 75) return { text: "Good",      color: "text-amber-600"   };
  if (score >= 60) return { text: "Fair",      color: "text-orange-600"  };
  return                  { text: "Needs Attention", color: "text-red-600" };
}

export default function ActiveIssues() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [search, setSearch] = useState("");
  const [sevFilter, setSevFilter] = useState("all");
  const [modFilter, setModFilter] = useState("all");
  const [healthScore, setHealthScore] = useState<number | null>(null);

  // Assign dialog
  const [assignDialog, setAssignDialog] = useState<Issue | null>(null);
  const [assignName, setAssignName] = useState("");
  const [assignDue, setAssignDue] = useState("");
  const [saving, setSaving] = useState(false);

  // Add notification dialog
  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState(EMPTY_FORM);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState("");

  async function load() {
    setLoading(true);
    const [issuesRes, healthRes] = await Promise.all([
      apiFetch("/api/compliance/issues?status=open,assigned"),
      apiFetch("/api/compliance/health"),
    ]);
    if (issuesRes.ok) setIssues(await issuesRes.json());
    if (healthRes.ok) {
      const h = await healthRes.json();
      setHealthScore(typeof h.total === "number" ? Math.round(h.total) : null);
    }
    setLoading(false);
  }

  async function runScan() {
    setScanning(true);
    const scanRes = await apiFetch("/api/compliance/scan", { method: "POST" });
    if (scanRes.ok) {
      const scanData = await scanRes.json();
      if (scanData.health?.total != null) setHealthScore(Math.round(scanData.health.total));
    }
    await load();
    setScanning(false);
  }

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    let r = issues;
    if (sevFilter !== "all") r = r.filter((i) => i.severity === sevFilter);
    if (modFilter !== "all") r = r.filter((i) => i.module === modFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      r = r.filter((i) => i.description.toLowerCase().includes(q) || i.module.toLowerCase().includes(q));
    }
    return r;
  }, [issues, sevFilter, modFilter, search]);

  async function handleAssign() {
    if (!assignDialog) return;
    setSaving(true);
    await apiFetch(`/api/compliance/issues/${assignDialog.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "assigned", assignedName: assignName.trim() || null, dueDate: assignDue || null }),
    });
    setAssignDialog(null);
    await load();
    setSaving(false);
  }

  async function handleResolve(id: string) {
    await apiFetch(`/api/compliance/issues/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "resolved" }),
    });
    await load();
  }

  async function handleDismiss(id: string) {
    await apiFetch(`/api/compliance/issues/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "dismissed" }),
    });
    await load();
  }

  async function handleAdd() {
    setAddError("");
    if (!addForm.description.trim()) { setAddError("Description is required."); return; }
    if (!addForm.category.trim()) { setAddError("Category / title is required."); return; }
    setAdding(true);
    const res = await apiFetch("/api/compliance/issues", {
      method: "POST",
      body: JSON.stringify({
        ...addForm,
        affectedCount: Number(addForm.affectedCount) || 0,
        dueDate: addForm.dueDate || null,
        assignedName: addForm.assignedName.trim() || null,
      }),
    });
    setAdding(false);
    if (!res.ok) {
      const e = await res.text();
      setAddError(e || "Failed to create notification.");
      return;
    }
    setAddOpen(false);
    setAddForm(EMPTY_FORM);
    await load();
  }

  const setF = (k: keyof typeof EMPTY_FORM, v: string | number) =>
    setAddForm((f) => ({ ...f, [k]: v }));

  const criticalCount = issues.filter(i => i.severity === "critical").length;
  const warningCount  = issues.filter(i => i.severity === "warning").length;
  const infoCount     = issues.filter(i => i.severity === "info").length;
  const hl = healthScore !== null ? healthLabel(healthScore) : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-200">Active Issues</h2>
        <div className="flex items-center gap-2">
          <Button onClick={runScan} disabled={scanning} className="bg-[#1a2b4a] hover:bg-[#243860] text-white gap-2">
            <RefreshCw className={`w-4 h-4 ${scanning ? "animate-spin" : ""}`} />
            {scanning ? "Scanning…" : "Refresh Scan"}
          </Button>
        </div>
      </div>

      {/* ── Summary Cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {/* Health Score */}
        <div className="rounded-2xl border-2 border-amber-200 bg-amber-50/60 dark:bg-amber-900/10 dark:border-amber-700 p-4 flex flex-col gap-1">
          <span className="text-[10px] font-bold text-amber-700 uppercase tracking-widest">School Health Score</span>
          {loading ? (
            <div className="h-9 w-16 bg-amber-100 rounded animate-pulse mt-1" />
          ) : (
            <p className={`text-4xl font-black leading-none mt-1 ${hl?.color ?? "text-amber-600"}`}>
              {healthScore !== null ? `${healthScore}%` : "—"}
            </p>
          )}
          <span className={`text-sm font-semibold mt-0.5 ${hl?.color ?? "text-amber-500"}`}>{hl?.text ?? ""}</span>
        </div>

        {/* Critical Issues */}
        <div className="rounded-2xl border-2 border-red-200 bg-red-50/60 dark:bg-red-900/10 dark:border-red-800 p-4 flex flex-col gap-1">
          <AlertTriangle className="w-5 h-5 text-red-500" />
          {loading ? (
            <div className="h-9 w-10 bg-red-100 rounded animate-pulse mt-1" />
          ) : (
            <p className="text-4xl font-black text-red-600 leading-none mt-1">{criticalCount}</p>
          )}
          <span className="text-sm font-semibold text-red-500 mt-0.5">Critical Issues</span>
          {criticalCount > 0 && (
            <button
              onClick={() => setSevFilter("critical")}
              className="text-xs text-red-500 hover:text-red-700 font-semibold text-left mt-0.5 hover:underline"
            >
              View all →
            </button>
          )}
        </div>

        {/* Warnings */}
        <div className="rounded-2xl border-2 border-orange-200 bg-orange-50/60 dark:bg-orange-900/10 dark:border-orange-700 p-4 flex flex-col gap-1">
          <AlertTriangle className="w-5 h-5 text-orange-500" />
          {loading ? (
            <div className="h-9 w-10 bg-orange-100 rounded animate-pulse mt-1" />
          ) : (
            <p className="text-4xl font-black text-orange-500 leading-none mt-1">{warningCount}</p>
          )}
          <span className="text-sm font-semibold text-orange-500 mt-0.5">Warnings</span>
          {warningCount > 0 && (
            <button
              onClick={() => setSevFilter("warning")}
              className="text-xs text-orange-500 hover:text-orange-700 font-semibold text-left mt-0.5 hover:underline"
            >
              View all →
            </button>
          )}
        </div>

        {/* Information */}
        <div className="rounded-2xl border-2 border-blue-200 bg-blue-50/60 dark:bg-blue-900/10 dark:border-blue-700 p-4 flex flex-col gap-1">
          <Info className="w-5 h-5 text-blue-500" />
          {loading ? (
            <div className="h-9 w-10 bg-blue-100 rounded animate-pulse mt-1" />
          ) : (
            <p className="text-4xl font-black text-blue-600 leading-none mt-1">{infoCount}</p>
          )}
          <span className="text-sm font-semibold text-blue-500 mt-0.5">Information</span>
          {infoCount > 0 && (
            <button
              onClick={() => setSevFilter("info")}
              className="text-xs text-blue-500 hover:text-blue-700 font-semibold text-left mt-0.5 hover:underline"
            >
              View all →
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 border rounded-lg p-4 shadow-sm dark:shadow-gray-900/20 flex flex-wrap gap-3 items-end">
        <div className="relative flex-1 min-w-40">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-300 w-4 h-4" />
          <Input placeholder="Search issues…" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={sevFilter} onValueChange={setSevFilter}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Severity" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Severities</SelectItem>
            <SelectItem value="critical">Critical</SelectItem>
            <SelectItem value="warning">Warning</SelectItem>
            <SelectItem value="info">Information</SelectItem>
          </SelectContent>
        </Select>
        <Select value={modFilter} onValueChange={setModFilter}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Module" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Modules</SelectItem>
            {Object.entries(MODULE_LABELS).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-lg overflow-hidden border shadow-sm dark:shadow-gray-900/20">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-[#1a2b4a] text-white">
              <th className="px-4 py-3 text-left font-semibold">Severity</th>
              <th className="px-4 py-3 text-left font-semibold">Module</th>
              <th className="px-4 py-3 text-left font-semibold">Description</th>
              <th className="px-4 py-3 text-center font-semibold">Affected</th>
              <th className="px-4 py-3 text-left font-semibold">Assigned To</th>
              <th className="px-4 py-3 text-left font-semibold">Due Date</th>
              <th className="px-4 py-3 text-left font-semibold">Status</th>
              <th className="px-4 py-3 text-center font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-100 dark:divide-gray-700">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {Array.from({ length: 8 }).map((_, j) => (
                    <td key={j} className="px-4 py-3">
                      <div className="h-4 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />
                    </td>
                  ))}
                </tr>
              ))
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-gray-400 dark:text-gray-300">
                  No active issues found.
                </td>
              </tr>
            ) : (
              filtered.map((iss) => (
                <tr key={iss.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/40 dark:bg-gray-700/50">
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${SEVERITY_BADGE[iss.severity] ?? ""}`}>
                      {iss.severity}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{MODULE_LABELS[iss.module] ?? iss.module}</td>
                  <td className="px-4 py-3 text-gray-800 dark:text-gray-200">{iss.description}</td>
                  <td className="px-4 py-3 text-center font-semibold text-gray-800 dark:text-gray-200">{iss.affectedCount}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{iss.assignedName ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{iss.dueDate ?? "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                      iss.status === "open" ? "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300" :
                      iss.status === "assigned" ? "bg-blue-100 text-blue-700" :
                      "bg-green-100 text-green-700"
                    }`}>
                      {iss.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        onClick={() => { setAssignDialog(iss); setAssignName(iss.assignedName ?? ""); setAssignDue(iss.dueDate ?? ""); }}
                        className="text-xs px-2 py-1 bg-blue-50 text-blue-600 rounded hover:bg-blue-100"
                      >
                        Assign
                      </button>
                      <button
                        onClick={() => handleResolve(iss.id)}
                        className="text-xs px-2 py-1 bg-green-50 text-green-600 rounded hover:bg-green-100"
                      >
                        Resolve
                      </button>
                      <button
                        onClick={() => handleDismiss(iss.id)}
                        className="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300 rounded hover:bg-gray-200"
                      >
                        Dismiss
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ── Add Critical Notification Dialog ── */}
      <Dialog open={addOpen} onOpenChange={(o) => { setAddOpen(o); if (!o) setAddError(""); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader className="bg-red-600 text-white -mx-6 -mt-6 px-6 py-4 rounded-t-lg">
            <DialogTitle className="text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" /> Add Critical Notification
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Module</Label>
                <Select value={addForm.module} onValueChange={(v) => setF("module", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(MODULE_LABELS).map(([k, v]) => (
                      <SelectItem key={k} value={k}>{v}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Severity</Label>
                <Select value={addForm.severity} onValueChange={(v) => setF("severity", v as any)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="critical">🔴 Critical</SelectItem>
                    <SelectItem value="warning">🟠 Warning</SelectItem>
                    <SelectItem value="info">🔵 Information</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label>Category / Title <span className="text-red-500">*</span></Label>
              <Input
                placeholder="e.g. missing_documents, fee_overdue, attendance_gap"
                value={addForm.category}
                onChange={(e) => setF("category", e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <Label>Description <span className="text-red-500">*</span></Label>
              <Textarea
                placeholder="Describe the critical issue in detail…"
                rows={3}
                value={addForm.description}
                onChange={(e) => setF("description", e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Affected Count</Label>
                <Input
                  type="number"
                  min={0}
                  placeholder="0"
                  value={addForm.affectedCount}
                  onChange={(e) => setF("affectedCount", parseInt(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-1">
                <Label>Due Date <span className="text-muted-foreground font-normal text-xs">(optional)</span></Label>
                <Input
                  type="date"
                  value={addForm.dueDate}
                  onChange={(e) => setF("dueDate", e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label>Assign To <span className="text-muted-foreground font-normal text-xs">(optional)</span></Label>
              <Input
                placeholder="e.g. Admission Officer, HR Manager"
                value={addForm.assignedName}
                onChange={(e) => setF("assignedName", e.target.value)}
              />
            </div>

            {addError && (
              <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                <Info className="w-4 h-4 shrink-0" /> {addError}
              </div>
            )}

            <div className="flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setAddOpen(false)}>Cancel</Button>
              <Button onClick={handleAdd} disabled={adding} className="bg-red-600 hover:bg-red-700 text-white">
                {adding ? "Saving…" : "Add Notification"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Assign Dialog ── */}
      <Dialog open={!!assignDialog} onOpenChange={() => setAssignDialog(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader className="bg-blue-600 text-white -mx-6 -mt-6 px-6 py-4 rounded-t-lg">
            <DialogTitle className="text-white">Assign Issue</DialogTitle>
          </DialogHeader>
          {assignDialog && (
            <div className="space-y-4 pt-2">
              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 text-sm text-gray-700 dark:text-gray-300">
                <strong>{assignDialog.description}</strong>
                <br />
                <span className="text-gray-500 dark:text-gray-300">{assignDialog.affectedCount} affected records</span>
              </div>
              <div className="space-y-1">
                <Label>Assign To (Name / Role)</Label>
                <Input placeholder="e.g. Admission Officer" value={assignName} onChange={(e) => setAssignName(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Due Date</Label>
                <Input type="date" value={assignDue} onChange={(e) => setAssignDue(e.target.value)} />
              </div>
              <div className="flex justify-end gap-3">
                <Button variant="ghost" onClick={() => setAssignDialog(null)}>Cancel</Button>
                <Button onClick={handleAssign} disabled={saving} className="bg-blue-600 hover:bg-blue-700 text-white">
                  {saving ? "Saving…" : "Save Assignment"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
