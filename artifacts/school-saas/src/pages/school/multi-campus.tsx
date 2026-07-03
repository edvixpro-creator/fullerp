import { useState, useEffect, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Building2, Users, UserCheck, School, BarChart2, ArrowRightLeft,
  Crown, MapPin, TrendingUp, RefreshCw, CheckCircle2, ArrowRight,
  Layers, AlertCircle, Search, Plus, DollarSign, CalendarDays,
  CheckCheck, Clock, XCircle, Banknote, Settings2, Zap, Bell, BellOff,
} from "lucide-react";
import { Textarea } from "@/components/ui/textarea";

interface CampusInfo { id: string; name: string; slug: string; subscriptionStatus: string; logoUrl?: string; address?: string; studentCount: number; staffCount: number; isCurrent: boolean; }
interface GroupStats { campuses: CampusInfo[]; totals: { students: number; staff: number; campuses: number }; }
interface GroupInfo { id: string; name: string; code: string; description?: string; headOfficeSchoolId?: string; contactPerson?: string; contactEmail?: string; }

interface StudentItem { id: string; firstName: string; lastName: string; admissionNo?: string; classId?: string; }
interface StaffItem { id: string; firstName: string; lastName: string; employeeCode?: string; role?: string; }

interface RoyaltySettings {
  id: string; groupId: string; royaltyType: string; amount: number;
  currency: string; dueDayOfMonth: number; reminderDays: number; notes?: string;
}
interface RoyaltyNotification {
  id: string; groupId: string; schoolId: string; royaltyRecordId?: string;
  type: string; title: string; message: string; isRead: boolean; createdAt: string;
}
interface RoyaltyRecord {
  id: string; groupId: string; schoolId: string; campusName: string;
  month: number; year: number; amountDue: number; amountPaid: number;
  status: string; dueDate?: string; paidAt?: string; notes?: string;
  submittedRef?: string; submittedDate?: string; submittedAmount?: number;
  submittedAt?: string; rejectionNotes?: string;
}
interface PaymentLog {
  id: string; recordId: string; schoolId: string; action: string;
  actorName?: string; amount?: number; ref?: string;
  paymentDate?: string; notes?: string; createdAt: string;
}

const MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

const STATUS_COLOR: Record<string, string> = {
  active: "bg-emerald-100 text-emerald-700",
  trial: "bg-amber-100 text-amber-700",
  past_due: "bg-orange-100 text-orange-700",
  suspended: "bg-red-100 text-red-700",
};

function StatCard({ label, value, sub, icon: Icon, color }: { label: string; value: string | number; sub?: string; icon: React.ElementType; color: string }) {
  return (
    <Card className="border shadow-sm dark:shadow-gray-900/20">
      <CardContent className="p-5 flex items-center gap-4">
        <div className={`p-2.5 rounded-xl ${color}`}><Icon size={18} className="text-white" /></div>
        <div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white">{value}</div>
          <div className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">{label}</div>
          {sub && <div className="text-[11px] text-gray-400 dark:text-gray-300">{sub}</div>}
        </div>
      </CardContent>
    </Card>
  );
}

function TransferWizard({ type, campuses, currentSchoolId, onDone }: { type: "student" | "staff"; campuses: CampusInfo[]; currentSchoolId: string; onDone: () => void }) {
  const { toast } = useToast();
  const [step, setStep] = useState<"pick" | "confirm" | "done">("pick");
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<(StudentItem | StaffItem)[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<StudentItem | StaffItem | null>(null);
  const [targetSchoolId, setTargetSchoolId] = useState("");
  const [notes, setNotes] = useState("");
  const [transferring, setTransferring] = useState(false);

  const searchItems = useCallback(async () => {
    if (search.length < 2) return;
    setLoading(true);
    try {
      const endpoint = type === "student"
        ? `/api/students?search=${encodeURIComponent(search)}&limit=20`
        : `/api/staff?search=${encodeURIComponent(search)}&limit=20`;
      const r = await fetch(endpoint);
      if (r.ok) {
        const data = await r.json();
        setItems(Array.isArray(data) ? data : (data.students ?? data.staff ?? data.items ?? []));
      }
    } catch {}
    setLoading(false);
  }, [search, type]);

  useEffect(() => {
    const t = setTimeout(searchItems, 400);
    return () => clearTimeout(t);
  }, [searchItems]);

  const otherCampuses = campuses.filter(c => c.id !== currentSchoolId);
  const targetCampus = campuses.find(c => c.id === targetSchoolId);

  async function doTransfer() {
    if (!selected || !targetSchoolId) return;
    setTransferring(true);
    try {
      const r = await fetch(`/api/campus/transfer/${type}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [`${type}Id`]: selected.id, targetSchoolId, notes }),
      });
      if (!r.ok) throw new Error(await r.text());
      setStep("done");
    } catch (err) {
      toast({ title: "Transfer failed", description: String(err), variant: "destructive" });
    }
    setTransferring(false);
  }

  if (step === "done") {
    return (
      <div className="text-center py-12">
        <CheckCircle2 className="mx-auto mb-3 text-emerald-500" size={48} />
        <h3 className="text-lg font-bold text-gray-900 dark:text-white">Transfer Complete!</h3>
        <p className="text-sm text-gray-500 dark:text-gray-300 dark:text-gray-300 mt-1 mb-6">
          {type === "student" ? (selected as StudentItem)?.firstName : (selected as StaffItem)?.firstName} has been transferred to {targetCampus?.name}.
        </p>
        <Button onClick={() => { setStep("pick"); setSelected(null); setTargetSchoolId(""); setNotes(""); setSearch(""); setItems([]); onDone(); }}>
          Transfer Another
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-lg">
      {step === "pick" && (
        <div className="space-y-4">
          <div>
            <Label className="mb-1.5 block">Search {type === "student" ? "Student" : "Staff Member"}</Label>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-300" />
              <Input className="pl-8" placeholder={`Type name or admission number…`} value={search} onChange={e => setSearch(e.target.value)} />
            </div>
          </div>
          {loading ? (
            <div className="space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-12 w-full rounded-lg" />)}</div>
          ) : items.length > 0 ? (
            <div className="border rounded-xl overflow-hidden divide-y">
              {items.map((item: any) => (
                <button key={item.id} onClick={() => { setSelected(item); setStep("confirm"); }}
                  className="w-full text-left px-4 py-3 hover:bg-blue-50 transition-colors flex items-center justify-between">
                  <div>
                    <div className="font-medium text-sm">{item.firstName} {item.lastName}</div>
                    <div className="text-xs text-gray-400 dark:text-gray-300">{item.admissionNo ?? item.employeeCode ?? item.role ?? ""}</div>
                  </div>
                  <ArrowRight size={14} className="text-gray-400 dark:text-gray-300" />
                </button>
              ))}
            </div>
          ) : search.length >= 2 ? (
            <div className="text-center py-8 text-gray-400 dark:text-gray-300 text-sm">No {type === "student" ? "students" : "staff"} found</div>
          ) : null}
        </div>
      )}

      {step === "confirm" && selected && (
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3">
            <div className="text-xs text-blue-600 font-semibold uppercase tracking-wide mb-0.5">Transferring</div>
            <div className="font-bold text-gray-900 dark:text-white">{(selected as any).firstName} {(selected as any).lastName}</div>
            <div className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">{(selected as any).admissionNo ?? (selected as any).employeeCode ?? ""}</div>
          </div>
          <div className="space-y-1.5">
            <Label>Destination Campus *</Label>
            <Select value={targetSchoolId || "none"} onValueChange={v => setTargetSchoolId(v === "none" ? "" : v)}>
              <SelectTrigger><SelectValue placeholder="Choose destination campus…" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Select campus…</SelectItem>
                {otherCampuses.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Notes (optional)</Label>
            <Input placeholder="Reason for transfer…" value={notes} onChange={e => setNotes(e.target.value)} />
          </div>
          {targetCampus && (
            <div className="flex items-center gap-3 text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 rounded-xl px-4 py-3 border">
              <School size={14} className="text-gray-400 dark:text-gray-300 shrink-0" />
              Transferring to <span className="font-semibold">{targetCampus.name}</span>
              <span className={`text-[11px] px-1.5 py-0.5 rounded-full ${STATUS_COLOR[targetCampus.subscriptionStatus] ?? "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 dark:text-gray-300"}`}>{targetCampus.subscriptionStatus}</span>
            </div>
          )}
          <div className="flex gap-2 pt-1">
            <Button variant="outline" onClick={() => { setStep("pick"); setSelected(null); }}>Back</Button>
            <Button onClick={doTransfer} disabled={!targetSchoolId || transferring} className="bg-indigo-600 hover:bg-indigo-700 flex-1">
              {transferring ? "Transferring…" : "Confirm Transfer"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

const EMPTY_CAMPUS_FORM = { name: "", address: "", phone: "", email: "" };

export default function MultiCampusPage() {
  const { toast } = useToast();
  const [groupInfo, setGroupInfo] = useState<GroupInfo | null | undefined>(undefined);
  const [stats, setStats] = useState<GroupStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("overview");

  const [addCampusOpen, setAddCampusOpen] = useState(false);
  const [campusForm, setCampusForm] = useState(EMPTY_CAMPUS_FORM);
  const [campusSaving, setCampusSaving] = useState(false);

  // Royalty state
  const [royaltySettings, setRoyaltySettings] = useState<RoyaltySettings | null>(null);
  const [royaltyRecords, setRoyaltyRecords] = useState<RoyaltyRecord[]>([]);
  const [royaltyLoading, setRoyaltyLoading] = useState(false);
  const [settingsForm, setSettingsForm] = useState({ royaltyType: "fixed", amount: "", currency: "PKR", dueDayOfMonth: "10", reminderDays: "3", notes: "" });
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [markPaidOpen, setMarkPaidOpen] = useState(false);
  const [markPaidRecord, setMarkPaidRecord] = useState<RoyaltyRecord | null>(null);
  const [markPaidAmount, setMarkPaidAmount] = useState("");
  const [markPaidNotes, setMarkPaidNotes] = useState("");
  const [markPaidSaving, setMarkPaidSaving] = useState(false);
  // Branch submit payment
  const [submitOpen, setSubmitOpen] = useState(false);
  const [submitRecord, setSubmitRecord] = useState<RoyaltyRecord | null>(null);
  const [submitForm, setSubmitForm] = useState({ ref: "", paymentDate: "", amount: "", receiptUrl: "" });
  const [submitSaving, setSubmitSaving] = useState(false);
  // HO approve/reject
  const [approveRecord, setApproveRecord] = useState<RoyaltyRecord | null>(null);
  const [approveNotes, setApproveNotes] = useState("");
  const [approveSaving, setApproveSaving] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectRecord, setRejectRecord] = useState<RoyaltyRecord | null>(null);
  const [rejectNotes, setRejectNotes] = useState("");
  const [rejectSaving, setRejectSaving] = useState(false);
  // History
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyRecord, setHistoryRecord] = useState<RoyaltyRecord | null>(null);
  const [historyLogs, setHistoryLogs] = useState<PaymentLog[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  // Notifications state
  const [notifications, setNotifications] = useState<RoyaltyNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [markingAllRead, setMarkingAllRead] = useState(false);

  const currentSchoolId = stats?.campuses.find(c => c.isCurrent)?.id ?? "";

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [gRes, sRes] = await Promise.all([
        fetch("/api/campus/group-info"),
        fetch("/api/campus/stats"),
      ]);
      if (gRes.ok) setGroupInfo(await gRes.json());
      if (sRes.ok) setStats(await sRes.json());
    } catch (err) {
      toast({ title: "Failed to load campus data", description: String(err), variant: "destructive" });
    }
    setLoading(false);
  }, []);

  const loadRoyalty = useCallback(async () => {
    setRoyaltyLoading(true);
    try {
      const [sRes, rRes, nRes, ucRes] = await Promise.all([
        fetch("/api/campus/royalty/settings"),
        fetch("/api/campus/royalty/records"),
        fetch("/api/campus/royalty/notifications"),
        fetch("/api/campus/royalty/notifications/unread-count"),
      ]);
      if (sRes.ok) {
        const s: RoyaltySettings | null = await sRes.json();
        setRoyaltySettings(s);
        if (s) setSettingsForm({ royaltyType: s.royaltyType, amount: String(s.amount), currency: s.currency, dueDayOfMonth: String(s.dueDayOfMonth), reminderDays: String(s.reminderDays ?? 3), notes: s.notes ?? "" });
      }
      if (rRes.ok) setRoyaltyRecords(await rRes.json());
      if (nRes.ok) setNotifications(await nRes.json());
      if (ucRes.ok) { const d = await ucRes.json(); setUnreadCount(d.count ?? 0); }
    } catch {}
    setRoyaltyLoading(false);
  }, []);

  useEffect(() => { if (tab === "royalties") loadRoyalty(); }, [tab, loadRoyalty]);

  async function saveSettings() {
    setSettingsSaving(true);
    try {
      const r = await fetch("/api/campus/royalty/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...settingsForm,
          amount: Number(settingsForm.amount),
          dueDayOfMonth: Number(settingsForm.dueDayOfMonth),
          reminderDays: Number(settingsForm.reminderDays) || 3,
        }),
      });
      if (!r.ok) throw new Error(await r.text());
      toast({ title: "Settings saved" });
      loadRoyalty();
    } catch (err) {
      toast({ title: "Failed to save settings", description: String(err), variant: "destructive" });
    }
    setSettingsSaving(false);
  }

  async function markAllRead() {
    setMarkingAllRead(true);
    try {
      await fetch("/api/campus/royalty/notifications/mark-all-read", { method: "POST" });
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {}
    setMarkingAllRead(false);
  }

  async function markOneRead(id: string) {
    await fetch(`/api/campus/royalty/notifications/${id}/read`, { method: "PATCH" });
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    setUnreadCount(prev => Math.max(0, prev - 1));
  }

  async function generateRecords() {
    setGenerating(true);
    try {
      const r = await fetch("/api/campus/royalty/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
      if (!r.ok) throw new Error(await r.text());
      const data = await r.json();
      toast({ title: "Records generated", description: data.message ?? `${data.created} new records created.` });
      loadRoyalty();
    } catch (err) {
      toast({ title: "Failed to generate records", description: String(err), variant: "destructive" });
    }
    setGenerating(false);
  }

  async function markPaid() {
    if (!markPaidRecord) return;
    setMarkPaidSaving(true);
    try {
      const r = await fetch(`/api/campus/royalty/records/${markPaidRecord.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "paid", amountPaid: Number(markPaidAmount) || markPaidRecord.amountDue, notes: markPaidNotes || undefined }),
      });
      if (!r.ok) throw new Error(await r.text());
      toast({ title: "Marked as paid" });
      setMarkPaidOpen(false);
      setMarkPaidRecord(null);
      loadRoyalty();
    } catch (err) {
      toast({ title: "Failed to update record", description: String(err), variant: "destructive" });
    }
    setMarkPaidSaving(false);
  }

  async function submitPayment() {
    if (!submitRecord) return;
    setSubmitSaving(true);
    try {
      const r = await fetch(`/api/campus/royalty/records/${submitRecord.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ref: submitForm.ref, paymentDate: submitForm.paymentDate, amount: Number(submitForm.amount), receiptUrl: submitForm.receiptUrl || undefined }),
      });
      if (!r.ok) throw new Error(await r.text());
      toast({ title: "Payment submitted", description: "The head office will review and confirm your payment." });
      setSubmitOpen(false);
      setSubmitRecord(null);
      loadRoyalty();
    } catch (err) {
      toast({ title: "Failed to submit payment", description: String(err), variant: "destructive" });
    }
    setSubmitSaving(false);
  }

  async function approvePayment(record: RoyaltyRecord) {
    setApproveSaving(true);
    setApproveRecord(record);
    try {
      const r = await fetch(`/api/campus/royalty/records/${record.id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: approveNotes || undefined }),
      });
      if (!r.ok) throw new Error(await r.text());
      toast({ title: "Payment approved", description: `${record.campusName} royalty marked as paid.` });
      setApproveRecord(null);
      setApproveNotes("");
      loadRoyalty();
    } catch (err) {
      toast({ title: "Failed to approve payment", description: String(err), variant: "destructive" });
    }
    setApproveSaving(false);
  }

  async function rejectPayment() {
    if (!rejectRecord) return;
    setRejectSaving(true);
    try {
      const r = await fetch(`/api/campus/royalty/records/${rejectRecord.id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: rejectNotes }),
      });
      if (!r.ok) throw new Error(await r.text());
      toast({ title: "Payment rejected", description: "The branch has been notified." });
      setRejectOpen(false);
      setRejectRecord(null);
      setRejectNotes("");
      loadRoyalty();
    } catch (err) {
      toast({ title: "Failed to reject payment", description: String(err), variant: "destructive" });
    }
    setRejectSaving(false);
  }

  async function openHistory(record: RoyaltyRecord) {
    setHistoryRecord(record);
    setHistoryLogs([]);
    setHistoryOpen(true);
    setHistoryLoading(true);
    try {
      const r = await fetch(`/api/campus/royalty/records/${record.id}/history`);
      if (r.ok) setHistoryLogs(await r.json());
    } catch {}
    setHistoryLoading(false);
  }

  useEffect(() => { load(); }, [load]);

  async function addCampus() {
    if (!campusForm.name.trim()) return;
    setCampusSaving(true);
    try {
      const r = await fetch("/api/campus/add-campus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(campusForm),
      });
      if (!r.ok) throw new Error(await r.text());
      toast({ title: "Campus added", description: `${campusForm.name} has been added to the group.` });
      setAddCampusOpen(false);
      setCampusForm(EMPTY_CAMPUS_FORM);
      load();
    } catch (err) {
      toast({ title: "Failed to add campus", description: String(err), variant: "destructive" });
    }
    setCampusSaving(false);
  }

  if (loading) {
    return <div className="p-6 space-y-4">{[1,2,3,4].map(i => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}</div>;
  }

  if (groupInfo === null) {
    return (
      <div className="p-6 max-w-xl">
        <div className="flex items-center gap-2 mb-4">
          <Building2 className="text-indigo-600" size={22} />
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Multi-Campus</h1>
        </div>
        <div className="text-center py-16 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-2xl text-gray-400 dark:text-gray-300">
          <AlertCircle size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium text-lg">Not in a campus group</p>
          <p className="text-sm mt-1 max-w-sm mx-auto">This school hasn't been added to a campus group yet. Ask your platform administrator to add it.</p>
        </div>
      </div>
    );
  }

  const campuses = stats?.campuses ?? [];
  const totals = stats?.totals;
  const currentCampus = campuses.find(c => c.isCurrent);
  const otherCampuses = campuses.filter(c => !c.isCurrent);

  return (
    <div className="p-6 max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Building2 className="text-indigo-600" size={22} />
            Multi-Campus
          </h1>
          {groupInfo && (
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm text-gray-500 dark:text-gray-300 dark:text-gray-300">Group:</span>
              <span className="font-semibold text-gray-700 dark:text-gray-300">{groupInfo.name}</span>
              <span className="text-xs font-mono text-gray-400 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded">{groupInfo.code}</span>
              {currentCampus?.id === groupInfo.headOfficeSchoolId && (
                <span className="flex items-center gap-1 text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-semibold"><Crown size={10} /> Head Office</span>
              )}
            </div>
          )}
        </div>
        <Button variant="outline" size="sm" onClick={load} className="gap-1.5"><RefreshCw size={13} /> Refresh</Button>
      </div>

      {/* Summary stats */}
      {totals && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard label="Total Campuses" value={totals.campuses} icon={Layers} color="bg-indigo-600" />
          <StatCard label="Total Students" value={totals.students.toLocaleString()} icon={Users} color="bg-blue-600" />
          <StatCard label="Total Staff" value={totals.staff.toLocaleString()} icon={UserCheck} color="bg-emerald-600" />
          <StatCard label="This Campus" value={currentCampus?.studentCount ?? 0} sub="students here" icon={School} color="bg-violet-600" />
        </div>
      )}

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-6">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="compare">Comparison</TabsTrigger>
          <TabsTrigger value="transfer-student">Transfer Student</TabsTrigger>
          <TabsTrigger value="transfer-staff">Transfer Staff</TabsTrigger>
          <TabsTrigger value="royalties" className="relative">
            Royalties
            {unreadCount > 0 && (
              <span className="ml-1.5 inline-flex items-center justify-center w-4 h-4 text-[10px] font-bold rounded-full bg-red-500 text-white leading-none">{unreadCount > 9 ? "9+" : unreadCount}</span>
            )}
          </TabsTrigger>
        </TabsList>

        {/* ── Overview ── */}
        <TabsContent value="overview">
          {currentCampus?.id === groupInfo?.headOfficeSchoolId && (
            <div className="flex justify-end mb-4">
              <Button onClick={() => { setCampusForm(EMPTY_CAMPUS_FORM); setAddCampusOpen(true); }} className="gap-1.5 bg-indigo-600 hover:bg-indigo-700">
                <Plus size={14} /> Add Campus
              </Button>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {campuses.map(campus => (
              <Card key={campus.id} className={`border shadow-sm dark:shadow-gray-900/20 transition-all ${campus.isCurrent ? "ring-2 ring-indigo-500 border-indigo-300" : ""}`}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${campus.isCurrent ? "bg-indigo-600" : "bg-gray-100 dark:bg-gray-700"}`}>
                        {campus.id === groupInfo?.headOfficeSchoolId
                          ? <Crown size={15} className={campus.isCurrent ? "text-white" : "text-amber-500"} />
                          : <School size={15} className={campus.isCurrent ? "text-white" : "text-gray-500 dark:text-gray-300 dark:text-gray-300"} />}
                      </div>
                      <div>
                        <div className="font-semibold text-sm text-gray-900 dark:text-white leading-tight">{campus.name}</div>
                        {campus.isCurrent && <div className="text-[10px] text-indigo-600 font-semibold">Current Campus</div>}
                        {campus.id === groupInfo?.headOfficeSchoolId && !campus.isCurrent && <div className="text-[10px] text-amber-600 font-semibold">Head Office</div>}
                      </div>
                    </div>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${STATUS_COLOR[campus.subscriptionStatus] ?? "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 dark:text-gray-300"}`}>
                      {campus.subscriptionStatus}
                    </span>
                  </div>
                  {campus.address && (
                    <div className="flex items-center gap-1 text-xs text-gray-400 dark:text-gray-300 mb-3">
                      <MapPin size={10} />{campus.address}
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-blue-50 rounded-lg px-3 py-2 text-center">
                      <div className="text-lg font-bold text-blue-700">{campus.studentCount.toLocaleString()}</div>
                      <div className="text-[10px] text-blue-500">Students</div>
                    </div>
                    <div className="bg-emerald-50 rounded-lg px-3 py-2 text-center">
                      <div className="text-lg font-bold text-emerald-700">{campus.staffCount.toLocaleString()}</div>
                      <div className="text-[10px] text-emerald-500">Staff</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* ── Comparison ── */}
        <TabsContent value="compare">
          <div className="rounded-2xl border overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-50 dark:bg-gray-700/50">
                <TableRow>
                  <TableHead>Campus</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Students</TableHead>
                  <TableHead className="text-right">Staff</TableHead>
                  <TableHead className="text-right">Ratio</TableHead>
                  <TableHead className="text-right">Share</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {campuses.map(campus => {
                  const ratio = campus.staffCount > 0 ? (campus.studentCount / campus.staffCount).toFixed(1) : "—";
                  const share = totals?.students ? Math.round((campus.studentCount / totals.students) * 100) : 0;
                  return (
                    <TableRow key={campus.id} className={campus.isCurrent ? "bg-indigo-50/60" : ""}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {campus.id === groupInfo?.headOfficeSchoolId && <Crown size={12} className="text-amber-500 shrink-0" />}
                          <span className="font-medium text-sm">{campus.name}</span>
                          {campus.isCurrent && <Badge variant="outline" className="text-[10px] border-indigo-300 text-indigo-600 h-4">You</Badge>}
                        </div>
                        {campus.address && <div className="text-xs text-gray-400 dark:text-gray-300 mt-0.5">{campus.address}</div>}
                      </TableCell>
                      <TableCell>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLOR[campus.subscriptionStatus] ?? "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 dark:text-gray-300"}`}>
                          {campus.subscriptionStatus}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-semibold">{campus.studentCount.toLocaleString()}</TableCell>
                      <TableCell className="text-right font-semibold">{campus.staffCount.toLocaleString()}</TableCell>
                      <TableCell className="text-right text-gray-500 dark:text-gray-300 dark:text-gray-300">{ratio}:1</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-16 h-1.5 rounded-full bg-gray-200 overflow-hidden">
                            <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${share}%` }} />
                          </div>
                          <span className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300 w-8">{share}%</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            {totals && (
              <div className="border-t bg-gray-50 dark:bg-gray-700/50 px-4 py-3 flex items-center justify-between text-sm font-semibold text-gray-700 dark:text-gray-300">
                <span>TOTAL ({totals.campuses} campuses)</span>
                <div className="flex gap-8">
                  <span>{totals.students.toLocaleString()} students</span>
                  <span>{totals.staff.toLocaleString()} staff</span>
                </div>
              </div>
            )}
          </div>
        </TabsContent>

        {/* ── Transfer Student ── */}
        <TabsContent value="transfer-student">
          <div>
            <div className="mb-5">
              <h2 className="font-bold text-gray-900 dark:text-white">Transfer Student to Another Campus</h2>
              <p className="text-sm text-gray-500 dark:text-gray-300 dark:text-gray-300 mt-0.5">Search for a student in this campus and move them to another campus in the group. Their academic record is preserved.</p>
            </div>
            {otherCampuses.length === 0 ? (
              <div className="text-center py-10 text-gray-400 dark:text-gray-300 text-sm">
                <AlertCircle size={28} className="mx-auto mb-2 opacity-30" />
                No other campuses available to transfer to.
              </div>
            ) : (
              <TransferWizard type="student" campuses={campuses} currentSchoolId={currentSchoolId} onDone={load} />
            )}
          </div>
        </TabsContent>

        {/* ── Transfer Staff ── */}
        <TabsContent value="transfer-staff">
          <div>
            <div className="mb-5">
              <h2 className="font-bold text-gray-900 dark:text-white">Transfer Staff to Another Campus</h2>
              <p className="text-sm text-gray-500 dark:text-gray-300 dark:text-gray-300 mt-0.5">Move a staff member from this campus to another campus in the group. Their salary history and records are preserved.</p>
            </div>
            {otherCampuses.length === 0 ? (
              <div className="text-center py-10 text-gray-400 dark:text-gray-300 text-sm">
                <AlertCircle size={28} className="mx-auto mb-2 opacity-30" />
                No other campuses available to transfer to.
              </div>
            ) : (
              <TransferWizard type="staff" campuses={campuses} currentSchoolId={currentSchoolId} onDone={load} />
            )}
          </div>
        </TabsContent>

        {/* ── Royalties ── */}
        <TabsContent value="royalties">
          {royaltyLoading ? (
            <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}</div>
          ) : (() => {
            const isHO = currentCampus?.id === groupInfo?.headOfficeSchoolId;
            const now = new Date();
            const thisMonth = now.getMonth() + 1;
            const thisYear = now.getFullYear();
            const thisMonthRecords = royaltyRecords.filter(r => r.month === thisMonth && r.year === thisYear);
            const collected = thisMonthRecords.filter(r => r.status === "paid").reduce((s, r) => s + r.amountPaid, 0);
            const outstanding = thisMonthRecords.filter(r => r.status !== "paid").reduce((s, r) => s + r.amountDue, 0);
            const overdueCount = royaltyRecords.filter(r => r.status === "overdue").length;
            const currency = royaltySettings?.currency ?? "PKR";

            return (
              <div className="space-y-6">
                {/* Notifications panel */}
                {notifications.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                        <Bell size={15} className="text-amber-500" />
                        Payment Reminders
                        {unreadCount > 0 && (
                          <span className="inline-flex items-center justify-center w-5 h-5 text-[10px] font-bold rounded-full bg-red-500 text-white">{unreadCount}</span>
                        )}
                      </h3>
                      {unreadCount > 0 && (
                        <Button variant="ghost" size="sm" onClick={markAllRead} disabled={markingAllRead} className="h-7 text-xs gap-1 text-gray-500 dark:text-gray-300 dark:text-gray-300">
                          <BellOff size={11} /> Mark all read
                        </Button>
                      )}
                    </div>
                    <div className="space-y-2">
                      {notifications.slice(0, 10).map(n => (
                        <div key={n.id}
                          className={`flex items-start gap-3 px-4 py-3 rounded-xl border transition-colors ${n.isRead ? "bg-gray-50 dark:bg-gray-700/50 border-gray-100 dark:border-gray-700 opacity-70" : n.type === "overdue" || n.type === "overdue_summary" ? "bg-red-50 border-red-200" : n.type === "payment_submitted" ? "bg-blue-50 border-blue-200" : "bg-amber-50 border-amber-200"}`}
                        >
                          <div className={`mt-0.5 shrink-0 w-6 h-6 rounded-full flex items-center justify-center ${n.type === "overdue" || n.type === "overdue_summary" ? "bg-red-500" : n.type === "payment_submitted" ? "bg-blue-500" : "bg-amber-500"}`}>
                            {n.type === "overdue" || n.type === "overdue_summary"
                              ? <XCircle size={12} className="text-white" />
                              : n.type === "payment_submitted"
                              ? <CheckCircle2 size={12} className="text-white" />
                              : <Clock size={12} className="text-white" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className={`text-sm font-semibold ${n.isRead ? "text-gray-500 dark:text-gray-300 dark:text-gray-300" : n.type === "overdue" || n.type === "overdue_summary" ? "text-red-800" : n.type === "payment_submitted" ? "text-blue-800" : "text-amber-800"}`}>{n.title}</p>
                                <p className={`text-xs mt-0.5 ${n.isRead ? "text-gray-400 dark:text-gray-300" : "text-gray-600 dark:text-gray-300 dark:text-gray-300"}`}>{n.message}</p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="text-[10px] text-gray-400 dark:text-gray-300 whitespace-nowrap">
                                  {new Date(n.createdAt).toLocaleDateString()}
                                </span>
                                {!n.isRead && (
                                  <button onClick={() => markOneRead(n.id)}
                                    className="w-2 h-2 rounded-full bg-indigo-500 shrink-0 hover:bg-indigo-700 transition-colors"
                                    title="Mark as read"
                                  />
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                      {notifications.length > 10 && (
                        <p className="text-xs text-gray-400 dark:text-gray-300 text-center pt-1">Showing 10 of {notifications.length} notifications</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Summary cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Card className="border shadow-sm dark:shadow-gray-900/20">
                    <CardContent className="p-5 flex items-center gap-4">
                      <div className="p-2.5 rounded-xl bg-emerald-600"><Banknote size={18} className="text-white" /></div>
                      <div>
                        <div className="text-2xl font-bold text-gray-900 dark:text-white">{currency} {collected.toLocaleString()}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">Collected This Month</div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="border shadow-sm dark:shadow-gray-900/20">
                    <CardContent className="p-5 flex items-center gap-4">
                      <div className="p-2.5 rounded-xl bg-amber-500"><Clock size={18} className="text-white" /></div>
                      <div>
                        <div className="text-2xl font-bold text-gray-900 dark:text-white">{currency} {outstanding.toLocaleString()}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">Outstanding This Month</div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="border shadow-sm dark:shadow-gray-900/20">
                    <CardContent className="p-5 flex items-center gap-4">
                      <div className="p-2.5 rounded-xl bg-red-500"><XCircle size={18} className="text-white" /></div>
                      <div>
                        <div className="text-2xl font-bold text-gray-900 dark:text-white">{overdueCount}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">Overdue Records</div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Head-office settings & generate panel */}
                {isHO && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {/* Settings */}
                    <Card className="border shadow-sm dark:shadow-gray-900/20">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-semibold flex items-center gap-2">
                          <Settings2 size={15} className="text-indigo-600" /> Royalty Settings
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <Label className="text-xs">Type</Label>
                            <Select value={settingsForm.royaltyType} onValueChange={v => setSettingsForm(f => ({ ...f, royaltyType: v }))}>
                              <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="fixed">Fixed Per Campus</SelectItem>
                                <SelectItem value="per_student">Per Student</SelectItem>
                                <SelectItem value="pct_student_fee">% of Student Fee After Discount</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs">Amount</Label>
                            <Input className="h-8 text-xs" type="number" placeholder="0" value={settingsForm.amount} onChange={e => setSettingsForm(f => ({ ...f, amount: e.target.value }))} />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs">Currency</Label>
                            <Input className="h-8 text-xs" placeholder="PKR" value={settingsForm.currency} onChange={e => setSettingsForm(f => ({ ...f, currency: e.target.value }))} />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs">Due Day (1–28)</Label>
                            <Input className="h-8 text-xs" type="number" min={1} max={28} value={settingsForm.dueDayOfMonth} onChange={e => setSettingsForm(f => ({ ...f, dueDayOfMonth: e.target.value }))} />
                          </div>
                          <div className="space-y-1.5 col-span-2">
                            <Label className="text-xs flex items-center gap-1"><Bell size={11} className="text-amber-500" /> Reminder Window (days before due)</Label>
                            <Input className="h-8 text-xs" type="number" min={1} max={30} placeholder="3" value={settingsForm.reminderDays} onChange={e => setSettingsForm(f => ({ ...f, reminderDays: e.target.value }))} />
                            <p className="text-[10px] text-gray-400 dark:text-gray-300">Campuses will receive a reminder notification this many days before their payment is due.</p>
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Notes (optional)</Label>
                          <Textarea className="text-xs min-h-[56px]" placeholder="Any notes about this royalty arrangement…" value={settingsForm.notes} onChange={e => setSettingsForm(f => ({ ...f, notes: e.target.value }))} />
                        </div>
                        <Button size="sm" onClick={saveSettings} disabled={settingsSaving} className="bg-indigo-600 hover:bg-indigo-700 w-full">
                          {settingsSaving ? "Saving…" : "Save Settings"}
                        </Button>
                      </CardContent>
                    </Card>

                    {/* Generate */}
                    <Card className="border shadow-sm dark:shadow-gray-900/20">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-semibold flex items-center gap-2">
                          <Zap size={15} className="text-amber-500" /> Generate Royalty Records
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <p className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">
                          Generate royalty records for all branch campuses for the current month ({MONTH_NAMES[thisMonth - 1]} {thisYear}).
                          Campuses that already have a record for this month will be skipped.
                        </p>
                        {!royaltySettings && (
                          <div className="flex items-center gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                            <AlertCircle size={13} /> Configure royalty settings first before generating records.
                          </div>
                        )}
                        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl border p-3 text-xs text-gray-700 dark:text-gray-300 space-y-1">
                          {royaltySettings ? (
                            <>
                              <div className="flex justify-between"><span className="text-gray-400 dark:text-gray-300">Type</span><span className="font-medium">
                                {royaltySettings.royaltyType === "per_student" ? "Per Student"
                                  : royaltySettings.royaltyType === "pct_student_fee" ? "% of Student Fee After Discount"
                                  : "Fixed Per Campus"}
                              </span></div>
                              <div className="flex justify-between"><span className="text-gray-400 dark:text-gray-300">Rate</span><span className="font-medium">
                                {royaltySettings.royaltyType === "pct_student_fee"
                                  ? `${royaltySettings.amount}% of net student fees`
                                  : `${royaltySettings.currency} ${royaltySettings.amount.toLocaleString()}${royaltySettings.royaltyType === "per_student" ? " / student" : " / campus"}`}
                              </span></div>
                              <div className="flex justify-between"><span className="text-gray-400 dark:text-gray-300">Due Day</span><span className="font-medium">Day {royaltySettings.dueDayOfMonth} of each month</span></div>
                            </>
                          ) : (
                            <div className="text-gray-400 dark:text-gray-300 italic">No settings configured yet.</div>
                          )}
                        </div>
                        <Button size="sm" onClick={generateRecords} disabled={generating || !royaltySettings} className="bg-amber-500 hover:bg-amber-600 text-white w-full gap-1.5">
                          <Zap size={13} />{generating ? "Generating…" : `Generate for ${MONTH_NAMES[thisMonth - 1]} ${thisYear}`}
                        </Button>
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* Head-office: Unconfirmed Payments section */}
                {isHO && (() => {
                  const unconfirmed = royaltyRecords.filter(r => r.status === "submitted");
                  if (!unconfirmed.length) return null;
                  return (
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-3">
                        <AlertCircle size={15} className="text-orange-500" />
                        Unconfirmed Payments
                        <span className="ml-1 bg-orange-100 text-orange-700 text-[10px] font-bold px-1.5 py-0.5 rounded-full">{unconfirmed.length}</span>
                      </h3>
                      <div className="space-y-3">
                        {unconfirmed.map(record => (
                          <div key={record.id} className="border border-orange-200 bg-orange-50 rounded-xl p-4">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="font-semibold text-sm text-gray-900 dark:text-white">{record.campusName}</span>
                                  <span className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">— {MONTH_NAMES[record.month - 1]} {record.year}</span>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1 text-xs text-gray-600 dark:text-gray-300 dark:text-gray-300">
                                  <div><span className="text-gray-400 dark:text-gray-300">Amount Due</span><br /><span className="font-semibold">{currency} {record.amountDue.toLocaleString()}</span></div>
                                  <div><span className="text-gray-400 dark:text-gray-300">Submitted</span><br /><span className="font-semibold">{currency} {record.submittedAmount?.toLocaleString() ?? "—"}</span></div>
                                  <div><span className="text-gray-400 dark:text-gray-300">Reference</span><br /><span className="font-mono">{record.submittedRef ?? "—"}</span></div>
                                  <div><span className="text-gray-400 dark:text-gray-300">Date</span><br /><span>{record.submittedDate ?? "—"}</span></div>
                                </div>
                                {record.notes?.startsWith("Receipt:") && (
                                  <div className="mt-1 text-xs text-indigo-600 truncate">{record.notes}</div>
                                )}
                              </div>
                              <div className="flex gap-2 shrink-0">
                                <Button size="sm" variant="outline" className="h-7 text-xs gap-1 border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                                  disabled={approveSaving && approveRecord?.id === record.id}
                                  onClick={() => approvePayment(record)}>
                                  <CheckCircle2 size={11} /> {approveSaving && approveRecord?.id === record.id ? "…" : "Approve"}
                                </Button>
                                <Button size="sm" variant="outline" className="h-7 text-xs gap-1 border-red-300 text-red-600 hover:bg-red-50"
                                  onClick={() => { setRejectRecord(record); setRejectNotes(""); setRejectOpen(true); }}>
                                  <XCircle size={11} /> Reject
                                </Button>
                                <Button size="sm" variant="ghost" className="h-7 text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300"
                                  onClick={() => openHistory(record)}>
                                  History
                                </Button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* Records table */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                      <CalendarDays size={15} className="text-indigo-500" />
                      {isHO ? "All Campus Royalty Records" : "My Royalty Records"}
                    </h3>
                    <Button variant="outline" size="sm" onClick={loadRoyalty} className="gap-1.5 h-7 text-xs"><RefreshCw size={11} /> Refresh</Button>
                  </div>
                  {royaltyRecords.length === 0 ? (
                    <div className="text-center py-14 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-2xl text-gray-400 dark:text-gray-300">
                      <DollarSign size={36} className="mx-auto mb-3 opacity-25" />
                      <p className="font-medium">No royalty records yet</p>
                      {isHO && <p className="text-sm mt-1">Configure settings and click "Generate" to create this month's records.</p>}
                    </div>
                  ) : (
                    <div className="rounded-2xl border overflow-hidden">
                      <Table>
                        <TableHeader className="bg-gray-50 dark:bg-gray-700/50">
                          <TableRow>
                            {isHO && <TableHead>Campus</TableHead>}
                            <TableHead>Period</TableHead>
                            <TableHead className="text-right">Amount Due</TableHead>
                            <TableHead>Due Date</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Paid On</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {royaltyRecords.map(record => (
                            <TableRow key={record.id}>
                              {isHO && (
                                <TableCell className="font-medium text-sm">{record.campusName}</TableCell>
                              )}
                              <TableCell className="text-sm">{MONTH_NAMES[record.month - 1]} {record.year}</TableCell>
                              <TableCell className="text-right font-semibold text-sm">{currency} {record.amountDue.toLocaleString()}</TableCell>
                              <TableCell className="text-sm text-gray-500 dark:text-gray-300 dark:text-gray-300">{record.dueDate ?? "—"}</TableCell>
                              <TableCell>
                                {record.status === "paid" && (
                                  <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-medium"><CheckCheck size={10} /> Paid</span>
                                )}
                                {record.status === "pending" && (
                                  <div className="space-y-1">
                                    <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-medium"><Clock size={10} /> Pending</span>
                                    {!isHO && record.rejectionNotes && (
                                      <div className="text-[10px] text-red-600 max-w-[160px]">Rejected: {record.rejectionNotes}</div>
                                    )}
                                  </div>
                                )}
                                {record.status === "overdue" && (
                                  <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-medium"><XCircle size={10} /> Overdue</span>
                                )}
                                {record.status === "submitted" && (
                                  <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-medium"><Clock size={10} /> Pending Review</span>
                                )}
                              </TableCell>
                              <TableCell className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">
                                {record.paidAt ? new Date(record.paidAt).toLocaleDateString() : "—"}
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  {/* Branch actions */}
                                  {!isHO && (record.status === "pending" || record.status === "overdue") && (
                                    <Button size="sm" variant="outline" className="h-7 text-xs gap-1 border-blue-300 text-blue-700 hover:bg-blue-50"
                                      onClick={() => { setSubmitRecord(record); setSubmitForm({ ref: "", paymentDate: "", amount: String(record.amountDue), receiptUrl: "" }); setSubmitOpen(true); }}>
                                      <Banknote size={11} /> Submit Payment
                                    </Button>
                                  )}
                                  {/* HO actions on non-submitted, non-paid records */}
                                  {isHO && record.status !== "paid" && record.status !== "submitted" && (
                                    <Button size="sm" variant="outline" className="h-7 text-xs gap-1 border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                                      onClick={() => { setMarkPaidRecord(record); setMarkPaidAmount(String(record.amountDue)); setMarkPaidNotes(""); setMarkPaidOpen(true); }}>
                                      <CheckCheck size={11} /> Mark Paid
                                    </Button>
                                  )}
                                  {/* History button (both sides) */}
                                  <Button size="sm" variant="ghost" className="h-7 text-xs text-gray-400 dark:text-gray-300 hover:text-gray-700 dark:text-gray-300"
                                    onClick={() => openHistory(record)}>
                                    History
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </TabsContent>
      </Tabs>

      {/* ── Mark Paid Dialog ── */}
      <Dialog open={markPaidOpen} onOpenChange={setMarkPaidOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCheck size={16} className="text-emerald-600" /> Mark Royalty as Paid
            </DialogTitle>
          </DialogHeader>
          {markPaidRecord && (
            <div className="space-y-4 py-2">
              <div className="bg-gray-50 dark:bg-gray-700/50 border rounded-xl px-4 py-3 text-sm space-y-1">
                <div className="flex justify-between"><span className="text-gray-400 dark:text-gray-300">Campus</span><span className="font-medium">{markPaidRecord.campusName}</span></div>
                <div className="flex justify-between"><span className="text-gray-400 dark:text-gray-300">Period</span><span className="font-medium">{MONTH_NAMES[markPaidRecord.month - 1]} {markPaidRecord.year}</span></div>
                <div className="flex justify-between"><span className="text-gray-400 dark:text-gray-300">Amount Due</span><span className="font-semibold">{royaltySettings?.currency ?? "PKR"} {markPaidRecord.amountDue.toLocaleString()}</span></div>
              </div>
              <div className="space-y-1.5">
                <Label>Amount Received</Label>
                <Input type="number" value={markPaidAmount} onChange={e => setMarkPaidAmount(e.target.value)} placeholder={String(markPaidRecord.amountDue)} />
              </div>
              <div className="space-y-1.5">
                <Label>Notes (optional)</Label>
                <Input value={markPaidNotes} onChange={e => setMarkPaidNotes(e.target.value)} placeholder="Payment reference, method…" />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setMarkPaidOpen(false)}>Cancel</Button>
            <Button onClick={markPaid} disabled={markPaidSaving} className="bg-emerald-600 hover:bg-emerald-700">
              {markPaidSaving ? "Saving…" : "Confirm Payment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Submit Payment Dialog (branch) ── */}
      <Dialog open={submitOpen} onOpenChange={setSubmitOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Banknote size={16} className="text-blue-600" /> Submit Payment Evidence
            </DialogTitle>
          </DialogHeader>
          {submitRecord && (
            <div className="space-y-4 py-2">
              <div className="bg-gray-50 dark:bg-gray-700/50 border rounded-xl px-4 py-3 text-sm space-y-1">
                <div className="flex justify-between"><span className="text-gray-400 dark:text-gray-300">Period</span><span className="font-medium">{MONTH_NAMES[submitRecord.month - 1]} {submitRecord.year}</span></div>
                <div className="flex justify-between"><span className="text-gray-400 dark:text-gray-300">Amount Due</span><span className="font-semibold">{royaltySettings?.currency ?? "PKR"} {submitRecord.amountDue.toLocaleString()}</span></div>
              </div>
              <div className="space-y-1.5">
                <Label>Payment Reference <span className="text-red-500">*</span></Label>
                <Input placeholder="Transaction ID, cheque no., etc." value={submitForm.ref} onChange={e => setSubmitForm(f => ({ ...f, ref: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Payment Date <span className="text-red-500">*</span></Label>
                <Input type="date" value={submitForm.paymentDate} onChange={e => setSubmitForm(f => ({ ...f, paymentDate: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Amount Paid <span className="text-red-500">*</span></Label>
                <Input type="number" placeholder={String(submitRecord.amountDue)} value={submitForm.amount} onChange={e => setSubmitForm(f => ({ ...f, amount: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Receipt URL (optional)</Label>
                <Input placeholder="https://…" value={submitForm.receiptUrl} onChange={e => setSubmitForm(f => ({ ...f, receiptUrl: e.target.value }))} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSubmitOpen(false)}>Cancel</Button>
            <Button onClick={submitPayment} disabled={submitSaving || !submitForm.ref.trim() || !submitForm.paymentDate || !submitForm.amount} className="bg-blue-600 hover:bg-blue-700">
              {submitSaving ? "Submitting…" : "Submit Payment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Reject Payment Dialog (HO) ── */}
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <XCircle size={16} className="text-red-500" /> Reject Payment Submission
            </DialogTitle>
          </DialogHeader>
          {rejectRecord && (
            <div className="space-y-4 py-2">
              <div className="bg-gray-50 dark:bg-gray-700/50 border rounded-xl px-4 py-3 text-sm space-y-1">
                <div className="flex justify-between"><span className="text-gray-400 dark:text-gray-300">Campus</span><span className="font-medium">{rejectRecord.campusName}</span></div>
                <div className="flex justify-between"><span className="text-gray-400 dark:text-gray-300">Period</span><span className="font-medium">{MONTH_NAMES[rejectRecord.month - 1]} {rejectRecord.year}</span></div>
                <div className="flex justify-between"><span className="text-gray-400 dark:text-gray-300">Submitted</span><span className="font-semibold">{royaltySettings?.currency ?? "PKR"} {rejectRecord.submittedAmount?.toLocaleString() ?? "—"}</span></div>
                <div className="flex justify-between"><span className="text-gray-400 dark:text-gray-300">Reference</span><span className="font-mono text-xs">{rejectRecord.submittedRef ?? "—"}</span></div>
              </div>
              <div className="space-y-1.5">
                <Label>Reason for Rejection <span className="text-red-500">*</span></Label>
                <Textarea placeholder="Explain why this payment evidence is being rejected…" className="min-h-[80px]" value={rejectNotes} onChange={e => setRejectNotes(e.target.value)} />
              </div>
              <p className="text-xs text-gray-400 dark:text-gray-300">The record will return to "Pending" status and the branch can resubmit.</p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectOpen(false)}>Cancel</Button>
            <Button onClick={rejectPayment} disabled={rejectSaving || !rejectNotes.trim()} className="bg-red-600 hover:bg-red-700">
              {rejectSaving ? "Rejecting…" : "Reject Submission"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Payment History Dialog ── */}
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CalendarDays size={16} className="text-indigo-500" /> Payment History
              {historyRecord && <span className="text-sm font-normal text-gray-500 dark:text-gray-300 dark:text-gray-300 ml-1">— {historyRecord.campusName} · {MONTH_NAMES[historyRecord.month - 1]} {historyRecord.year}</span>}
            </DialogTitle>
          </DialogHeader>
          <div className="py-2">
            {historyLoading ? (
              <div className="space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-14 w-full rounded-lg" />)}</div>
            ) : historyLogs.length === 0 ? (
              <div className="text-center py-8 text-gray-400 dark:text-gray-300 text-sm">
                <Clock size={24} className="mx-auto mb-2 opacity-30" />
                No payment history yet
              </div>
            ) : (
              <div className="space-y-2">
                {historyLogs.map(log => {
                  const icon = log.action === "approved" ? <CheckCircle2 size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                    : log.action === "rejected" ? <XCircle size={14} className="text-red-500 shrink-0 mt-0.5" />
                    : log.action === "submitted" ? <Banknote size={14} className="text-blue-500 shrink-0 mt-0.5" />
                    : <CheckCheck size={14} className="text-emerald-600 shrink-0 mt-0.5" />;
                  const label = log.action === "approved" ? "Approved" : log.action === "rejected" ? "Rejected" : log.action === "submitted" ? "Payment Submitted" : "Marked Paid";
                  const color = log.action === "approved" || log.action === "marked_paid" ? "border-emerald-200 bg-emerald-50"
                    : log.action === "rejected" ? "border-red-200 bg-red-50"
                    : "border-blue-200 bg-blue-50";
                  return (
                    <div key={log.id} className={`rounded-xl border px-4 py-3 ${color}`}>
                      <div className="flex items-start gap-2">
                        {icon}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-sm text-gray-900 dark:text-white">{label}</span>
                            <span className="text-[10px] text-gray-400 dark:text-gray-300 shrink-0">{new Date(log.createdAt).toLocaleString()}</span>
                          </div>
                          {log.actorName && <div className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">by {log.actorName}</div>}
                          {log.amount != null && <div className="text-xs text-gray-600 dark:text-gray-300 dark:text-gray-300 mt-0.5">Amount: {log.amount.toLocaleString()} {log.ref ? `· Ref: ${log.ref}` : ""}{log.paymentDate ? ` · Date: ${log.paymentDate}` : ""}</div>}
                          {log.notes && <div className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300 mt-0.5 italic">{log.notes}</div>}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setHistoryOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Add Campus Dialog ── */}
      <Dialog open={addCampusOpen} onOpenChange={setAddCampusOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 size={18} className="text-indigo-600" />
              Add New Campus
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Campus Name <span className="text-red-500">*</span></Label>
              <Input
                placeholder="e.g. North Campus, Branch II…"
                value={campusForm.name}
                onChange={e => setCampusForm(f => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Address</Label>
              <Input
                placeholder="Street, City"
                value={campusForm.address}
                onChange={e => setCampusForm(f => ({ ...f, address: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input
                  placeholder="+92 300 0000000"
                  value={campusForm.phone}
                  onChange={e => setCampusForm(f => ({ ...f, phone: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input
                  placeholder="campus@school.com"
                  value={campusForm.email}
                  onChange={e => setCampusForm(f => ({ ...f, email: e.target.value }))}
                />
              </div>
            </div>
            <p className="text-xs text-gray-400 dark:text-gray-300">The new campus will be created with a trial subscription and automatically added to your group: <span className="font-semibold text-gray-600 dark:text-gray-300 dark:text-gray-300">{groupInfo?.name}</span>.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddCampusOpen(false)}>Cancel</Button>
            <Button
              onClick={addCampus}
              disabled={!campusForm.name.trim() || campusSaving}
              className="bg-indigo-600 hover:bg-indigo-700"
            >
              {campusSaving ? "Creating…" : "Create Campus"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
