import { useState, useMemo } from "react";
import {
  useListSections,
  useCreateSection,
  useUpdateSection,
  useDeleteSection,
  useListClasses,
  useListStaff,
  getListSectionsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Plus, Search, Pencil, Trash2, X, MoreVertical, ChevronDown, ArrowUp, ArrowDown, GripVertical } from "lucide-react";

interface SectionFormData {
  classId: string;
  name: string;
  displayOrder: string;
  inchargeId: string;
}

const EMPTY_FORM: SectionFormData = {
  classId: "none",
  name: "",
  displayOrder: "1",
  inchargeId: "none",
};

export default function SectionsPage() {
  const queryClient = useQueryClient();

  const { data: sections, isLoading } = useListSections(undefined, {
    query: { queryKey: getListSectionsQueryKey() },
  });
  const { data: classes } = useListClasses();
  const { data: staffList } = useListStaff();

  const createSection = useCreateSection();
  const updateSection = useUpdateSection();
  const deleteSection = useDeleteSection();

  const [classFilter, setClassFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<SectionFormData>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [inchargeSearch, setInchargeSearch] = useState("");
  const [seqDialogOpen, setSeqDialogOpen] = useState(false);
  const [seqList, setSeqList] = useState<{ id: string; name: string; className: string | null }[]>([]);
  const [savingSeq, setSavingSeq] = useState(false);
  const [seqError, setSeqError] = useState<string | null>(null);
  const [seqClassFilter, setSeqClassFilter] = useState("all");

  const classOrder = useMemo(() => {
    const map = new Map<string, number>();
    (classes ?? []).forEach((c, i) => map.set(c.id, i));
    return map;
  }, [classes]);

  const sorted = useMemo(() => {
    if (!sections) return [];
    return [...sections].sort((a, b) => {
      if (a.displayOrder !== b.displayOrder) return a.displayOrder - b.displayOrder;
      const ca = a.className ?? "\uFFFF";
      const cb = b.className ?? "\uFFFF";
      const classComp = ca.localeCompare(cb, undefined, { numeric: true, sensitivity: "base" });
      if (classComp !== 0) return classComp;
      return a.name.localeCompare(b.name);
    });
  }, [sections]);

  const filtered = useMemo(() => {
    let result = sorted;
    if (classFilter !== "all") result = result.filter((s) => s.classId === classFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          (s.className ?? "").toLowerCase().includes(q) ||
          (s.inchargeName ?? "").toLowerCase().includes(q),
      );
    }
    return result;
  }, [sorted, classFilter, search]);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setInchargeSearch("");
    setDialogOpen(true);
  }

  function openEdit(s: (typeof filtered)[0]) {
    setEditingId(s.id);
    setForm({
      classId: s.classId ?? "none",
      name: s.name,
      displayOrder: String(s.displayOrder ?? 1),
      inchargeId: s.inchargeId ?? "none",
    });
    setInchargeSearch("");
    setDialogOpen(true);
  }

  async function handleSave() {
    if (!form.name.trim() || form.classId === "none") return;
    setSaving(true);
    try {
      const payload = {
        classId: form.classId,
        name: form.name.trim(),
        displayOrder: parseFloat(form.displayOrder) || 1,
        inchargeId: form.inchargeId === "none" ? null : form.inchargeId,
      };
      if (editingId) {
        await updateSection.mutateAsync({ sectionId: editingId, data: payload });
      } else {
        await createSection.mutateAsync({ data: payload });
      }
      await queryClient.invalidateQueries({ queryKey: getListSectionsQueryKey() });
      setDialogOpen(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    await deleteSection.mutateAsync({ sectionId: id });
    await queryClient.invalidateQueries({ queryKey: getListSectionsQueryKey() });
    setDeleteId(null);
  }

  function openSequence() {
    const base = seqClassFilter !== "all"
      ? sorted.filter(s => s.classId === seqClassFilter)
      : sorted;
    setSeqList(base.map(s => ({ id: s.id, name: s.name, className: s.className })));
    setSeqError(null);
    setSeqDialogOpen(true);
  }

  function moveSeq(index: number, dir: -1 | 1) {
    setSeqList(list => {
      const next = [...list];
      const target = index + dir;
      if (target < 0 || target >= next.length) return list;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function handleSaveSequence() {
    setSavingSeq(true);
    setSeqError(null);
    try {
      const base = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
      const res = await fetch(`${base}/api/sections/sequence`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ items: seqList.map((s, i) => ({ id: s.id, displayOrder: i + 1 })) }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error ?? "Failed to update sequence.");
      }
      await queryClient.invalidateQueries({ queryKey: getListSectionsQueryKey() });
      setSeqDialogOpen(false);
    } catch (err: unknown) {
      setSeqError(err instanceof Error ? err.message : "Failed to update sequence. Please try again.");
    } finally {
      setSavingSeq(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Top bar */}
      <div className="flex items-center justify-between">
        <Button
          onClick={openCreate}
          className="bg-red-600 hover:bg-red-700 text-white gap-2"
        >
          <Plus className="w-4 h-4" />
          Assign Section
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="gap-1 border-red-600 text-red-600 hover:bg-red-50">
              <MoreVertical className="w-4 h-4" />
              More
              <ChevronDown className="w-3 h-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={openSequence}>Update Sequence</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Search */}
      <div className="bg-white dark:bg-gray-800 border rounded-lg p-4 shadow-sm dark:shadow-gray-900/20">
        <p className="font-semibold text-gray-700 dark:text-gray-300 mb-3">Search Sections</p>
        <div className="flex gap-3 items-end">
          <div className="space-y-1">
            <Label className="text-sm text-gray-600 dark:text-gray-300 dark:text-gray-300">Class</Label>
            <Select value={classFilter} onValueChange={setClassFilter}>
              <SelectTrigger className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Classes</SelectItem>
                {classes?.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-300 w-4 h-4" />
            <Input
              placeholder="Search"
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button className="bg-green-600 hover:bg-green-700 text-white gap-2">
            <Search className="w-4 h-4" />
            Search
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-lg overflow-hidden border shadow-sm dark:shadow-gray-900/20">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-[#1a2b4a] text-white">
              <th className="px-4 py-3 text-left font-semibold w-14">Sr.</th>
              <th className="px-4 py-3 text-left font-semibold">Class Name</th>
              <th className="px-4 py-3 text-left font-semibold">Section Name</th>
              <th className="px-4 py-3 text-left font-semibold">Display Order</th>
              <th className="px-4 py-3 text-left font-semibold">Incharge Name</th>
              <th className="px-4 py-3 text-center font-semibold">Options</th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-100 dark:divide-gray-700">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {Array.from({ length: 6 }).map((_, j) => (
                    <td key={j} className="px-4 py-3">
                      <Skeleton className="h-4 w-full" />
                    </td>
                  ))}
                </tr>
              ))
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-gray-400 dark:text-gray-300">
                  No sections found. Click &quot;Assign Section&quot; to create one.
                </td>
              </tr>
            ) : (
              filtered.map((s, i) => (
                <tr key={s.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/40 dark:bg-gray-700/50">
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300 dark:text-gray-300">{i + 1}</td>
                  <td className="px-4 py-3 text-gray-800 dark:text-gray-200">{s.className ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-800 dark:text-gray-200">{s.name}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{s.displayOrder.toFixed(2)}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{s.inchargeName ?? "—"}</td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => openEdit(s)}
                        className="p-1 text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded"
                        title="Edit"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteId(s.id)}
                        className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader className="bg-green-600 text-white -mx-6 -mt-6 px-6 py-4 rounded-t-lg">
            <DialogTitle className="text-white text-lg font-semibold">
              {editingId ? "Edit Section" : "Add New Section"}
            </DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-3 gap-4 pt-2">
            {/* Class */}
            <div className="space-y-1">
              <Label>Class</Label>
              <Select
                value={form.classId}
                onValueChange={(v) => setForm((f) => ({ ...f, classId: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Classes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">All Classes</SelectItem>
                  {classes?.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Section Name */}
            <div className="space-y-1">
              <Label>
                Section <span className="text-red-500">*</span>
              </Label>
              <Input
                placeholder="Section name (e.g. A, B, Tulip)"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>

            {/* Section Incharge */}
            <div className="space-y-1">
              <Label>Section Incharge</Label>
              {/* Selected display */}
              {form.inchargeId && form.inchargeId !== "none" && (() => {
                const sel = staffList?.find(s => s.id === form.inchargeId);
                return sel ? (
                  <div className="flex items-center justify-between px-3 py-2 rounded-md border border-blue-300 bg-blue-50 text-sm">
                    <span className="font-medium text-blue-800">{sel.firstName} {sel.lastName}</span>
                    <button onClick={() => { setForm(f => ({ ...f, inchargeId: "none" })); setInchargeSearch(""); }} className="text-blue-400 hover:text-blue-600"><X size={14} /></button>
                  </div>
                ) : null;
              })()}
              {/* Searchable list */}
              {(!form.inchargeId || form.inchargeId === "none") && (
                <div>
                  <div className="relative">
                    <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-300" />
                    <Input
                      className="pl-8 h-9 text-sm"
                      placeholder="Search incharge…"
                      value={inchargeSearch}
                      onChange={e => setInchargeSearch(e.target.value)}
                    />
                  </div>
                  <div className="mt-1 max-h-40 overflow-y-auto border rounded-md divide-y bg-white dark:bg-gray-800 shadow-sm dark:shadow-gray-900/20">
                    <button
                      className="w-full text-left px-3 py-2 text-sm text-gray-400 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/40 dark:bg-gray-700/50"
                      onClick={() => { setForm(f => ({ ...f, inchargeId: "none" })); setInchargeSearch(""); }}
                    >
                      — No Incharge
                    </button>
                    {(staffList ?? [])
                      .filter(s => !inchargeSearch || `${s.firstName} ${s.lastName}`.toLowerCase().includes(inchargeSearch.toLowerCase()))
                      .map(s => (
                        <button
                          key={s.id}
                          className="w-full text-left px-3 py-2 text-sm hover:bg-blue-50"
                          onClick={() => { setForm(f => ({ ...f, inchargeId: s.id })); setInchargeSearch(""); }}
                        >
                          {s.firstName} {s.lastName}
                        </button>
                      ))}
                    {(staffList ?? []).filter(s => !inchargeSearch || `${s.firstName} ${s.lastName}`.toLowerCase().includes(inchargeSearch.toLowerCase())).length === 0 && (
                      <div className="px-3 py-3 text-sm text-gray-400 dark:text-gray-300 text-center">No staff match "{inchargeSearch}"</div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Display Order (secondary row) */}
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1">
              <Label>Display Order</Label>
              <Input
                type="number"
                step="0.01"
                placeholder="1.00"
                value={form.displayOrder}
                onChange={(e) => setForm((f) => ({ ...f, displayOrder: e.target.value }))}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setDialogOpen(false)} className="text-blue-600">
              Close
            </Button>
            <Button
              onClick={handleSave}
              disabled={!form.name.trim() || form.classId === "none" || saving}
              className="bg-green-600 hover:bg-green-700 text-white gap-2"
            >
              {saving ? "Saving…" : "Save"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Sequence Dialog */}
      <Dialog open={seqDialogOpen} onOpenChange={setSeqDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader className="bg-green-600 text-white -mx-6 -mt-6 px-6 py-4 rounded-t-lg">
            <DialogTitle className="text-white text-lg font-semibold">Update Section Sequence</DialogTitle>
          </DialogHeader>

          <p className="text-sm text-gray-500 dark:text-gray-300 dark:text-gray-300 pt-2">
            Reorder sections using the arrows. The order below is how sections will appear across the system.
          </p>

          {/* Class filter inside dialog */}
          <Select value={seqClassFilter} onValueChange={v => {
            setSeqClassFilter(v);
            const base = v !== "all" ? sorted.filter(s => s.classId === v) : sorted;
            setSeqList(base.map(s => ({ id: s.id, name: s.name, className: s.className })));
          }}>
            <SelectTrigger className="w-48 h-8 text-sm">
              <SelectValue placeholder="All Classes" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Classes</SelectItem>
              {classes?.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>

          <div className="max-h-[50vh] overflow-y-auto rounded-lg border divide-y">
            {seqList.length === 0 ? (
              <div className="px-4 py-10 text-center text-gray-400 dark:text-gray-300">No sections to reorder.</div>
            ) : (
              seqList.map((s, i) => (
                <div key={s.id} className="flex items-center gap-3 px-4 py-2.5 bg-white dark:bg-gray-800">
                  <GripVertical className="w-4 h-4 text-gray-300" />
                  <span className="w-6 text-center text-sm font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300">{i + 1}</span>
                  <span className="flex-1 text-sm font-medium text-gray-800 dark:text-gray-200">{s.name}</span>
                  {s.className && <span className="text-xs text-gray-400 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded-full">{s.className}</span>}
                  <div className="flex items-center gap-1">
                    <button onClick={() => moveSeq(i, -1)} disabled={i === 0} className="p-1 rounded text-gray-500 dark:text-gray-300 dark:text-gray-300 hover:bg-gray-100 dark:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed" title="Move up">
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button onClick={() => moveSeq(i, 1)} disabled={i === seqList.length - 1} className="p-1 rounded text-gray-500 dark:text-gray-300 dark:text-gray-300 hover:bg-gray-100 dark:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed" title="Move down">
                      <ArrowDown className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {seqError && (
            <div className="rounded-md bg-red-50 border border-red-200 px-4 py-2 text-sm text-red-700">{seqError}</div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setSeqDialogOpen(false)} className="text-blue-600">Close</Button>
            <Button onClick={handleSaveSequence} disabled={savingSeq || seqList.length === 0} className="bg-green-600 hover:bg-green-700 text-white gap-2">
              {savingSeq ? "Saving…" : "Save Sequence"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Section</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-gray-600 dark:text-gray-300 dark:text-gray-300">
            Are you sure you want to delete this section? This action cannot be undone.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setDeleteId(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteId && handleDelete(deleteId)}
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
