import { useState, useEffect, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  CheckCheck, Clock, XCircle, RefreshCw, CalendarDays,
  DollarSign, AlertCircle, Building2, Crown, TrendingUp, History,
  CheckCircle2, Info, ChevronRight,
} from "lucide-react";

interface RoyaltySettings {
  id: string; groupId: string; royaltyType: string; amount: number;
  currency: string; dueDayOfMonth: number; notes?: string;
}
interface RoyaltyRecord {
  id: string; groupId: string; schoolId: string; campusName: string;
  month: number; year: number; amountDue: number; amountPaid: number;
  status: string; dueDate?: string; paidAt?: string; notes?: string;
  submittedRef?: string; submittedDate?: string; submittedAmount?: number;
  submittedAt?: string; rejectionNotes?: string;
}
interface PaymentLog {
  id: string; recordId: string; action: string; actorName?: string;
  amount?: number; ref?: string; paymentDate?: string; notes?: string; createdAt: string;
}

const MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

const ROYALTY_TYPE_LABEL: Record<string, string> = {
  fixed: "Fixed Per Campus",
  per_student: "Per Student",
  pct_student_fee: "% of Student Fee After Discount",
};

function StatusBadge({ status, rejectionNotes }: { status: string; rejectionNotes?: string }) {
  if (status === "paid")
    return <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 font-semibold"><CheckCheck size={11} /> Paid</span>;
  if (status === "submitted")
    return <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-blue-100 text-blue-700 font-semibold"><Clock size={11} /> Pending Review</span>;
  if (status === "overdue")
    return (
      <div className="space-y-1">
        <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-red-100 text-red-700 font-semibold"><XCircle size={11} /> Overdue</span>
        {rejectionNotes && <div className="text-[10px] text-red-600 max-w-[180px]">Rejected: {rejectionNotes}</div>}
      </div>
    );
  return (
    <div className="space-y-1">
      <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-amber-100 text-amber-700 font-semibold"><Clock size={11} /> Pending</span>
      {rejectionNotes && <div className="text-[10px] text-red-600 max-w-[180px]">Rejected: {rejectionNotes}</div>}
    </div>
  );
}

export default function BranchRoyaltiesPage() {
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [groupInfo, setGroupInfo] = useState<{ id: string; name: string; code: string; headOfficeSchoolId?: string } | null | undefined>(undefined);
  const [isHeadOffice, setIsHeadOffice] = useState(false);
  const [settings, setSettings] = useState<RoyaltySettings | null>(null);
  const [records, setRecords] = useState<RoyaltyRecord[]>([]);
  const [filterYear, setFilterYear] = useState(new Date().getFullYear());

  // Submit payment
  const [submitOpen, setSubmitOpen] = useState(false);
  const [submitRecord, setSubmitRecord] = useState<RoyaltyRecord | null>(null);
  const [submitForm, setSubmitForm] = useState({ ref: "", paymentDate: "", amount: "", receiptUrl: "" });
  const [submitSaving, setSubmitSaving] = useState(false);

  // History
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyRecord, setHistoryRecord] = useState<RoyaltyRecord | null>(null);
  const [historyLogs, setHistoryLogs] = useState<PaymentLog[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [groupRes, settingsRes, recordsRes] = await Promise.all([
        fetch("/api/campus/group-info"),
        fetch("/api/campus/royalty/settings"),
        fetch("/api/campus/royalty/records"),
      ]);
      const gi = groupRes.ok ? await groupRes.json() : null;
      setGroupInfo(gi);

      // Determine if head office
      const meRes = await fetch("/api/me");
      if (meRes.ok) {
        const me = await meRes.json();
        setIsHeadOffice(!gi || gi.headOfficeSchoolId === me.activeSchoolId);
      }

      setSettings(settingsRes.ok ? await settingsRes.json() : null);
      setRecords(recordsRes.ok ? await recordsRes.json() : []);
    } catch {
      toast({ title: "Failed to load royalties", variant: "destructive" });
    }
    setLoading(false);
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  async function submitPayment() {
    if (!submitRecord || !submitForm.ref.trim() || !submitForm.paymentDate || !submitForm.amount) return;
    setSubmitSaving(true);
    try {
      const r = await fetch(`/api/campus/royalty/records/${submitRecord.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ref: submitForm.ref.trim(),
          paymentDate: submitForm.paymentDate,
          amount: parseFloat(submitForm.amount),
          receiptUrl: submitForm.receiptUrl.trim() || undefined,
        }),
      });
      if (!r.ok) throw new Error(await r.text());
      toast({ title: "Payment submitted", description: "Head office will review and confirm your payment." });
      setSubmitOpen(false);
      load();
    } catch (err) {
      toast({ title: "Failed to submit payment", description: String(err), variant: "destructive" });
    }
    setSubmitSaving(false);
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

  if (loading) {
    return (
      <div className="p-6 max-w-4xl space-y-4">
        <Skeleton className="h-10 w-48 rounded-xl" />
        <div className="grid grid-cols-3 gap-4">{[1,2,3].map(i => <Skeleton key={i} className="h-24 rounded-xl" />)}</div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  // Not in any campus group
  if (groupInfo === null) {
    return (
      <div className="p-6 max-w-xl">
        <div className="flex items-center gap-2 mb-6">
          <DollarSign className="text-indigo-600" size={22} />
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">My Royalties</h1>
        </div>
        <div className="text-center py-16 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-2xl text-gray-400 dark:text-gray-300">
          <AlertCircle size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium text-lg">Not in a campus group</p>
          <p className="text-sm mt-1 max-w-sm mx-auto">This school hasn't been added to a campus group. Contact your platform administrator.</p>
        </div>
      </div>
    );
  }

  // Head office doesn't need this page
  if (isHeadOffice) {
    return (
      <div className="p-6 max-w-xl">
        <div className="flex items-center gap-2 mb-6">
          <DollarSign className="text-indigo-600" size={22} />
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">My Royalties</h1>
        </div>
        <div className="text-center py-16 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-2xl text-gray-400 dark:text-gray-300">
          <Crown size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium text-lg">Head Office View</p>
          <p className="text-sm mt-1 max-w-sm mx-auto">As head office, manage all royalties from the Multi-Campus → Royalties tab.</p>
          <Button variant="outline" className="mt-4 gap-1.5" onClick={() => window.location.href = "/multi-campus"}>
            Go to Multi-Campus <ChevronRight size={14} />
          </Button>
        </div>
      </div>
    );
  }

  const currency = settings?.currency ?? "PKR";
  const now = new Date();
  const thisYear = now.getFullYear();

  // Stats
  const yearRecords = records.filter(r => r.year === filterYear);
  const totalPaid = yearRecords.filter(r => r.status === "paid").reduce((s, r) => s + r.amountPaid, 0);
  const totalOutstanding = records.filter(r => r.status !== "paid" && r.status !== "submitted").reduce((s, r) => s + r.amountDue, 0);
  const overdueCount = records.filter(r => r.status === "overdue").length;
  const pendingReviewCount = records.filter(r => r.status === "submitted").length;

  // Years available for filter
  const years = Array.from(new Set(records.map(r => r.year))).sort((a, b) => b - a);
  if (!years.includes(thisYear)) years.unshift(thisYear);

  return (
    <div className="p-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <DollarSign className="text-indigo-600" size={22} />
            My Royalties
          </h1>
          <div className="flex items-center gap-2 mt-1">
            <Building2 size={13} className="text-gray-400 dark:text-gray-300" />
            <span className="text-sm text-gray-500 dark:text-gray-300 dark:text-gray-300">Group:</span>
            <span className="font-semibold text-gray-700 dark:text-gray-300 text-sm">{groupInfo.name}</span>
            <span className="text-xs font-mono text-gray-400 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded">{groupInfo.code}</span>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={load} className="gap-1.5 h-8 text-xs">
          <RefreshCw size={12} /> Refresh
        </Button>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="border shadow-sm dark:shadow-gray-900/20">
          <CardContent className="p-5 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-600 shrink-0"><CheckCheck size={16} className="text-white" /></div>
            <div className="min-w-0">
              <div className="text-xl font-bold text-gray-900 dark:text-white truncate">{currency} {totalPaid.toLocaleString()}</div>
              <div className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">Paid in {filterYear}</div>
            </div>
          </CardContent>
        </Card>
        <Card className="border shadow-sm dark:shadow-gray-900/20">
          <CardContent className="p-5 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500 shrink-0"><Clock size={16} className="text-white" /></div>
            <div className="min-w-0">
              <div className="text-xl font-bold text-gray-900 dark:text-white truncate">{currency} {totalOutstanding.toLocaleString()}</div>
              <div className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">Outstanding</div>
            </div>
          </CardContent>
        </Card>
        <Card className="border shadow-sm dark:shadow-gray-900/20">
          <CardContent className="p-5 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-red-500 shrink-0"><XCircle size={16} className="text-white" /></div>
            <div className="min-w-0">
              <div className="text-xl font-bold text-gray-900 dark:text-white">{overdueCount}</div>
              <div className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">Overdue</div>
            </div>
          </CardContent>
        </Card>
        <Card className="border shadow-sm dark:shadow-gray-900/20">
          <CardContent className="p-5 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500 shrink-0"><TrendingUp size={16} className="text-white" /></div>
            <div className="min-w-0">
              <div className="text-xl font-bold text-gray-900 dark:text-white">{pendingReviewCount}</div>
              <div className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">Pending Review</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Royalty rate info */}
      {settings && (
        <Card className="border shadow-sm dark:shadow-gray-900/20 mb-6 bg-indigo-50 border-indigo-200">
          <CardContent className="p-4 flex items-start gap-3">
            <Info size={16} className="text-indigo-500 shrink-0 mt-0.5" />
            <div className="text-sm text-indigo-800 space-y-0.5">
              <span className="font-semibold">Royalty Rate: </span>
              <span>{ROYALTY_TYPE_LABEL[settings.royaltyType] ?? settings.royaltyType}</span>
              {settings.royaltyType !== "pct_student_fee" && (
                <span> — {currency} {settings.amount.toLocaleString()}{settings.royaltyType === "per_student" ? " per student" : ""}</span>
              )}
              {settings.royaltyType === "pct_student_fee" && (
                <span> — {settings.amount}%</span>
              )}
              <span className="text-indigo-600 ml-2">· Due on day {settings.dueDayOfMonth} of each month</span>
              {settings.notes && <div className="text-indigo-600 text-xs mt-0.5 italic">{settings.notes}</div>}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Records table */}
      <Card className="border shadow-sm dark:shadow-gray-900/20">
        <CardHeader className="pb-3 flex-row items-center justify-between">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <CalendarDays size={16} className="text-indigo-500" />
            Payment Records
          </CardTitle>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">Year:</span>
            <select
              className="text-xs border rounded-lg px-2 py-1 bg-white dark:bg-gray-800 focus:outline-none focus:ring-1 focus:ring-indigo-400"
              value={filterYear}
              onChange={e => setFilterYear(Number(e.target.value))}
            >
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {yearRecords.length === 0 ? (
            <div className="text-center py-14 text-gray-400 dark:text-gray-300">
              <DollarSign size={36} className="mx-auto mb-3 opacity-25" />
              <p className="font-medium">No records for {filterYear}</p>
              <p className="text-sm mt-1 text-gray-400 dark:text-gray-300">Records are generated each month by your head office.</p>
            </div>
          ) : (
            <div className="rounded-b-2xl overflow-hidden">
              <Table>
                <TableHeader className="bg-gray-50 dark:bg-gray-700/50">
                  <TableRow>
                    <TableHead>Period</TableHead>
                    <TableHead className="text-right">Amount Due</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Paid On</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {yearRecords
                    .sort((a, b) => b.month - a.month)
                    .map(record => (
                    <TableRow key={record.id}>
                      <TableCell className="font-medium text-sm">
                        {MONTH_NAMES[record.month - 1]} {record.year}
                      </TableCell>
                      <TableCell className="text-right font-semibold text-sm">
                        {currency} {record.amountDue.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-sm text-gray-500 dark:text-gray-300 dark:text-gray-300">
                        {record.dueDate ?? "—"}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={record.status} rejectionNotes={record.rejectionNotes} />
                      </TableCell>
                      <TableCell className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">
                        {record.paidAt ? new Date(record.paidAt).toLocaleDateString() : "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {(record.status === "pending" || record.status === "overdue") && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs gap-1 border-blue-300 text-blue-700 hover:bg-blue-50"
                              onClick={() => {
                                setSubmitRecord(record);
                                setSubmitForm({ ref: "", paymentDate: "", amount: String(record.amountDue), receiptUrl: "" });
                                setSubmitOpen(true);
                              }}
                            >
                              <DollarSign size={11} /> Submit Payment
                            </Button>
                          )}
                          {record.status === "submitted" && (
                            <span className="text-xs text-blue-500 italic">Awaiting HO review…</span>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 text-xs gap-1 text-gray-400 dark:text-gray-300 hover:text-gray-700 dark:text-gray-300"
                            onClick={() => openHistory(record)}
                          >
                            <History size={11} /> History
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Submit Payment Dialog */}
      <Dialog open={submitOpen} onOpenChange={setSubmitOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <DollarSign size={16} className="text-blue-600" /> Submit Payment Evidence
            </DialogTitle>
          </DialogHeader>
          {submitRecord && (
            <div className="space-y-4 py-2">
              <div className="bg-gray-50 dark:bg-gray-700/50 border rounded-xl px-4 py-3 text-sm space-y-1">
                <div className="flex justify-between">
                  <span className="text-gray-400 dark:text-gray-300">Period</span>
                  <span className="font-medium">{MONTH_NAMES[submitRecord.month - 1]} {submitRecord.year}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400 dark:text-gray-300">Amount Due</span>
                  <span className="font-semibold">{currency} {submitRecord.amountDue.toLocaleString()}</span>
                </div>
                {submitRecord.dueDate && (
                  <div className="flex justify-between">
                    <span className="text-gray-400 dark:text-gray-300">Due Date</span>
                    <span>{submitRecord.dueDate}</span>
                  </div>
                )}
                {submitRecord.rejectionNotes && (
                  <div className="mt-2 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    <span className="font-semibold">Previous rejection: </span>{submitRecord.rejectionNotes}
                  </div>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>Payment Reference <span className="text-red-500">*</span></Label>
                <Input
                  placeholder="Transaction ID, cheque no., transfer ref…"
                  value={submitForm.ref}
                  onChange={e => setSubmitForm(f => ({ ...f, ref: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Payment Date <span className="text-red-500">*</span></Label>
                <Input
                  type="date"
                  value={submitForm.paymentDate}
                  onChange={e => setSubmitForm(f => ({ ...f, paymentDate: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Amount Paid <span className="text-red-500">*</span></Label>
                <Input
                  type="number"
                  placeholder={String(submitRecord.amountDue)}
                  value={submitForm.amount}
                  onChange={e => setSubmitForm(f => ({ ...f, amount: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Receipt URL <span className="text-gray-400 dark:text-gray-300 text-xs">(optional)</span></Label>
                <Input
                  placeholder="https://…"
                  value={submitForm.receiptUrl}
                  onChange={e => setSubmitForm(f => ({ ...f, receiptUrl: e.target.value }))}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSubmitOpen(false)}>Cancel</Button>
            <Button
              onClick={submitPayment}
              disabled={submitSaving || !submitForm.ref.trim() || !submitForm.paymentDate || !submitForm.amount}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {submitSaving ? "Submitting…" : "Submit Payment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Payment History Dialog */}
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History size={16} className="text-indigo-500" /> Payment History
              {historyRecord && (
                <span className="text-sm font-normal text-gray-500 dark:text-gray-300 dark:text-gray-300 ml-1">
                  — {MONTH_NAMES[historyRecord.month - 1]} {historyRecord.year}
                </span>
              )}
            </DialogTitle>
          </DialogHeader>
          <div className="py-2">
            {historyLoading ? (
              <div className="space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-14 w-full rounded-lg" />)}</div>
            ) : historyLogs.length === 0 ? (
              <div className="text-center py-8 text-gray-400 dark:text-gray-300 text-sm">
                <Clock size={24} className="mx-auto mb-2 opacity-30" />
                No activity recorded yet
              </div>
            ) : (
              <div className="space-y-2">
                {historyLogs.map(log => {
                  const icon = log.action === "approved"
                    ? <CheckCircle2 size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                    : log.action === "rejected"
                    ? <XCircle size={14} className="text-red-500 shrink-0 mt-0.5" />
                    : log.action === "submitted"
                    ? <DollarSign size={14} className="text-blue-500 shrink-0 mt-0.5" />
                    : <CheckCheck size={14} className="text-emerald-600 shrink-0 mt-0.5" />;
                  const label = log.action === "approved" ? "Approved by Head Office"
                    : log.action === "rejected" ? "Rejected by Head Office"
                    : log.action === "submitted" ? "Payment Submitted"
                    : "Marked Paid";
                  const color = log.action === "approved" || log.action === "marked_paid"
                    ? "border-emerald-200 bg-emerald-50"
                    : log.action === "rejected"
                    ? "border-red-200 bg-red-50"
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
                          {log.amount != null && (
                            <div className="text-xs text-gray-600 dark:text-gray-300 dark:text-gray-300 mt-0.5">
                              Amount: {currency} {log.amount.toLocaleString()}
                              {log.ref ? ` · Ref: ${log.ref}` : ""}
                              {log.paymentDate ? ` · Date: ${log.paymentDate}` : ""}
                            </div>
                          )}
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
    </div>
  );
}
