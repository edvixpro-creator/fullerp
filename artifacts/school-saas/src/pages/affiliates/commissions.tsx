import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Search, CheckCircle, DollarSign, RefreshCw, Trash2, Undo2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";

const fmt = (n: number) => "PKR " + Math.round(n).toLocaleString("en-PK");

const STATUS_COLORS: Record<string, string> = {
  pending:  "bg-amber-100 text-amber-700",
  approved: "bg-blue-100 text-blue-700",
  paid:     "bg-green-100 text-green-700",
};

const EMPTY_FORM = { affiliateId: "", referenceType: "subscription", referenceLabel: "", referenceId: "", amount: "", commissionType: "fixed", rate: "", notes: "" };

export default function CommissionsTab({ onNavigate: _ }: { onNavigate: (t: string) => void }) {
  const { toast } = useToast();
  const [comms, setComms]       = useState<any[]>([]);
  const [affs, setAffs]         = useState<any[]>([]);
  const [schools, setSchools]   = useState<any[]>([]);
  const [leads, setLeads]       = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]   = useState("");
  const [statusF, setStatusF] = useState("all");
  const [typeF, setTypeF]     = useState("all");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm]       = useState({ ...EMPTY_FORM });
  const [saving, setSaving]       = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [deleting, setDeleting]   = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [cr, ar, sr, lr] = await Promise.all([
        fetch("/api/commissions",      { cache: "no-store" }),
        fetch("/api/affiliates",       { cache: "no-store" }),
        fetch("/api/schools",          { cache: "no-store" }),
        fetch("/api/affiliates/leads", { cache: "no-store" }),
      ]);
      const cd = await cr.json(); setComms(Array.isArray(cd) ? cd : []);
      const ad = await ar.json(); setAffs(Array.isArray(ad) ? ad : []);
      const sd = await sr.json(); setSchools(Array.isArray(sd) ? sd : []);
      const ld = await lr.json(); setLeads(Array.isArray(ld) ? ld : []);
    } catch { toast({ title: "Failed to load", variant: "destructive" }); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  async function updateStatus(id: string, status: string) {
    try {
      await fetch(`/api/commissions/${id}/status`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      toast({ title: `Commission ${status}` });
      await load();
    } catch { toast({ title: "Failed", variant: "destructive" }); }
  }

  async function revertStatus(c: any) {
    const prev = c.status === "paid" ? "approved" : c.status === "approved" ? "pending" : null;
    if (!prev) return;
    await updateStatus(c.id, prev);
  }

  async function deleteComm() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const r = await fetch(`/api/commissions/${deleteTarget.id}`, { method: "DELETE" });
      if (!r.ok) { toast({ title: "Delete failed", variant: "destructive" }); return; }
      toast({ title: "Commission deleted" });
      setDeleteTarget(null);
      await load();
    } catch { toast({ title: "Failed", variant: "destructive" }); }
    finally { setDeleting(false); }
  }

  async function saveNew() {
    if (!form.affiliateId || !form.amount) { toast({ title: "Affiliate and amount required", variant: "destructive" }); return; }
    setSaving(true);
    try {
      const r = await fetch("/api/commissions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, amount: Number(form.amount), rate: form.rate ? Number(form.rate) : undefined }) });
      if (!r.ok) { const e = await r.json(); toast({ title: e.error || "Failed", variant: "destructive" }); return; }
      toast({ title: "Commission added" });
      setShowAdd(false); setForm({ ...EMPTY_FORM }); await load();
    } catch { toast({ title: "Failed", variant: "destructive" }); }
    finally { setSaving(false); }
  }

  const filtered = comms.filter(c =>
    (statusF === "all" || c.status === statusF) &&
    (typeF   === "all" || c.referenceType === typeF) &&
    (c.affiliateName?.toLowerCase().includes(search.toLowerCase()) || c.referenceLabel?.toLowerCase().includes(search.toLowerCase()) || "")
  );

  const totals = { pending: comms.filter(c => c.status === "pending").reduce((s,c) => s+c.amount,0), approved: comms.filter(c => c.status === "approved").reduce((s,c) => s+c.amount,0), paid: comms.filter(c => c.status === "paid").reduce((s,c) => s+c.amount,0) };

  return (
    <div className="space-y-4 mt-4">
      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Pending",  value: fmt(totals.pending),  color: "text-amber-600", bg: "bg-amber-50" },
          { label: "Approved", value: fmt(totals.approved), color: "text-blue-600",  bg: "bg-blue-50" },
          { label: "Paid",     value: fmt(totals.paid),     color: "text-green-600", bg: "bg-green-50" },
        ].map(({ label, value, color, bg }) => (
          <Card key={label}><CardContent className={`p-4 ${bg}`}>
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className={`text-lg font-bold ${color}`}>{value}</p>
          </CardContent></Card>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 justify-between">
        <div className="flex gap-2 flex-1 min-w-0">
          <div className="relative flex-1 max-w-xs">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-8 h-8 text-xs" placeholder="Search affiliate or reference…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Select value={statusF} onValueChange={setStatusF}>
            <SelectTrigger className="w-28 h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
            </SelectContent>
          </Select>
          <Select value={typeF} onValueChange={setTypeF}>
            <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="subscription">Subscription</SelectItem>
              <SelectItem value="admission">Admission</SelectItem>
              <SelectItem value="fee">Fee</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={load}><RefreshCw size={13} /></Button>
          <Button size="sm" className="bg-[#1e3a5f] text-white" onClick={() => setShowAdd(true)}>
            <Plus size={13} className="mr-1" /> Add Commission
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-14 rounded-xl" />)}</div>
      ) : filtered.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">No commissions found</CardContent></Card>
      ) : (
        <div className="space-y-1.5">
          {filtered.map(c => (
            <Card key={c.id} className="hover:shadow-sm transition-shadow">
              <CardContent className="p-3 flex items-center gap-3">
                <div className={`p-2 rounded-lg ${c.status === "paid" ? "bg-green-50" : c.status === "approved" ? "bg-blue-50" : "bg-amber-50"}`}>
                  <DollarSign size={14} className={c.status === "paid" ? "text-green-600" : c.status === "approved" ? "text-blue-600" : "text-amber-600"} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold truncate">{c.affiliateName}</p>
                  <p className="text-[11px] text-muted-foreground capitalize">{c.referenceType} · {c.referenceLabel ?? c.referenceId ?? "Manual entry"}</p>
                  <p className="text-[10px] text-muted-foreground">{new Date(c.createdAt).toLocaleDateString()}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-emerald-700">+{fmt(c.amount)}</p>
                  <Badge className={`${STATUS_COLORS[c.status]} border-0 text-[10px] capitalize`}>{c.status}</Badge>
                </div>
                <div className="flex gap-1 items-center">
                  {c.status === "pending" && (
                    <Button size="sm" variant="outline" className="h-7 text-[11px] text-blue-700 border-blue-200" onClick={() => updateStatus(c.id, "approved")}>
                      <CheckCircle size={11} className="mr-1" />Approve
                    </Button>
                  )}
                  {c.status === "approved" && (
                    <Button size="sm" variant="outline" className="h-7 text-[11px] text-green-700 border-green-200" onClick={() => updateStatus(c.id, "paid")}>
                      Mark Paid
                    </Button>
                  )}
                  {c.status !== "pending" && (
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-amber-600 hover:bg-amber-50" title="Revert status" onClick={() => revertStatus(c)}>
                      <Undo2 size={12} />
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-red-500 hover:bg-red-50" title="Delete commission" onClick={() => setDeleteTarget(c)}>
                    <Trash2 size={12} />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add Commission</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label className="text-xs">Affiliate *</Label>
              <Select value={form.affiliateId} onValueChange={v => setForm(f => ({ ...f, affiliateId: v }))}>
                <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="Select affiliate…" /></SelectTrigger>
                <SelectContent>{affs.filter(a => a.status === "approved").map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Type</Label>
              <Select value={form.referenceType} onValueChange={v => setForm(f => ({ ...f, referenceType: v, referenceId: "", referenceLabel: "" }))}>
                <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="subscription">Subscription</SelectItem>
                  <SelectItem value="admission">Admission</SelectItem>
                  <SelectItem value="fee">Fee</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">{form.referenceType === "subscription" ? "School *" : "Reference Label"}</Label>
              {form.referenceType === "subscription" ? (() => {
                const hasAffiliate    = !!form.affiliateId;
                const convertedLeads  = leads.filter(
                  l => l.affiliateId === form.affiliateId && l.status?.toLowerCase() === "converted"
                );
                return (
                  <Select
                    value={form.referenceId}
                    onValueChange={v => {
                      const lead   = convertedLeads.find(l => l.id === v);
                      const school = lead?.schoolId ? schools.find(s => s.id === lead.schoolId) : null;
                      setForm(f => ({
                        ...f,
                        referenceId:    v,
                        referenceLabel: school?.name ?? lead?.schoolName ?? v,
                      }));
                    }}
                  >
                    <SelectTrigger className="h-8 text-sm">
                      <SelectValue placeholder={hasAffiliate ? "Select converted school…" : "Select affiliate first…"} />
                    </SelectTrigger>
                    <SelectContent>
                      {!hasAffiliate ? (
                        <SelectItem value="__none" disabled>Select an affiliate first</SelectItem>
                      ) : convertedLeads.length === 0 ? (
                        <SelectItem value="__none" disabled>No converted leads for this affiliate</SelectItem>
                      ) : (
                        <>
                          <div className="px-2 py-1 text-[10px] font-semibold text-emerald-700 uppercase tracking-wide">
                            Converted Leads
                          </div>
                          {convertedLeads.map(l => {
                            const linked = l.schoolId ? schools.find((s: any) => s.id === l.schoolId) : null;
                            return (
                              <SelectItem key={l.id} value={l.id}>
                                {linked ? linked.name : l.schoolName}
                              </SelectItem>
                            );
                          })}
                        </>
                      )}
                    </SelectContent>
                  </Select>
                );
              })() : (
                <Input className="h-8 text-sm" placeholder="Student name / reference…" value={form.referenceLabel} onChange={e => setForm(f => ({ ...f, referenceLabel: e.target.value }))} />
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Commission Type</Label>
                <Select value={form.commissionType} onValueChange={v => setForm(f => ({ ...f, commissionType: v }))}>
                  <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fixed">Fixed</SelectItem>
                    <SelectItem value="percentage">Percentage</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">{form.commissionType === "percentage" ? "Amount (%) *" : "Amount (PKR) *"}</Label>
                <Input type="number" min={0} max={form.commissionType === "percentage" ? 100 : undefined} step={form.commissionType === "percentage" ? 0.01 : 1} className="h-8 text-sm" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Notes</Label>
              <Input className="h-8 text-sm" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button className="bg-[#1e3a5f] text-white" onClick={saveNew} disabled={saving}>{saving ? "Saving…" : "Add"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={open => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Commission?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the commission of <strong>{deleteTarget ? fmt(deleteTarget.amount) : ""}</strong> for{" "}
              <strong>{deleteTarget?.affiliateName}</strong>. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={deleteComm} disabled={deleting}>
              {deleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
