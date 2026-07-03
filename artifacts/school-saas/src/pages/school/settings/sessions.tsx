import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useSession, type Session } from "@/contexts/session-context";
import {
  CalendarClock, Plus, RefreshCw, CheckCircle2, Archive,
  Pencil, Trash2, ToggleRight, Eye, X,
  Users, CalendarDays, Receipt, BookOpen, ChevronRight,
} from "lucide-react";

function formatDate(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

const EMPTY_FORM = { name: "", startDate: "", endDate: "", status: "active" as "active" | "closed", setAsCurrent: false };

type SessionStats = {
  session: Session;
  year: string;
  terms: Array<{ id: string; name: string; startDate: string | null; endDate: string | null; isCurrent: boolean }>;
  stats: { students: number; attendance: number; invoices: number };
};

function SessionDetailPanel({ sessionId, onClose }: { sessionId: string; onClose: () => void }) {
  const [data, setData] = useState<SessionStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/sessions/${sessionId}/stats`)
      .then(r => r.ok ? r.json() : null)
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [sessionId]);

  return (
    <div className="border border-blue-200 bg-blue-50/60 rounded-xl p-5 space-y-4 relative">
      <button
        onClick={onClose}
        className="absolute top-3 right-3 h-6 w-6 flex items-center justify-center rounded-full bg-blue-100 text-blue-600 hover:bg-blue-200 transition-all"
      >
        <X size={13} />
      </button>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-6 w-48 rounded" />
          <Skeleton className="h-20 rounded-lg" />
          <Skeleton className="h-24 rounded-lg" />
        </div>
      ) : !data ? (
        <p className="text-sm text-gray-500">Failed to load session details.</p>
      ) : (
        <>
          <div className="flex items-center gap-2">
            <CalendarClock size={16} className="text-blue-600" />
            <h3 className="text-sm font-bold text-blue-800">
              Session Detail — {data.session.name}
            </h3>
            <span className="text-[10px] bg-blue-200 text-blue-700 px-2 py-0.5 rounded font-semibold uppercase">
              {data.year}
            </span>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { icon: Users,        label: "Active Students",    val: data.stats.students,   color: "text-emerald-600", bg: "bg-emerald-50 border-emerald-200" },
              { icon: CalendarDays, label: "Attendance Records", val: data.stats.attendance, color: "text-violet-600",  bg: "bg-violet-50 border-violet-200"  },
              { icon: Receipt,      label: "Fee Invoices",       val: data.stats.invoices,   color: "text-amber-600",   bg: "bg-amber-50 border-amber-200"    },
            ].map(k => (
              <div key={k.label} className={`flex items-center gap-3 border rounded-lg px-3 py-2.5 ${k.bg}`}>
                <k.icon size={18} className={k.color} />
                <div>
                  <p className={`text-lg font-black leading-none ${k.color}`}>{k.val}</p>
                  <p className="text-[10px] text-gray-500 font-medium mt-0.5">{k.label}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Session dates */}
          <div className="flex items-center gap-6 text-xs text-gray-600">
            <span><span className="font-semibold text-gray-700">Start:</span> {formatDate(data.session.startDate)}</span>
            <ChevronRight size={12} className="text-gray-300" />
            <span><span className="font-semibold text-gray-700">End:</span> {formatDate(data.session.endDate)}</span>
            <span className={`ml-auto px-2 py-0.5 rounded text-[10px] font-bold ${data.session.status === "active" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
              {data.session.status === "active" ? "Active" : "Closed"}
            </span>
          </div>

          {/* Terms */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <BookOpen size={13} className="text-blue-600" />
              <span className="text-xs font-bold text-blue-700 uppercase tracking-wide">
                Terms ({data.terms.length})
              </span>
            </div>
            {data.terms.length === 0 ? (
              <p className="text-xs text-gray-400 italic">No terms found for this session year.</p>
            ) : (
              <div className="space-y-1.5">
                {data.terms.map(t => (
                  <div key={t.id} className="flex items-center gap-3 bg-white border border-gray-200 rounded-lg px-3 py-2">
                    <div className={`w-2 h-2 rounded-full shrink-0 ${t.isCurrent ? "bg-green-500" : "bg-gray-300"}`} />
                    <span className="text-sm font-semibold text-gray-800">{t.name}</span>
                    {t.isCurrent && <span className="text-[10px] bg-green-100 text-green-700 px-1.5 py-0.5 rounded font-semibold">Current</span>}
                    <span className="ml-auto text-xs text-gray-500">
                      {formatDate(t.startDate)} — {formatDate(t.endDate)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default function SessionsPage() {
  const { sessions, currentSession, selectedSession, isLoading, refreshSessions, switchSession } = useSession();
  const { toast } = useToast();

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

  function openAdd() {
    setForm({ ...EMPTY_FORM });
    setEditingId(null);
    setFormOpen(true);
  }

  function openEdit(s: Session) {
    setForm({
      name: s.name,
      startDate: s.startDate ?? "",
      endDate: s.endDate ?? "",
      status: s.status,
      setAsCurrent: s.isCurrent,
    });
    setEditingId(s.id);
    setFormOpen(true);
  }

  function handleView(s: Session) {
    switchSession(s);
    setDetailId(prev => prev === s.id ? null : s.id);
  }

  async function handleSave() {
    if (!form.name.trim()) { toast({ title: "Session name is required", variant: "destructive" }); return; }
    setSaving(true);
    try {
      if (editingId) {
        const res = await fetch(`/api/sessions/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: form.name, startDate: form.startDate || null, endDate: form.endDate || null, status: form.status }),
        });
        if (!res.ok) throw new Error();
        toast({ title: "Session updated" });
      } else {
        const res = await fetch("/api/sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: form.name, startDate: form.startDate || null, endDate: form.endDate || null, status: form.status, setAsCurrent: form.setAsCurrent }),
        });
        if (!res.ok) throw new Error();
        toast({ title: "Session created" });
      }
      await refreshSessions();
      setFormOpen(false);
    } catch {
      toast({ title: "Failed to save session", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  async function handleSetCurrent(sessionId: string) {
    try {
      const res = await fetch(`/api/sessions/${sessionId}/set-current`, { method: "POST" });
      if (!res.ok) throw new Error();
      await refreshSessions();
      toast({ title: "Active session updated" });
    } catch {
      toast({ title: "Failed to switch session", variant: "destructive" });
    }
  }

  async function handleArchive(sessionId: string) {
    try {
      const res = await fetch(`/api/sessions/${sessionId}/archive`, { method: "POST" });
      if (!res.ok) throw new Error();
      await refreshSessions();
      toast({ title: "Session archived" });
    } catch {
      toast({ title: "Failed to archive session", variant: "destructive" });
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    try {
      await fetch(`/api/sessions/${deleteId}`, { method: "DELETE" });
      await refreshSessions();
      if (detailId === deleteId) setDetailId(null);
      toast({ title: "Session deleted" });
    } catch {
      toast({ title: "Failed to delete session", variant: "destructive" });
    } finally {
      setDeleteId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <CalendarClock size={20} className="text-blue-600" /> Session Management
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-300 mt-0.5">Create and switch academic sessions. Click <strong>View</strong> to see session details and terms.</p>
        </div>
        <Button onClick={openAdd} className="bg-blue-600 hover:bg-blue-700 text-white gap-2">
          <Plus size={15} /> New Session
        </Button>
      </div>

      {/* Current session banner */}
      {currentSession && (
        <div className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-lg px-4 py-3">
          <CheckCircle2 size={18} className="text-green-600 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-green-800">Active Session: {currentSession.name}</p>
            <p className="text-xs text-green-600">
              {formatDate(currentSession.startDate)} — {formatDate(currentSession.endDate)}
            </p>
          </div>
          {selectedSession && selectedSession.id !== currentSession.id && (
            <div className="flex items-center gap-2 bg-amber-100 border border-amber-200 rounded px-3 py-1.5">
              <Eye size={13} className="text-amber-700" />
              <span className="text-xs font-semibold text-amber-800">Viewing: {selectedSession.name}</span>
            </div>
          )}
        </div>
      )}

      {/* Sessions table */}
      {isLoading ? (
        <Skeleton className="h-48 rounded-lg" />
      ) : (
        <div className="space-y-2">
          <div className="rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#1e2a4a] text-white">
                  <th className="px-4 py-3 text-left font-semibold">Session</th>
                  <th className="px-4 py-3 text-left font-semibold">Start Date</th>
                  <th className="px-4 py-3 text-left font-semibold">End Date</th>
                  <th className="px-4 py-3 text-center font-semibold">Status</th>
                  <th className="px-4 py-3 text-center font-semibold">Current</th>
                  <th className="px-4 py-3 text-left font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sessions.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-gray-400 dark:text-gray-300">
                      <CalendarClock size={32} className="mx-auto mb-2 opacity-30" />
                      <p className="text-sm font-medium">No sessions yet</p>
                      <p className="text-xs mt-1">Create your first academic session to get started.</p>
                    </td>
                  </tr>
                )}
                {sessions.map((s, idx) => {
                  const isViewing = detailId === s.id;
                  return (
                    <tr key={s.id} className={`${idx % 2 === 0 ? "bg-white dark:bg-gray-800" : "bg-gray-50 dark:bg-gray-700/50"} ${isViewing ? "ring-2 ring-inset ring-blue-300" : ""}`}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-gray-800 dark:text-gray-200">{s.name}</span>
                          {isViewing && (
                            <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-semibold">Viewing</span>
                          )}
                          {s.isCurrent && (
                            <span className="text-[10px] bg-green-100 text-green-700 px-1.5 py-0.5 rounded font-semibold">Active</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{formatDate(s.startDate)}</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{formatDate(s.endDate)}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
                          s.status === "active" ? "bg-green-100 text-green-700" : "bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300"
                        }`}>
                          {s.status === "active" ? "Active" : "Closed"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {s.isCurrent ? (
                          <CheckCircle2 size={18} className="text-green-500 mx-auto" />
                        ) : (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          {/* View / Details */}
                          <button
                            title="View session details"
                            onClick={() => handleView(s)}
                            className={`h-7 px-2.5 flex items-center gap-1 text-xs rounded-lg transition-all font-medium ${
                              isViewing
                                ? "bg-blue-600 text-white"
                                : "bg-blue-100 text-blue-700 hover:bg-blue-200"
                            }`}
                          >
                            <Eye size={12} /> {isViewing ? "Hide" : "View"}
                          </button>
                          {/* Set as current */}
                          {!s.isCurrent && (
                            <button
                              title="Set as active session"
                              onClick={() => handleSetCurrent(s.id)}
                              className="h-7 px-2.5 flex items-center gap-1 text-xs rounded-lg bg-green-100 text-green-700 hover:bg-green-200 transition-all font-medium"
                            >
                              <ToggleRight size={12} /> Set Active
                            </button>
                          )}
                          {/* Edit */}
                          <button
                            title="Edit"
                            onClick={() => openEdit(s)}
                            className="h-7 w-7 flex items-center justify-center rounded-lg bg-amber-100 text-amber-600 hover:bg-amber-200 transition-all"
                          >
                            <Pencil size={13} />
                          </button>
                          {/* Archive */}
                          {s.status === "active" && !s.isCurrent && (
                            <button
                              title="Archive"
                              onClick={() => handleArchive(s.id)}
                              className="h-7 w-7 flex items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300 hover:bg-gray-200 transition-all"
                            >
                              <Archive size={13} />
                            </button>
                          )}
                          {/* Delete */}
                          {!s.isCurrent && (
                            <button
                              title="Delete"
                              onClick={() => setDeleteId(s.id)}
                              className="h-7 w-7 flex items-center justify-center rounded-lg bg-red-100 text-red-500 hover:bg-red-200 transition-all"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Detail panel — shown below table when a session is being viewed */}
          {detailId && (
            <SessionDetailPanel
              sessionId={detailId}
              onClose={() => setDetailId(null)}
            />
          )}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={(o) => !o && setFormOpen(false)}>
        <DialogContent className="sm:max-w-md p-0 overflow-hidden">
          <DialogHeader className="bg-blue-600 px-6 py-4">
            <DialogTitle className="text-white font-semibold flex items-center gap-2">
              <CalendarClock size={16} /> {editingId ? "Edit Session" : "New Session"}
            </DialogTitle>
          </DialogHeader>
          <div className="p-6 space-y-4">
            <div>
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1 block">Session Name *</label>
              <Input
                placeholder="e.g. 2026-27"
                value={form.name}
                onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                className="bg-white dark:bg-gray-800"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1 block">Start Date</label>
                <Input type="date" value={form.startDate} onChange={e => setForm(p => ({ ...p, startDate: e.target.value }))} className="bg-white dark:bg-gray-800" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1 block">End Date</label>
                <Input type="date" value={form.endDate} onChange={e => setForm(p => ({ ...p, endDate: e.target.value }))} className="bg-white dark:bg-gray-800" />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1 block">Session Status</label>
              <Select value={form.status} onValueChange={v => setForm(p => ({ ...p, status: v as "active" | "closed" }))}>
                <SelectTrigger className="bg-white dark:bg-gray-800">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {!editingId && (
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.setAsCurrent}
                  onChange={e => setForm(p => ({ ...p, setAsCurrent: e.target.checked }))}
                  className="rounded"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">Set as Active Session</span>
              </label>
            )}
            <div className="flex justify-end gap-3 pt-1">
              <Button variant="outline" onClick={() => setFormOpen(false)}>Cancel</Button>
              <Button onClick={handleSave} disabled={saving} className="bg-blue-600 hover:bg-blue-700 text-white">
                {saving ? "Saving…" : editingId ? "Update" : "Create Session"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <Dialog open={!!deleteId} onOpenChange={o => !o && setDeleteId(null)}>
        <DialogContent className="sm:max-w-sm p-0 overflow-hidden">
          <DialogHeader className="bg-red-500 px-6 py-4">
            <DialogTitle className="text-white font-semibold">Delete Session</DialogTitle>
          </DialogHeader>
          <div className="p-6 space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-300">Are you sure you want to delete this session? This cannot be undone.</p>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
              <Button onClick={handleDelete} className="bg-red-500 hover:bg-red-600 text-white">Delete</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
