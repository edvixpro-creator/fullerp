import { useState, useCallback, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Building2, Plus, Pencil, Trash2, School, Users, UserCheck,
  ChevronRight, ChevronDown, Globe, Phone, Mail, RefreshCw,
  LinkIcon, Unlink, Crown, BarChart2,
} from "lucide-react";
import { useListSchools } from "@workspace/api-client-react";

interface SchoolGroup {
  id: string; name: string; code: string; description?: string;
  headOfficeSchoolId?: string; contactPerson?: string;
  contactEmail?: string; contactPhone?: string; createdAt: string;
  campuses: CampusItem[];
}

interface CampusItem {
  id: string; name: string; slug: string; subscriptionStatus: string;
  logoUrl?: string; address?: string; campusGroupId?: string;
}

const STATUS_COLOR: Record<string, string> = {
  active: "bg-emerald-100 text-emerald-700 border-emerald-200",
  trial: "bg-amber-100 text-amber-700 border-amber-200",
  past_due: "bg-orange-100 text-orange-700 border-orange-200",
  suspended: "bg-red-100 text-red-700 border-red-200",
};

type GroupForm = { name: string; code: string; description: string; headOfficeSchoolId: string; contactPerson: string; contactEmail: string; contactPhone: string };
const EMPTY_FORM: GroupForm = { name: "", code: "", description: "", headOfficeSchoolId: "", contactPerson: "", contactEmail: "", contactPhone: "" };

export default function CampusGroupsPage() {
  const { toast } = useToast();
  const [groups, setGroups] = useState<SchoolGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [stats, setStats] = useState<Record<string, any>>({});

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<SchoolGroup | null>(null);
  const [form, setForm] = useState<GroupForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<SchoolGroup | null>(null);
  const [assignGroupId, setAssignGroupId] = useState<string | null>(null);
  const [assignSchoolId, setAssignSchoolId] = useState("");

  const { data: allSchools } = useListSchools();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/admin/campus-groups");
      if (!r.ok) throw new Error(await r.text());
      setGroups(await r.json());
    } catch (err) {
      toast({ title: "Failed to load groups", description: String(err), variant: "destructive" });
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function loadStats(groupId: string) {
    if (stats[groupId]) { setExpandedId(groupId); return; }
    try {
      const r = await fetch(`/api/admin/campus-groups/${groupId}/stats`);
      if (r.ok) { const data = await r.json(); setStats(prev => ({ ...prev, [groupId]: data })); }
    } catch {}
    setExpandedId(groupId);
  }

  function openCreate() { setEditing(null); setForm(EMPTY_FORM); setDialogOpen(true); }
  function openEdit(g: SchoolGroup) {
    setEditing(g);
    setForm({ name: g.name, code: g.code, description: g.description ?? "", headOfficeSchoolId: g.headOfficeSchoolId ?? "", contactPerson: g.contactPerson ?? "", contactEmail: g.contactEmail ?? "", contactPhone: g.contactPhone ?? "" });
    setDialogOpen(true);
  }

  async function save() {
    if (!form.name.trim() || !form.code.trim()) { toast({ title: "Name and code are required", variant: "destructive" }); return; }
    setSaving(true);
    try {
      const url = editing ? `/api/admin/campus-groups/${editing.id}` : "/api/admin/campus-groups";
      const method = editing ? "PATCH" : "POST";
      const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      if (!r.ok) throw new Error(await r.text());
      toast({ title: editing ? "Group updated" : "Group created" });
      setDialogOpen(false);
      load();
    } catch (err) {
      toast({ title: "Failed to save", description: String(err), variant: "destructive" });
    }
    setSaving(false);
  }

  async function deleteGroup() {
    if (!deleteTarget) return;
    try {
      await fetch(`/api/admin/campus-groups/${deleteTarget.id}`, { method: "DELETE" });
      toast({ title: "Group deleted" });
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast({ title: "Failed to delete", description: String(err), variant: "destructive" });
    }
  }

  async function assignCampus() {
    if (!assignGroupId || !assignSchoolId) return;
    try {
      const r = await fetch(`/api/admin/campus-groups/${assignGroupId}/assign`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ schoolId: assignSchoolId }),
      });
      if (!r.ok) throw new Error(await r.text());
      toast({ title: "Campus assigned" });
      setAssignGroupId(null); setAssignSchoolId("");
      setStats(prev => { const n = { ...prev }; delete n[assignGroupId]; return n; });
      load();
    } catch (err) {
      toast({ title: "Failed to assign", description: String(err), variant: "destructive" });
    }
  }

  async function removeCampus(groupId: string, schoolId: string, schoolName: string) {
    if (!confirm(`Remove "${schoolName}" from this group?`)) return;
    try {
      await fetch(`/api/admin/campus-groups/${groupId}/campuses/${schoolId}`, { method: "DELETE" });
      toast({ title: "Campus removed" });
      setStats(prev => { const n = { ...prev }; delete n[groupId]; return n; });
      load();
    } catch (err) {
      toast({ title: "Failed to remove", description: String(err), variant: "destructive" });
    }
  }

  const unassignedSchools = (allSchools ?? []).filter(s => !(s as any).campusGroupId || (assignGroupId && groups.find(g => g.id === assignGroupId)?.campuses.some(c => c.id === s.id)));

  const totalCampuses = groups.reduce((s, g) => s + g.campuses.length, 0);

  return (
    <div className="p-6 max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Building2 className="text-indigo-600" size={22} />
            Campus Groups
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-300 mt-1">
            Organize schools into multi-campus groups for centralized management.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={load} className="gap-1.5">
            <RefreshCw size={13} /> Refresh
          </Button>
          <Button size="sm" onClick={openCreate} className="gap-1.5 bg-indigo-600 hover:bg-indigo-700">
            <Plus size={14} /> New Group
          </Button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <Card className="border shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-indigo-600"><Building2 size={16} className="text-white" /></div>
            <div><div className="text-2xl font-bold">{groups.length}</div><div className="text-xs text-muted-foreground">Campus Groups</div></div>
          </CardContent>
        </Card>
        <Card className="border shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-violet-600"><School size={16} className="text-white" /></div>
            <div><div className="text-2xl font-bold">{totalCampuses}</div><div className="text-xs text-muted-foreground">Total Campuses</div></div>
          </CardContent>
        </Card>
      </div>

      {loading ? (
        <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}</div>
      ) : groups.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-2xl text-gray-400 dark:text-gray-300">
          <Building2 size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium text-lg">No campus groups yet</p>
          <p className="text-sm mt-1 mb-4">Create a group to link multiple schools under one head office.</p>
          <Button onClick={openCreate} className="gap-1.5 bg-indigo-600 hover:bg-indigo-700"><Plus size={14} /> Create First Group</Button>
        </div>
      ) : (
        <div className="space-y-3">
          {groups.map(group => {
            const isExpanded = expandedId === group.id;
            const groupStats = stats[group.id];
            const headOffice = group.headOfficeSchoolId ? group.campuses.find(c => c.id === group.headOfficeSchoolId) : null;
            return (
              <div key={group.id} className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 overflow-hidden shadow-sm">
                {/* Group header */}
                <div className="flex items-center justify-between px-5 py-4">
                  <button
                    className="flex items-center gap-3 flex-1 text-left"
                    onClick={() => isExpanded ? setExpandedId(null) : loadStats(group.id)}
                  >
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
                      {group.code.slice(0, 2)}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                        {group.name}
                        <span className="text-xs font-mono text-gray-400 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded">{group.code}</span>
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-300 flex items-center gap-3 mt-0.5">
                        <span className="flex items-center gap-1"><School size={11} /> {group.campuses.length} campus{group.campuses.length !== 1 ? "es" : ""}</span>
                        {headOffice && <span className="flex items-center gap-1"><Crown size={11} className="text-amber-500" /> {headOffice.name}</span>}
                        {group.description && <span className="truncate">{group.description}</span>}
                      </div>
                    </div>
                    {isExpanded ? <ChevronDown size={16} className="text-gray-400 dark:text-gray-300 shrink-0 ml-auto mr-2" /> : <ChevronRight size={16} className="text-gray-400 dark:text-gray-300 shrink-0 ml-auto mr-2" />}
                  </button>
                  <div className="flex gap-1.5 shrink-0">
                    <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => { setAssignGroupId(group.id); setAssignSchoolId(""); }}>
                      <LinkIcon size={11} /> Add Campus
                    </Button>
                    <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => openEdit(group)}><Pencil size={11} /></Button>
                    <Button size="sm" variant="outline" className="h-7 text-xs text-red-600 border-red-200 hover:bg-red-50" onClick={() => setDeleteTarget(group)}><Trash2 size={11} /></Button>
                  </div>
                </div>

                {/* Expanded panel */}
                {isExpanded && (
                  <div className="border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50/50 px-5 py-4">
                    {/* Stats row */}
                    {groupStats && (
                      <div className="grid grid-cols-3 gap-3 mb-4">
                        {[
                          { label: "Total Students", value: groupStats.totals?.students ?? 0, icon: Users, color: "text-blue-600 bg-blue-50" },
                          { label: "Total Staff", value: groupStats.totals?.staff ?? 0, icon: UserCheck, color: "text-emerald-600 bg-emerald-50" },
                          { label: "Monthly Revenue", value: `$${(groupStats.totals?.revenue ?? 0).toLocaleString()}`, icon: BarChart2, color: "text-violet-600 bg-violet-50" },
                        ].map(s => (
                          <div key={s.label} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center gap-2.5">
                            <div className={`p-1.5 rounded-lg ${s.color}`}><s.icon size={14} /></div>
                            <div><div className="text-lg font-bold text-gray-900 dark:text-white">{s.value}</div><div className="text-[11px] text-gray-500 dark:text-gray-300">{s.label}</div></div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Campus list */}
                    {group.campuses.length === 0 ? (
                      <div className="text-center py-6 text-gray-400 dark:text-gray-300 text-sm">
                        <School size={28} className="mx-auto mb-2 opacity-30" />
                        No campuses assigned yet.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {group.campuses.map(campus => {
                          const cStats = groupStats?.campuses?.find((cs: any) => cs.id === campus.id);
                          const isHead = campus.id === group.headOfficeSchoolId;
                          return (
                            <div key={campus.id} className="flex items-center justify-between bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 px-4 py-3">
                              <div className="flex items-center gap-3">
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isHead ? "bg-amber-100" : "bg-indigo-50"}`}>
                                  {isHead ? <Crown size={14} className="text-amber-500" /> : <School size={14} className="text-indigo-500" />}
                                </div>
                                <div>
                                  <div className="font-medium text-sm text-gray-900 dark:text-white flex items-center gap-1.5">
                                    {campus.name}
                                    {isHead && <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full font-semibold">Head Office</span>}
                                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full border font-medium ${STATUS_COLOR[campus.subscriptionStatus] ?? "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300"}`}>
                                      {campus.subscriptionStatus}
                                    </span>
                                  </div>
                                  {campus.address && <div className="text-xs text-gray-400 dark:text-gray-300">{campus.address}</div>}
                                </div>
                              </div>
                              <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-300">
                                {cStats && (
                                  <>
                                    <span className="flex items-center gap-1"><Users size={11} />{cStats.studentCount} students</span>
                                    <span className="flex items-center gap-1"><UserCheck size={11} />{cStats.staffCount} staff</span>
                                  </>
                                )}
                                <Button size="sm" variant="ghost" className="h-6 text-xs text-red-400 hover:text-red-600 hover:bg-red-50 gap-1" onClick={() => removeCampus(group.id, campus.id, campus.name)}>
                                  <Unlink size={10} /> Remove
                                </Button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Contact info */}
                    {(group.contactPerson || group.contactEmail || group.contactPhone) && (
                      <div className="mt-3 flex flex-wrap gap-3 text-xs text-gray-500 dark:text-gray-300 pt-3 border-t border-gray-200 dark:border-gray-700">
                        {group.contactPerson && <span className="flex items-center gap-1"><Users size={11} />{group.contactPerson}</span>}
                        {group.contactEmail && <span className="flex items-center gap-1"><Mail size={11} />{group.contactEmail}</span>}
                        {group.contactPhone && <span className="flex items-center gap-1"><Phone size={11} />{group.contactPhone}</span>}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editing ? "Edit Campus Group" : "New Campus Group"}</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Group Name *</Label>
                <Input placeholder="e.g. Greenwood Academy" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Group Code *</Label>
                <Input placeholder="e.g. GWA" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} disabled={!!editing} maxLength={10} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Input placeholder="Optional description" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Head Office Campus</Label>
              <Select value={form.headOfficeSchoolId || "none"} onValueChange={v => setForm(f => ({ ...f, headOfficeSchoolId: v === "none" ? "" : v }))}>
                <SelectTrigger><SelectValue placeholder="Select head office (optional)" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {(allSchools ?? []).map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Contact Person</Label>
                <Input placeholder="Name" value={form.contactPerson} onChange={e => setForm(f => ({ ...f, contactPerson: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input placeholder="Email" type="email" value={form.contactEmail} onChange={e => setForm(f => ({ ...f, contactEmail: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input placeholder="Phone" value={form.contactPhone} onChange={e => setForm(f => ({ ...f, contactPhone: e.target.value }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving} className="bg-indigo-600 hover:bg-indigo-700">{saving ? "Saving…" : editing ? "Update Group" : "Create Group"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assign campus dialog */}
      <Dialog open={!!assignGroupId} onOpenChange={open => { if (!open) setAssignGroupId(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add Campus to Group</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-sm text-gray-500 dark:text-gray-300">Select a school to add as a campus in this group.</p>
            <Select value={assignSchoolId || "none"} onValueChange={v => setAssignSchoolId(v === "none" ? "" : v)}>
              <SelectTrigger><SelectValue placeholder="Choose a school…" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Select school…</SelectItem>
                {(allSchools ?? []).map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignGroupId(null)}>Cancel</Button>
            <Button onClick={assignCampus} disabled={!assignSchoolId} className="bg-indigo-600 hover:bg-indigo-700">Assign Campus</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={open => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{deleteTarget?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>All {deleteTarget?.campuses.length} campuses will be unlinked from this group. The schools themselves are not deleted.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={deleteGroup} className="bg-red-600 hover:bg-red-700">Delete Group</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
