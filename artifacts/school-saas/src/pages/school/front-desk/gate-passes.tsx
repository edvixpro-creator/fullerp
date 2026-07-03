import { useState, useEffect, useMemo, useRef } from "react";
import {
  Plus, Search, X, Edit2, Trash2, CheckCircle2, Clock, LogOut,
  LogIn, XCircle, Filter, RefreshCw, ClipboardList, User, Printer,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useGetMe } from "@workspace/api-client-react";

// ── Student Search Autocomplete ───────────────────────────────────────────────
interface StudentResult {
  id: string;
  firstName: string;
  lastName: string;
  admissionNo: string | null;
  className: string | null;
  sectionName: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  photoUrl: string | null;
  status: string;
}

function StudentSearch({
  value,
  onChange,
  onSelect,
}: {
  value: string;
  onChange: (v: string) => void;
  onSelect: (s: StudentResult) => void;
}) {
  const [results, setResults] = useState<StudentResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function handleInput(v: string) {
    onChange(v);
    if (timer.current) clearTimeout(timer.current);
    if (v.trim().length < 2) { setResults([]); setOpen(false); return; }
    timer.current = setTimeout(async () => {
      setLoading(true);
      try {
        const r = await fetch(`/api/students?search=${encodeURIComponent(v)}`);
        if (r.ok) {
          const data: StudentResult[] = await r.json();
          setResults(data.slice(0, 8));
          setOpen(data.length > 0);
        }
      } finally { setLoading(false); }
    }, 300);
  }

  function pick(s: StudentResult) {
    onSelect(s);
    setOpen(false);
    setResults([]);
  }

  return (
    <div ref={ref} className="relative">
      <div className="relative">
        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        <Input
          className="h-9 text-sm pl-8"
          value={value}
          onChange={e => handleInput(e.target.value)}
          onFocus={() => { if (results.length > 0) setOpen(true); }}
          placeholder="Type name or admission no. to search…"
        />
        {loading && (
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        )}
      </div>
      {open && results.length > 0 && (
        <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl overflow-hidden">
          {results.map(s => (
            <button
              key={s.id}
              type="button"
              onClick={() => pick(s)}
              className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-blue-50 transition-colors text-left border-b dark:border-gray-700 last:border-0"
            >
              <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center shrink-0 overflow-hidden">
                {s.photoUrl
                  ? <img src={`/api/storage/objects/${s.photoUrl}`} className="w-full h-full object-cover" />
                  : <User size={14} className="text-slate-400" />
                }
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-800 truncate">
                  {s.firstName} {s.lastName}
                  {s.status !== "active" && (
                    <span className="ml-1.5 text-[10px] text-amber-600 font-normal">({s.status})</span>
                  )}
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {[s.admissionNo, [s.className, s.sectionName].filter(Boolean).join("-")].filter(Boolean).join(" · ")}
                  {s.guardianName ? ` · ${s.guardianName}` : ""}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

interface GatePass {
  id: string; schoolId: string; passNumber: string | null;
  studentName: string; admissionNo: string | null; classSection: string | null;
  guardianName: string | null; passType: string; reason: string | null;
  departureTime: string | null; expectedReturnTime: string | null;
  remarks: string | null; status: string; approvedBy: string | null;
  securityOfficer: string | null; exitTime: string | null; returnTime: string | null;
  passDate: string; createdAt: string; updatedAt: string;
}

const PASS_TYPES: Record<string, string> = {
  student_early_leave: "Early Leave",
  medical_emergency: "Medical Emergency",
  parent_pickup: "Parent Pickup",
  official_permission: "Official Permission",
  staff_gate_pass: "Staff Gate Pass",
  visitor_exit: "Visitor Exit",
};

const STATUSES: Record<string, { bg: string; color: string; label: string; Icon: React.ElementType }> = {
  pending:  { bg: "#fef3c7", color: "#d97706", label: "Pending",  Icon: Clock },
  approved: { bg: "#d1fae5", color: "#059669", label: "Approved", Icon: CheckCircle2 },
  rejected: { bg: "#fee2e2", color: "#dc2626", label: "Rejected", Icon: XCircle },
  exited:   { bg: "#dbeafe", color: "#1d4ed8", label: "Exited",   Icon: LogOut },
  returned: { bg: "#f3f4f6", color: "#6b7280", label: "Returned", Icon: LogIn },
};

const TYPE_COLORS: Record<string, string> = {
  student_early_leave: "#7c3aed",
  medical_emergency:   "#dc2626",
  parent_pickup:       "#0284c7",
  official_permission: "#059669",
  staff_gate_pass:     "#d97706",
  visitor_exit:        "#6b7280",
};

function currentTime() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function makeEmpty() {
  return {
    studentName: "", admissionNo: "", classSection: "", guardianName: "",
    passType: "student_early_leave", reason: "", departureTime: currentTime(), expectedReturnTime: "",
    remarks: "", status: "pending", approvedBy: "", securityOfficer: "",
    exitTime: "", returnTime: "", passDate: new Date().toISOString().slice(0, 10),
  };
}

const EMPTY = makeEmpty();

function StatusBadge({ status }: { status: string }) {
  const s = STATUSES[status] ?? { bg: "#f3f4f6", color: "#6b7280", label: status, Icon: Clock };
  return (
    <span style={{ background: s.bg, color: s.color, borderRadius: 20, padding: "2px 10px", fontSize: 11, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4 }}>
      <s.Icon size={11} /> {s.label}
    </span>
  );
}

function TypeBadge({ type }: { type: string }) {
  const color = TYPE_COLORS[type] ?? "#6b7280";
  return (
    <span style={{ background: color + "18", color, borderRadius: 20, padding: "2px 8px", fontSize: 10, fontWeight: 700 }}>
      {PASS_TYPES[type] ?? type}
    </span>
  );
}

function Field({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wide">{label}</p>
      <p className="text-sm font-medium text-slate-800 mt-0.5">{value || "—"}</p>
    </div>
  );
}

// ── Form Modal ────────────────────────────────────────────────────────────────
function GatePassForm({
  initial,
  onSave,
  onClose,
}: {
  initial: typeof EMPTY;
  onSave: (data: typeof EMPTY) => Promise<void>;
  onClose: () => void;
}) {
  const [form, setForm] = useState({ ...initial });
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  async function submit() {
    if (!form.studentName.trim()) { toast({ title: "Student name is required", variant: "destructive" }); return; }
    if (!form.passDate) { toast({ title: "Pass date is required", variant: "destructive" }); return; }
    setSaving(true);
    try { await onSave({ ...form, approvedBy: form.approvedBy?.trim() ? form.approvedBy.trim() : "Front Desk" }); }
    finally { setSaving(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b dark:border-gray-700">
          <h2 className="font-bold text-slate-800 text-base">Gate Pass</h2>
          <button onClick={onClose} className="text-gray-400 dark:text-gray-300 hover:text-gray-600 dark:text-gray-300 dark:text-gray-300"><X size={18} /></button>
        </div>

        <div className="p-5 space-y-4">
          {/* Student Search */}
          <div>
            <label className="text-xs font-semibold text-slate-600 mb-1 block">Student Name *</label>
            <StudentSearch
              value={form.studentName}
              onChange={v => set("studentName", v)}
              onSelect={s => setForm(f => ({
                ...f,
                studentName: `${s.firstName} ${s.lastName}`.trim(),
                admissionNo: s.admissionNo ?? f.admissionNo,
                classSection: [s.className, s.sectionName].filter(Boolean).join("-") || f.classSection,
                guardianName: s.guardianName ?? f.guardianName,
              }))}
            />
            {/* Auto-filled indicator */}
            {(form.admissionNo || form.classSection) && (
              <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                {form.admissionNo && (
                  <span className="text-[11px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full font-medium">
                    {form.admissionNo}
                  </span>
                )}
                {form.classSection && (
                  <span className="text-[11px] bg-purple-50 text-purple-600 px-2 py-0.5 rounded-full font-medium">
                    {form.classSection}
                  </span>
                )}
                {form.guardianName && (
                  <span className="text-[11px] bg-green-50 text-green-600 px-2 py-0.5 rounded-full font-medium">
                    👤 {form.guardianName}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Student Info (editable fallback) */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1 block">Admission No.</label>
              <Input className="h-9 text-sm" value={form.admissionNo ?? ""} onChange={e => set("admissionNo", e.target.value)} placeholder="ADM-001" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1 block">Class / Section</label>
              <Input className="h-9 text-sm" value={form.classSection ?? ""} onChange={e => set("classSection", e.target.value)} placeholder="Grade 5-A" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1 block">Guardian Name</label>
              <Input className="h-9 text-sm" value={form.guardianName ?? ""} onChange={e => set("guardianName", e.target.value)} placeholder="Parent / guardian" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1 block">Pass Date *</label>
              <Input className="h-9 text-sm" type="date" value={form.passDate} onChange={e => set("passDate", e.target.value)} />
            </div>
          </div>

          {/* Pass Type */}
          <div>
            <label className="text-xs font-semibold text-slate-600 mb-1 block">Pass Type</label>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(PASS_TYPES).map(([v, l]) => (
                <button key={v} onClick={() => set("passType", v)}
                  className="rounded-lg px-3 py-2 text-xs font-semibold text-left transition-all border"
                  style={{
                    background: form.passType === v ? TYPE_COLORS[v] + "18" : "transparent",
                    borderColor: form.passType === v ? TYPE_COLORS[v] : "#e5e7eb",
                    color: form.passType === v ? TYPE_COLORS[v] : "#6b7280",
                  }}>
                  {l}
                </button>
              ))}
            </div>
          </div>

          {/* Reason */}
          <div>
            <label className="text-xs font-semibold text-slate-600 mb-1 block">Reason for Leave</label>
            <textarea
              className="w-full border rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-100"
              rows={2}
              value={form.reason ?? ""}
              onChange={e => set("reason", e.target.value)}
              placeholder="Describe the reason…"
            />
          </div>

          {/* Departure Time + Approved By */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1 block">Departure Time</label>
              <Input className="h-9 text-sm" type="time" value={form.departureTime ?? ""} onChange={e => set("departureTime", e.target.value)} />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1 block">Approved By</label>
              <Input className="h-9 text-sm" value={form.approvedBy ?? ""} onChange={e => set("approvedBy", e.target.value)} placeholder="Front Desk" />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 px-5 py-4 border-t">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button className="bg-[#1e3a5f] text-white" onClick={submit} disabled={saving}>
            {saving ? "Saving…" : "Save Pass"}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Detail Modal ──────────────────────────────────────────────────────────────
function DetailModal({
  pass,
  onClose,
  onStatusChange,
}: {
  pass: GatePass;
  onClose: () => void;
  onStatusChange: (id: string, status: string) => Promise<void>;
}) {
  const [updating, setUpdating] = useState<string | null>(null);

  async function changeStatus(s: string) {
    setUpdating(s);
    await onStatusChange(pass.id, s);
    setUpdating(null);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b dark:border-gray-700">
          <div>
            <p className="font-black text-slate-800 text-base">{pass.passNumber ?? "Gate Pass"}</p>
            <p className="text-xs text-muted-foreground">{pass.passDate}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 dark:text-gray-300 hover:text-gray-600 dark:text-gray-300 dark:text-gray-300"><X size={18} /></button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            <StatusBadge status={pass.status} />
            <TypeBadge type={pass.passType} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Student" value={pass.studentName} />
            <Field label="Admission No." value={pass.admissionNo} />
            <Field label="Class / Section" value={pass.classSection} />
            <Field label="Guardian" value={pass.guardianName} />
            <Field label="Reason" value={pass.reason} />
            <Field label="Departure" value={pass.departureTime} />
            <Field label="Expected Return" value={pass.expectedReturnTime} />
            <Field label="Approved By" value={pass.approvedBy} />
            <Field label="Security Officer" value={pass.securityOfficer} />
            <Field label="Exit Time" value={pass.exitTime} />
            <Field label="Return Time" value={pass.returnTime} />
          </div>

          {pass.remarks && (
            <p className="text-xs text-muted-foreground border rounded-lg p-2">{pass.remarks}</p>
          )}

          {/* Quick status actions */}
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Update Status</p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(STATUSES).filter(([v]) => v !== pass.status).map(([v, { label, color }]) => (
                <Button key={v} size="sm" variant="outline"
                  className="h-7 text-[11px]"
                  style={{ color, borderColor: color + "44" }}
                  onClick={() => changeStatus(v)}
                  disabled={!!updating}
                >
                  {updating === v ? "…" : label}
                </Button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end px-5 py-4 border-t">
          <Button variant="outline" onClick={onClose}>Close</Button>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function GatePassesPage() {
  const { toast } = useToast();
  const { data: me } = useGetMe({ query: {} });
  const schoolName    = (me as any)?.activeSchoolName    ?? "School Name";
  const schoolAddress = (me as any)?.activeSchoolAddress ?? "";
  const schoolPhone   = (me as any)?.activeSchoolPhone   ?? "";
  const [passes, setPasses] = useState<GatePass[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusF, setStatusF] = useState("all");
  const [typeF, setTypeF] = useState("all");
  const [dateF, setDateF] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<GatePass | null>(null);
  const [detail, setDetail] = useState<GatePass | null>(null);

  async function load() {
    setLoading(true);
    try {
      const r = await fetch("/api/front-desk/gate-passes", { cache: "no-store" });
      if (!r.ok) { toast({ title: "Failed to load gate passes", variant: "destructive" }); return; }
      setPasses(await r.json());
    } catch { toast({ title: "Failed to load", variant: "destructive" }); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  async function save(data: typeof EMPTY) {
    const url = editing ? `/api/front-desk/gate-passes/${editing.id}` : "/api/front-desk/gate-passes";
    const method = editing ? "PATCH" : "POST";
    const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    if (!r.ok) { const e = await r.json(); toast({ title: e.error ?? "Failed", variant: "destructive" }); return; }
    toast({ title: editing ? "Pass updated" : "Gate pass created" });
    setShowForm(false); setEditing(null);
    await load();
  }

  async function remove(id: string) {
    if (!confirm("Delete this gate pass?")) return;
    await fetch(`/api/front-desk/gate-passes/${id}`, { method: "DELETE" });
    toast({ title: "Deleted" });
    setDetail(null);
    await load();
  }

  async function quickStatus(id: string, status: string) {
    await fetch(`/api/front-desk/gate-passes/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    toast({ title: `Status → ${STATUSES[status]?.label ?? status}` });
    await load();
    setDetail(p => p ? { ...p, status } : p);
  }

  function printGatePass(p: GatePass) {
    const statusLabel = STATUSES[p.status]?.label ?? p.status;
    const typeLabel = PASS_TYPES[p.passType as keyof typeof PASS_TYPES] ?? p.passType;
    const win = window.open("", "_blank", "width=794,height=1123");
    if (!win) return;

    const copyHtml = (copyLabel: string) => `
<div class="copy">
  <div class="letterhead">
    <div class="lh-left">
      <div class="sname">${schoolName}</div>
      ${schoolAddress ? `<div class="sinfo">📍 ${schoolAddress}</div>` : ""}
      ${schoolPhone   ? `<div class="sinfo">📞 ${schoolPhone}</div>`   : ""}
    </div>
    <div class="lh-right">
      <div class="copy-tag">${copyLabel}</div>
      <div class="pass-num">Gate Pass No: <strong>${p.passNumber ?? "—"}</strong></div>
      <div class="badges">
        <span class="badge type">${typeLabel}</span>
        <span class="badge status">${statusLabel}</span>
      </div>
    </div>
  </div>
  <div class="title-bar">STUDENT GATE PASS</div>
  <table class="info-table">
    <tbody>
      <tr>
        <td class="lbl">Student Name</td><td class="val">${p.studentName}</td>
        <td class="lbl">Admission No.</td><td class="val">${p.admissionNo ?? "—"}</td>
      </tr>
      <tr>
        <td class="lbl">Class / Section</td><td class="val">${p.classSection ?? "—"}</td>
        <td class="lbl">Guardian Name</td><td class="val">${p.guardianName ?? "—"}</td>
      </tr>
      <tr>
        <td class="lbl">Date</td><td class="val">${p.passDate}</td>
        <td class="lbl">Departure Time</td><td class="val">${p.departureTime ?? "—"}</td>
      </tr>
      <tr>
        <td class="lbl">Reason</td><td class="val" colspan="3" style="font-weight:400">${p.reason ?? "—"}</td>
      </tr>
      <tr>
        <td class="lbl">Approved By</td><td class="val">${p.approvedBy ?? "Front Desk"}</td>
        <td class="lbl">Security Officer</td><td class="val">${p.securityOfficer ?? "—"}</td>
      </tr>
      ${p.remarks ? `<tr><td class="lbl">Remarks</td><td class="val" colspan="3">${p.remarks}</td></tr>` : ""}
    </tbody>
  </table>
  <div class="spacer"></div>
  <div class="sig">
    <div class="sig-box"><div class="sig-line"></div><div class="sig-lbl">Class Teacher / Section Head</div></div>
    <div class="sig-box"><div class="sig-line"></div><div class="sig-lbl">Front Desk</div></div>
  </div>
</div>`;

    win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>Gate Pass — ${p.passNumber ?? p.id}</title>
  <style>
    @page { size: A4 portrait; margin: 8mm 10mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { height: 100%; }
    body {
      font-family: Arial, sans-serif;
      font-size: 11px;
      color: #111;
      background: #fff;
      display: flex;
      flex-direction: column;
      height: 100%;
    }

    .copy {
      flex: 1;
      display: flex;
      flex-direction: column;
      width: 100%;
      padding: 12px 14px 10px;
      border: 1.5px solid #1e3a5f;
      border-radius: 5px;
    }

    /* ── Letterhead ── */
    .letterhead {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #1e3a5f;
      padding-bottom: 8px;
      margin-bottom: 7px;
      gap: 12px;
    }
    .lh-left { flex: 1; }
    .sname { font-size: 18px; font-weight: 900; color: #1e3a5f; line-height: 1.1; }
    .sinfo { font-size: 9.5px; color: #555; margin-top: 3px; }

    .lh-right { text-align: right; flex-shrink: 0; }
    .copy-tag {
      font-size: 8.5px; font-weight: bold; text-transform: uppercase;
      letter-spacing: 1px; color: #fff; background: #1e3a5f;
      display: inline-block; padding: 2px 10px; border-radius: 3px; margin-bottom: 5px;
    }
    .pass-num { font-size: 10.5px; color: #333; margin-bottom: 4px; }
    .badges { display: flex; gap: 4px; justify-content: flex-end; }
    .badge { font-size: 9px; font-weight: bold; padding: 2px 8px; border-radius: 99px; }
    .badge.type   { background: #dbeafe; color: #1d4ed8; }
    .badge.status { background: #dcfce7; color: #15803d; }

    /* ── Title bar ── */
    .title-bar {
      text-align: center;
      font-size: 12px;
      font-weight: 900;
      letter-spacing: 2px;
      color: #1e3a5f;
      text-transform: uppercase;
      background: #f0f4f8;
      border-radius: 3px;
      padding: 4px 0;
      margin-bottom: 10px;
    }

    /* ── Info table ── */
    .info-table { width: 100%; border-collapse: collapse; }
    .info-table td { padding: 5px 7px; border: 1px solid #e0e0e0; vertical-align: top; }
    .lbl { font-size: 8.5px; color: #777; text-transform: uppercase; letter-spacing: 0.3px; width: 13%; background: #f8f8f8; font-weight: bold; white-space: nowrap; }
    .val { font-size: 11.5px; font-weight: 600; width: 37%; }

    /* ── Spacer pushes sig to bottom ── */
    .spacer { flex: 1; }

    /* ── Signatures ── */
    .sig { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-top: 14px; }
    .sig-box { display: flex; flex-direction: column; align-items: center; }
    .sig-line { border-top: 1px solid #999; height: 18px; width: 130px; }
    .sig-lbl { font-size: 9px; color: #666; text-align: center; margin-top: 3px; }

    /* ── Divider ── */
    .divider {
      text-align: center;
      flex-shrink: 0;
      padding: 4px 0;
      font-size: 8.5px;
      color: #aaa;
      letter-spacing: 3px;
      position: relative;
    }
    .divider::before {
      content: "";
      position: absolute;
      top: 50%; left: 0; right: 0;
      border-top: 1px dashed #ccc;
    }
    .divider span { background: #fff; padding: 0 10px; position: relative; }

    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  ${copyHtml("Security Guard Copy")}
  <div class="divider"><span>✂ &nbsp; Cut Here &nbsp; ✂</span></div>
  ${copyHtml("Class Teacher / Section Head Copy")}
  <script>window.onload = () => { window.print(); }</script>
</body>
</html>`);
    win.document.close();
  }

  const filtered = useMemo(() => passes.filter(p => {
    if (statusF !== "all" && p.status !== statusF) return false;
    if (typeF !== "all" && p.passType !== typeF) return false;
    if (dateF && p.passDate !== dateF) return false;
    if (search) {
      const q = search.toLowerCase();
      return p.studentName.toLowerCase().includes(q) ||
        (p.admissionNo ?? "").toLowerCase().includes(q) ||
        (p.classSection ?? "").toLowerCase().includes(q) ||
        (p.passNumber ?? "").toLowerCase().includes(q) ||
        (p.guardianName ?? "").toLowerCase().includes(q);
    }
    return true;
  }), [passes, statusF, typeF, dateF, search]);

  // Summary counts
  const today = new Date().toISOString().slice(0, 10);
  const todayPasses = passes.filter(p => p.passDate === today);
  const summary = [
    { label: "Today's Passes",      value: todayPasses.length,                               color: "#1e3a5f" },
    { label: "Pending Approval",    value: todayPasses.filter(p => p.status === "pending").length,  color: "#d97706" },
    { label: "Approved",            value: todayPasses.filter(p => p.status === "approved").length, color: "#059669" },
    { label: "Students Outside",    value: todayPasses.filter(p => p.status === "exited").length,   color: "#dc2626" },
    { label: "Returned",            value: todayPasses.filter(p => p.status === "returned").length, color: "#6b7280" },
  ];

  const formInitial = editing
    ? { studentName: editing.studentName, admissionNo: editing.admissionNo, classSection: editing.classSection, guardianName: editing.guardianName, passType: editing.passType, reason: editing.reason, departureTime: editing.departureTime, expectedReturnTime: editing.expectedReturnTime, remarks: editing.remarks, status: editing.status as typeof EMPTY["status"], approvedBy: editing.approvedBy, securityOfficer: editing.securityOfficer, exitTime: editing.exitTime, returnTime: editing.returnTime, passDate: editing.passDate }
    : makeEmpty();

  return (
    <div className="p-5 space-y-4">
      {/* Summary bar */}
      <div className="grid grid-cols-5 gap-3">
        {summary.map(s => (
          <div key={s.label} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm dark:shadow-gray-900/20 px-4 py-3 text-center">
            <p className="text-xl font-black" style={{ color: s.color }}>{s.value}</p>
            <p className="text-[10px] text-gray-400 dark:text-gray-300 font-medium leading-tight mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 justify-between">
        <div className="flex gap-2 flex-1 min-w-0 flex-wrap">
          <div className="relative min-w-[180px]">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-8 h-8 text-xs" placeholder="Search student, pass no…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Input className="h-8 text-xs w-36" type="date" value={dateF} onChange={e => setDateF(e.target.value)} />
          <select className="h-8 border rounded-lg px-2 text-xs focus:outline-none" value={statusF} onChange={e => setStatusF(e.target.value)}>
            <option value="all">All Status</option>
            {Object.entries(STATUSES).map(([v, { label }]) => <option key={v} value={v}>{label}</option>)}
          </select>
          <select className="h-8 border rounded-lg px-2 text-xs focus:outline-none" value={typeF} onChange={e => setTypeF(e.target.value)}>
            <option value="all">All Types</option>
            {Object.entries(PASS_TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          {(statusF !== "all" || typeF !== "all" || dateF || search) && (
            <Button size="sm" variant="ghost" className="h-8 text-xs text-red-500"
              onClick={() => { setStatusF("all"); setTypeF("all"); setDateF(""); setSearch(""); }}>
              <X size={12} className="mr-1" /> Clear
            </Button>
          )}
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={load}><RefreshCw size={13} /></Button>
          <Button size="sm" className="bg-[#1e3a5f] text-white" onClick={() => { setEditing(null); setShowForm(true); }}>
            <Plus size={13} className="mr-1" /> New Gate Pass
          </Button>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map(i => <div key={i} className="h-14 bg-gray-100 dark:bg-gray-700 rounded-xl animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-dashed border-gray-200 dark:border-gray-700 py-16 flex flex-col items-center gap-2 text-muted-foreground">
          <ClipboardList size={32} className="text-gray-300" />
          <p className="text-sm font-medium">No gate passes found</p>
          <p className="text-xs">Create a new gate pass to get started</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm dark:shadow-gray-900/20 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
                {["Pass No.", "Student", "Class", "Type", "Date", "Departure", "Status", "Actions"].map(h => (
                  <th key={h} className="px-3 py-2.5 text-left text-[11px] font-bold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(p => (
                <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/40 dark:bg-gray-700/50 transition-colors">
                  <td className="px-3 py-2.5">
                    <code className="text-xs bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded font-mono text-slate-700">{p.passNumber ?? "—"}</code>
                  </td>
                  <td className="px-3 py-2.5">
                    <p className="font-semibold text-xs text-slate-800">{p.studentName}</p>
                    {p.admissionNo && <p className="text-[10px] text-muted-foreground">{p.admissionNo}</p>}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-slate-600">{p.classSection ?? "—"}</td>
                  <td className="px-3 py-2.5"><TypeBadge type={p.passType} /></td>
                  <td className="px-3 py-2.5 text-xs text-slate-600">{p.passDate}</td>
                  <td className="px-3 py-2.5 text-xs text-slate-600">{p.departureTime ?? "—"}</td>
                  <td className="px-3 py-2.5"><StatusBadge status={p.status} /></td>
                  <td className="px-3 py-2.5">
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-blue-600"
                        onClick={() => setDetail(p)}>
                        <Filter size={12} />
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-slate-600"
                        title="Print gate pass"
                        onClick={() => printGatePass(p)}>
                        <Printer size={12} />
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0"
                        onClick={() => { setEditing(p); setShowForm(true); }}>
                        <Edit2 size={12} />
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-red-500"
                        onClick={() => remove(p.id)}>
                        <Trash2 size={12} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-4 py-2 border-t bg-gray-50 dark:bg-gray-700/50 text-[11px] text-muted-foreground">
            Showing {filtered.length} of {passes.length} passes
          </div>
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <GatePassForm
          initial={formInitial}
          onSave={save}
          onClose={() => { setShowForm(false); setEditing(null); }}
        />
      )}

      {/* Detail Modal */}
      {detail && (
        <DetailModal
          pass={detail}
          onClose={() => setDetail(null)}
          onStatusChange={quickStatus}
        />
      )}
    </div>
  );
}
