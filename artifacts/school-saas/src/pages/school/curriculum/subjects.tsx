import { useState, useEffect, useCallback } from "react";
import { BookOpen, Plus, Pencil, Trash2, UserPlus, X, Search, GraduationCap, ChevronUp, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

// ── Types ──────────────────────────────────────────────────────────────────────
interface TeacherAssignment {
  assignmentId: string;
  staffId: string;
  classId: string | null;
  role: string;
  name: string;
  designation: string;
}

interface Subject {
  id: string;
  name: string;
  code: string | null;
  classId: string | null;
  className: string | null;
  passingPercentage: number | null;
  sequence: number | null;
  teachers: TeacherAssignment[];
}

interface StaffMember {
  id: string;
  firstName: string;
  lastName: string;
  designation: string | null;
  role: string;
}

const ROLE_LABELS: Record<string, string> = {
  subject_teacher:     "Teacher",
  subject_coordinator: "Coordinator",
  co_teacher:          "Co-teacher",
};

const ROLE_COLORS: Record<string, string> = {
  subject_teacher:     "bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800",
  subject_coordinator: "bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800",
  co_teacher:          "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800",
};

const BASE = "/api/curriculum/subjects";

export default function SubjectsPage() {
  const { toast } = useToast();

  const [subjects, setSubjects]   = useState<Subject[]>([]);
  const [staff, setStaff]         = useState<StaffMember[]>([]);
  const [classes, setClasses]     = useState<{ id: string; name: string; sequence?: number | null }[]>([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]         = useState("");
  const [filterClassId, setFilterClassId] = useState("all");

  // ── Subject dialog ────────────────────────────────────────────────────────
  const [subjectDialog, setSubjectDialog] = useState(false);
  const [editing, setEditing]             = useState<Subject | null>(null);
  const [form, setForm]                   = useState({ name: "", code: "", classId: "", passingPercentage: "" });
  const [saving, setSaving]               = useState(false);

  // ── Assign teacher dialog ─────────────────────────────────────────────────
  const [assignDialog, setAssignDialog]   = useState(false);
  const [assignSubject, setAssignSubject] = useState<Subject | null>(null);
  const [assignForm, setAssignForm]       = useState({ staffId: "", role: "subject_teacher", classId: "" });
  const [assigning, setAssigning]         = useState(false);
  const [staffSearch, setStaffSearch]     = useState("");

  // ── Delete confirm ────────────────────────────────────────────────────────
  const [deleteTarget, setDeleteTarget]   = useState<Subject | null>(null);
  const [deleting, setDeleting]           = useState(false);

  // ── Fetch data ─────────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, stRes, cRes] = await Promise.all([
        fetch(BASE),
        fetch("/api/staff"),
        fetch("/api/classes"),
      ]);
      if (sRes.ok)  setSubjects(await sRes.json());
      if (stRes.ok) setStaff(await stRes.json());
      if (cRes.ok)  setClasses(await cRes.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Subject CRUD ───────────────────────────────────────────────────────────
  const openCreate = () => { setEditing(null); setForm({ name: "", code: "", classId: "", passingPercentage: "" }); setSubjectDialog(true); };
  const openEdit   = (s: Subject) => { setEditing(s); setForm({ name: s.name, code: s.code ?? "", classId: s.classId ?? "", passingPercentage: s.passingPercentage != null ? String(s.passingPercentage) : "" }); setSubjectDialog(true); };

  const handleSaveSubject = async () => {
    if (!form.name.trim()) { toast({ title: "Name is required", variant: "destructive" }); return; }
    setSaving(true);
    try {
      const method = editing ? "PUT" : "POST";
      const url    = editing ? `${BASE}/${editing.id}` : BASE;
      const res    = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          code: form.code || undefined,
          classId: form.classId || null,
          passingPercentage: form.passingPercentage ? Number(form.passingPercentage) : null,
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      toast({ title: editing ? "Subject updated" : "Subject created" });
      setSubjectDialog(false);
      load();
    } catch {
      toast({ title: "Failed to save subject", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await fetch(`${BASE}/${deleteTarget.id}`, { method: "DELETE" });
      toast({ title: "Subject deleted" });
      setDeleteTarget(null);
      load();
    } catch {
      toast({ title: "Failed to delete subject", variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  };

  // ── Teacher assignment ─────────────────────────────────────────────────────
  const openAssign = (s: Subject) => {
    setAssignSubject(s);
    setAssignForm({ staffId: "", role: "subject_teacher", classId: "" });
    setStaffSearch("");
    setAssignDialog(true);
  };

  const handleAssign = async () => {
    if (!assignSubject || !assignForm.staffId) {
      toast({ title: "Please select a teacher", variant: "destructive" });
      return;
    }
    setAssigning(true);
    try {
      const res = await fetch(`${BASE}/${assignSubject.id}/teachers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          staffId: assignForm.staffId,
          role:    assignForm.role,
          classId: assignForm.classId || null,
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      toast({ title: "Teacher assigned" });
      setAssignDialog(false);
      load();
    } catch {
      toast({ title: "Failed to assign teacher", variant: "destructive" });
    } finally {
      setAssigning(false);
    }
  };

  const handleRemoveTeacher = async (subjectId: string, assignmentId: string) => {
    try {
      await fetch(`${BASE}/${subjectId}/teachers/${assignmentId}`, { method: "DELETE" });
      toast({ title: "Teacher removed" });
      load();
    } catch {
      toast({ title: "Failed to remove teacher", variant: "destructive" });
    }
  };

  // ── Sequence reorder ────────────────────────────────────────────────────────
  const moveSubject = async (id: string, direction: "up" | "down") => {
    const list = [...subjects];
    const idx  = list.findIndex(s => s.id === id);
    if (idx < 0) return;
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= list.length) return;

    // Assign sequences 1-based if not yet set
    const withSeq = list.map((s, i) => ({ ...s, sequence: s.sequence ?? i + 1 }));
    const a = withSeq[idx];
    const b = withSeq[swapIdx];
    [withSeq[idx], withSeq[swapIdx]] = [{ ...b, sequence: a.sequence }, { ...a, sequence: b.sequence }];

    setSubjects(withSeq);

    try {
      await fetch(`${BASE}/sequence`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: [{ id: a.id, sequence: b.sequence }, { id: b.id, sequence: a.sequence }] }),
      });
    } catch {
      toast({ title: "Failed to save order", variant: "destructive" });
      load();
    }
  };

  // ── Derived data ───────────────────────────────────────────────────────────
  const filtered = subjects
    .filter(s => {
      const matchSearch = !search || s.name.toLowerCase().includes(search.toLowerCase()) || (s.code ?? "").toLowerCase().includes(search.toLowerCase());
      const matchClass  = filterClassId === "all" || s.classId === filterClassId;
      return matchSearch && matchClass;
    });

  const teacherOptions = staff.filter(s => s.role === "teacher" || s.role === "admin");

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <BookOpen size={20} className="text-indigo-500" />
            Subjects
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-300 mt-0.5">Manage subjects and assign teachers</p>
        </div>
        <Button onClick={openCreate} className="bg-indigo-600 hover:bg-indigo-700 gap-1.5">
          <Plus size={15} /> Add Subject
        </Button>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: "Total Subjects",       value: subjects.length,                                      color: "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-300 border-indigo-100 dark:border-indigo-800" },
          { label: "With Teachers",        value: subjects.filter(s => s.teachers.length > 0).length,   color: "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border-emerald-100 dark:border-emerald-800" },
          { label: "Unassigned Subjects",  value: subjects.filter(s => s.teachers.length === 0).length, color: "bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border-amber-100 dark:border-amber-800" },
        ].map(stat => (
          <div key={stat.label} className={`rounded-xl border px-4 py-3 ${stat.color}`}>
            <p className="text-2xl font-bold">{stat.value}</p>
            <p className="text-xs font-medium opacity-80 mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Search + Class filter */}
      <div className="flex flex-wrap gap-3 mb-4">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-300" />
          <Input
            className="pl-8 h-9 text-sm"
            placeholder="Search subjects…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <Select value={filterClassId} onValueChange={setFilterClassId}>
          <SelectTrigger className="h-9 text-sm w-[180px]">
            <SelectValue placeholder="All Classes" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Classes</SelectItem>
            {[...classes]
              .sort((a, b) => {
                const sa = a.sequence ?? 9999;
                const sb = b.sequence ?? 9999;
                if (sa !== sb) return sa - sb;
                return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });
              })
              .map(c => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
          </SelectContent>
        </Select>
        {filterClassId !== "all" && (
          <button
            onClick={() => setFilterClassId("all")}
            className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-300 hover:text-gray-700 dark:text-gray-300 px-2 py-1 rounded-md border hover:bg-gray-50 dark:hover:bg-gray-700/40 dark:bg-gray-700/50"
          >
            <X size={12} /> Clear
          </button>
        )}
      </div>

      {/* Subjects list */}
      {loading ? (
        <div className="flex items-center justify-center h-40 text-gray-400 dark:text-gray-300 text-sm">Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-48 text-gray-400 dark:text-gray-300">
          <GraduationCap size={40} className="opacity-30 mb-3" />
          <p className="font-medium">{search || filterClassId !== "all" ? "No subjects match your filters" : "No subjects yet"}</p>
          {!search && filterClassId === "all" && <p className="text-xs mt-1">Click "Add Subject" to create the first one</p>}
        </div>
      ) : (
        <div className="rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden bg-white dark:bg-gray-800 shadow-sm dark:shadow-gray-900/20">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b dark:border-gray-700 border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wide">#</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wide">Subject Name</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wide w-28">Code</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wide">Class</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wide w-24">Pass %</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wide">Assigned Teachers</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wide w-32">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((subj, idx) => (
                <tr key={subj.id} className="border-b dark:border-gray-700 border-gray-50 hover:bg-gray-50 dark:hover:bg-gray-700/40 dark:bg-gray-700/50/50 transition-colors">
                  <td className="px-4 py-3 text-gray-400 dark:text-gray-300 text-xs">{idx + 1}</td>
                  <td className="px-4 py-3">
                    <span className="font-medium text-gray-900 dark:text-white">{subj.name}</span>
                  </td>
                  <td className="px-4 py-3">
                    {subj.code ? (
                      <span className="inline-block bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs font-mono px-2 py-0.5 rounded">
                        {subj.code}
                      </span>
                    ) : (
                      <span className="text-gray-300 text-xs">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {subj.className
                      ? <span className="inline-block bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-800 text-xs font-medium px-2 py-0.5 rounded-full">{subj.className}</span>
                      : <span className="text-gray-300 text-xs">All</span>}
                  </td>
                  <td className="px-4 py-3">
                    {subj.passingPercentage != null
                      ? <span className="font-semibold text-emerald-600 text-sm">{subj.passingPercentage}%</span>
                      : <span className="text-gray-300 text-xs">—</span>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {subj.teachers.length === 0 ? (
                        <span className="text-xs text-gray-400 dark:text-gray-300 italic">No teachers assigned</span>
                      ) : (
                        subj.teachers.map(t => (
                          <span
                            key={t.assignmentId}
                            className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full border ${ROLE_COLORS[t.role] ?? "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700"}`}
                          >
                            <span>{t.name}</span>
                            <span className="opacity-60">·</span>
                            <span className="opacity-70 text-[10px]">{ROLE_LABELS[t.role] ?? t.role}</span>
                            <button
                              onClick={() => handleRemoveTeacher(subj.id, t.assignmentId)}
                              className="ml-0.5 opacity-50 hover:opacity-100 transition-opacity"
                              title="Remove assignment"
                            >
                              <X size={10} />
                            </button>
                          </span>
                        ))
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost" size="icon"
                        className="h-7 w-7 text-gray-300 dark:text-gray-500 hover:text-gray-600 hover:bg-gray-100"
                        title="Move Up"
                        disabled={idx === 0}
                        onClick={() => moveSubject(subj.id, "up")}
                      >
                        <ChevronUp size={13} />
                      </Button>
                      <Button
                        variant="ghost" size="icon"
                        className="h-7 w-7 text-gray-300 dark:text-gray-500 hover:text-gray-600 hover:bg-gray-100"
                        title="Move Down"
                        disabled={idx === filtered.length - 1}
                        onClick={() => moveSubject(subj.id, "down")}
                      >
                        <ChevronDown size={13} />
                      </Button>
                      <Button
                        variant="ghost" size="icon"
                        className="h-7 w-7 text-violet-500 hover:text-violet-700 hover:bg-violet-50"
                        title="Assign Teacher"
                        onClick={() => openAssign(subj)}
                      >
                        <UserPlus size={13} />
                      </Button>
                      <Button
                        variant="ghost" size="icon"
                        className="h-7 w-7 text-gray-400 dark:text-gray-300 hover:text-indigo-600 hover:bg-indigo-50"
                        title="Edit Subject"
                        onClick={() => openEdit(subj)}
                      >
                        <Pencil size={13} />
                      </Button>
                      <Button
                        variant="ghost" size="icon"
                        className="h-7 w-7 text-gray-400 dark:text-gray-300 hover:text-red-600 hover:bg-red-50"
                        title="Delete Subject"
                        onClick={() => setDeleteTarget(subj)}
                      >
                        <Trash2 size={13} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Add / Edit Subject Dialog ─────────────────────────────────────── */}
      <Dialog open={subjectDialog} onOpenChange={setSubjectDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BookOpen size={16} className="text-indigo-500" />
              {editing ? "Edit Subject" : "Add New Subject"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label className="text-xs text-red-500">Subject Name *</Label>
              <Input
                className="mt-1"
                placeholder="e.g. Mathematics"
                value={form.name}
                onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div>
              <Label className="text-xs">Subject Code</Label>
              <Input
                className="mt-1 font-mono"
                placeholder="e.g. MATH-01"
                value={form.code}
                onChange={e => setForm(p => ({ ...p, code: e.target.value }))}
              />
              <p className="text-xs text-gray-400 dark:text-gray-300 mt-1">Optional short identifier used in reports and timetables</p>
            </div>
            <div>
              <Label className="text-xs">Class</Label>
              <Select value={form.classId || "none"} onValueChange={v => setForm(p => ({ ...p, classId: v === "none" ? "" : v }))}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select class (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">All classes (not class-specific)</SelectItem>
                  {classes.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Passing Percentage (%)</Label>
              <Input
                className="mt-1"
                type="number"
                min={0}
                max={100}
                placeholder="e.g. 40"
                value={form.passingPercentage}
                onChange={e => setForm(p => ({ ...p, passingPercentage: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSubjectDialog(false)}>Cancel</Button>
            <Button
              onClick={handleSaveSubject}
              disabled={saving}
              className="bg-indigo-600 hover:bg-indigo-700"
            >
              {saving ? "Saving…" : editing ? "Update" : "Create Subject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Assign Teacher Dialog ─────────────────────────────────────────── */}
      <Dialog open={assignDialog} onOpenChange={setAssignDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus size={16} className="text-violet-500" />
              Assign Teacher
              {assignSubject && (
                <span className="ml-1 text-sm font-normal text-gray-500 dark:text-gray-300">— {assignSubject.name}</span>
              )}
            </DialogTitle>
          </DialogHeader>

          {/* Current assignments */}
          {assignSubject && assignSubject.teachers.length > 0 && (
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 mb-1">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-300 mb-2">Currently Assigned</p>
              <div className="flex flex-wrap gap-1.5">
                {assignSubject.teachers.map(t => (
                  <span
                    key={t.assignmentId}
                    className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full border ${ROLE_COLORS[t.role] ?? "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700"}`}
                  >
                    {t.name}
                    <span className="opacity-60">·</span>
                    <span className="opacity-70 text-[10px]">{ROLE_LABELS[t.role] ?? t.role}</span>
                    <button
                      onClick={() => {
                        handleRemoveTeacher(assignSubject.id, t.assignmentId);
                        setAssignSubject(prev => prev ? {
                          ...prev,
                          teachers: prev.teachers.filter(x => x.assignmentId !== t.assignmentId),
                        } : prev);
                      }}
                      className="ml-0.5 opacity-50 hover:opacity-100"
                    >
                      <X size={10} />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-4 py-1">
            <div>
              <Label className="text-xs text-red-500">Select Teacher *</Label>
              {/* Selected display */}
              {assignForm.staffId && (() => {
                const sel = teacherOptions.find(s => s.id === assignForm.staffId);
                return sel ? (
                  <div className="mt-1 flex items-center justify-between px-3 py-2 rounded-md border border-violet-300 bg-violet-50 text-sm">
                    <span className="font-medium text-violet-800">{sel.firstName} {sel.lastName}{sel.designation ? <span className="text-violet-400 ml-1">· {sel.designation}</span> : null}</span>
                    <button onClick={() => { setAssignForm(p => ({ ...p, staffId: "" })); setStaffSearch(""); }} className="text-violet-400 hover:text-violet-600"><X size={14} /></button>
                  </div>
                ) : null;
              })()}
              {/* Search input */}
              {!assignForm.staffId && (
                <div className="mt-1">
                  <div className="relative">
                    <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-300" />
                    <Input
                      className="pl-8 h-9 text-sm"
                      placeholder="Search staff…"
                      value={staffSearch}
                      onChange={e => setStaffSearch(e.target.value)}
                      autoFocus
                    />
                  </div>
                  <div className="mt-1 max-h-48 overflow-y-auto border rounded-md divide-y bg-white dark:bg-gray-800 shadow-sm dark:shadow-gray-900/20">
                    {teacherOptions
                      .filter(s => !staffSearch || `${s.firstName} ${s.lastName} ${s.designation ?? ""}`.toLowerCase().includes(staffSearch.toLowerCase()))
                      .map(s => (
                        <button
                          key={s.id}
                          className="w-full text-left px-3 py-2 text-sm hover:bg-violet-50 flex items-center justify-between"
                          onClick={() => { setAssignForm(p => ({ ...p, staffId: s.id })); setStaffSearch(""); }}
                        >
                          <span>{s.firstName} {s.lastName}</span>
                          {s.designation && <span className="text-xs text-gray-400 dark:text-gray-300">{s.designation}</span>}
                        </button>
                      ))}
                    {teacherOptions.filter(s => !staffSearch || `${s.firstName} ${s.lastName} ${s.designation ?? ""}`.toLowerCase().includes(staffSearch.toLowerCase())).length === 0 && (
                      <div className="px-3 py-4 text-sm text-gray-400 dark:text-gray-300 text-center">No staff match "{staffSearch}"</div>
                    )}
                  </div>
                </div>
              )}
            </div>
            <div>
              <Label className="text-xs">Role</Label>
              <Select value={assignForm.role} onValueChange={v => setAssignForm(p => ({ ...p, role: v }))}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="subject_teacher">Subject Teacher</SelectItem>
                  <SelectItem value="subject_coordinator">Subject Coordinator</SelectItem>
                  <SelectItem value="co_teacher">Co-teacher</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignDialog(false)}>Cancel</Button>
            <Button
              onClick={handleAssign}
              disabled={assigning || !assignForm.staffId}
              className="bg-violet-600 hover:bg-violet-700"
            >
              {assigning ? "Assigning…" : "Assign Teacher"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirm Dialog ─────────────────────────────────────────── */}
      <AlertDialog open={!!deleteTarget} onOpenChange={open => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Subject?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete <strong>{deleteTarget?.name}</strong> and remove all teacher
              assignments for it. Curriculum maps and lesson plans referencing this subject will not
              be deleted but will lose the subject link.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
