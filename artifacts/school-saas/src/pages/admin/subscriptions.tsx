import { useState, useMemo, useEffect } from "react";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  useGetAdminSummary, getGetAdminSummaryQueryKey,
  useListSchools, getListSchoolsQueryKey,
  useUpdateSchool,
  useListPlans, getListPlansQueryKey,
  useCreatePlan, useUpdatePlan, useDeletePlan,
  useListSubscriptionInvoices, getListSubscriptionInvoicesQueryKey,
  useGenerateSubscriptionInvoice,
  useMarkSubscriptionInvoicePaid,
  useUpdateSubscriptionInvoice,
  useDeleteSubscriptionInvoice,
  useListBillingBanks, getListBillingBanksQueryKey,
  useCreateBillingBank,
  useUpdateBillingBank,
  useDeleteBillingBank,
} from "@workspace/api-client-react";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import {
  TrendingUp, School, Shield, Wallet, AlertCircle, Clock, XCircle,
  Plus, Pencil, Trash2, CheckCircle2, Receipt, Activity, BarChart3,
  ChevronRight, Layers, Eye, CreditCard, Building2, Banknote, X,
  Settings, University, ToggleLeft, ToggleRight, ImageIcon, Hash,
  BadgeCheck, Globe, Tag, Inbox, ThumbsUp, ThumbsDown, Phone, Mail, MapPin,
  Sliders,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

function SubBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    active: "bg-emerald-100 text-emerald-700 border-emerald-200",
    trial: "bg-amber-100 text-amber-700 border-amber-200",
    past_due: "bg-orange-100 text-orange-700 border-orange-200",
    suspended: "bg-red-100 text-red-700 border-red-200",
    paid: "bg-emerald-100 text-emerald-700 border-emerald-200",
    unpaid: "bg-red-100 text-red-700 border-red-200",
    inactive: "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700",
  };
  return (
    <Badge className={`${map[status] ?? "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300"} capitalize text-xs border hover:bg-inherit`}>
      {status?.replace("_", " ")}
    </Badge>
  );
}

function MetricCard({ title, value, subtitle, icon: Icon, gradient, delay = 0 }: {
  title: string; value: string | number; subtitle?: string;
  icon: React.ElementType; gradient: string; delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.4, delay, type: "spring", stiffness: 120 }}
    >
      <div className={`relative overflow-hidden rounded-2xl shadow-lg text-white p-5 h-full flex flex-col ${gradient}`}>
        <div className="absolute top-2 right-2 opacity-15"><Icon size={52} strokeWidth={1.2} /></div>
        <div className="flex items-center gap-2 mb-2">
          <div className="p-1.5 rounded-lg bg-white/20 backdrop-blur-sm"><Icon size={14} /></div>
          <span className="text-xs font-medium opacity-90 uppercase tracking-wider">{title}</span>
        </div>
        <div className="text-3xl font-bold tracking-tight mt-auto leading-none">
          {typeof value === "string" && value.startsWith("PKR ") ? (
            <><span className="text-[10px] font-semibold opacity-75 align-super mr-0.5 tracking-wider">PKR</span>{value.slice(4)}</>
          ) : value}
        </div>
        {subtitle && <div className="mt-1 text-xs opacity-80">{subtitle}</div>}
      </div>
    </motion.div>
  );
}

// ── Service Hold Configuration Component ─────────────────────────────────
type HoldableSvc = { key: string; label: string; description: string };
const DEFAULT_HOLDABLE: HoldableSvc[] = [
  { key: "student_portal",  label: "Student Portal",      description: "Block student app/portal access" },
  { key: "parent_portal",   label: "Parent Portal",       description: "Block parent app/portal access" },
  { key: "teacher_portal",  label: "Teacher Portal",      description: "Block teacher portal access" },
  { key: "fee_collection",  label: "Fee Collection",      description: "Restrict fee payments & collection" },
  { key: "payroll",         label: "Payroll Processing",  description: "Hold payroll generation & processing" },
  { key: "new_admissions",  label: "New Admissions",      description: "Prevent registration of new students" },
  { key: "reports",         label: "Reports & Certificates", description: "Block report/certificate generation" },
];

function ServiceHoldConfig() {
  const { toast } = useToast();
  const [services, setServices] = useState<HoldableSvc[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [addKey, setAddKey] = useState("");
  const [addLabel, setAddLabel] = useState("");
  const [addDesc, setAddDesc] = useState("");

  useEffect(() => {
    fetch("/api/admin/holdable-services", { credentials: "include" })
      .then((r) => r.ok ? r.json() : DEFAULT_HOLDABLE)
      .then((d) => { setServices(Array.isArray(d) ? d : DEFAULT_HOLDABLE); setLoaded(true); });
  }, []);

  async function save() {
    setSaving(true);
    const r = await fetch("/api/admin/holdable-services", {
      method: "PUT", credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ services }),
    });
    setSaving(false);
    if (r.ok) toast({ title: "Holdable services saved" });
    else toast({ title: "Failed to save", variant: "destructive" });
  }

  function addService() {
    if (!addKey.trim() || !addLabel.trim()) return;
    const key = addKey.trim().toLowerCase().replace(/\s+/g, "_");
    if (services.find((s) => s.key === key)) return;
    setServices((prev) => [...prev, { key, label: addLabel.trim(), description: addDesc.trim() }]);
    setAddKey(""); setAddLabel(""); setAddDesc("");
  }

  function remove(key: string) { setServices((prev) => prev.filter((s) => s.key !== key)); }

  if (!loaded) return null;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <Sliders size={15} className="text-orange-500" /> Service Hold Configuration
          </h4>
          <p className="text-xs text-muted-foreground mt-0.5">
            Define which services can be held per school. These appear as toggles in School Management → Hold Services.
          </p>
        </div>
        <Button size="sm" onClick={save} disabled={saving}
          className={`h-7 text-xs gap-1.5 ${saving ? "bg-gray-400" : "bg-orange-500 hover:bg-orange-600"} text-white`}>
          {saving ? "Saving…" : <><CheckCircle2 size={11} /> Save</>}
        </Button>
      </div>

      <div className="space-y-2">
        {services.map((svc) => (
          <div key={svc.key} className="flex items-center gap-3 rounded-lg border border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/40 px-3 py-2">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{svc.label}</p>
              <p className="text-xs text-muted-foreground font-mono">{svc.key}</p>
              {svc.description && <p className="text-xs text-muted-foreground mt-0.5">{svc.description}</p>}
            </div>
            <button onClick={() => remove(svc.key)} className="text-red-400 hover:text-red-600 shrink-0 p-1 rounded hover:bg-red-50">
              <X size={13} />
            </button>
          </div>
        ))}
      </div>

      {/* Add new service */}
      <div className="rounded-lg border border-dashed border-orange-200 bg-orange-50/50 dark:bg-orange-900/10 dark:border-orange-800 p-3 space-y-2">
        <p className="text-xs font-medium text-orange-700 dark:text-orange-400">Add Custom Service</p>
        <div className="grid grid-cols-2 gap-2">
          <Input className="h-7 text-xs" placeholder="key (e.g. api_access)" value={addKey} onChange={(e) => setAddKey(e.target.value)} />
          <Input className="h-7 text-xs" placeholder="Label (e.g. API Access)" value={addLabel} onChange={(e) => setAddLabel(e.target.value)} />
          <Input className="h-7 text-xs col-span-2" placeholder="Description (optional)" value={addDesc} onChange={(e) => setAddDesc(e.target.value)} />
        </div>
        <Button size="sm" variant="outline" className="h-7 text-xs border-orange-300 text-orange-600 hover:bg-orange-50 gap-1"
          onClick={addService} disabled={!addKey.trim() || !addLabel.trim()}>
          <Plus size={11} /> Add
        </Button>
      </div>
    </div>
  );
}

const STATUSES = ["trial", "active", "past_due", "suspended"] as const;

type PlanForm = {
  name: string; monthlyPrice: string; maxStudents: string;
  maxStaff: string; features: string; active: boolean;
};
const emptyPlan: PlanForm = { name: "", monthlyPrice: "", maxStudents: "", maxStaff: "", features: "", active: true };

export default function SubscriptionManagementPage() {
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: summary, isLoading: summaryLoading } = useGetAdminSummary({ query: { queryKey: getGetAdminSummaryQueryKey() } });
  const { data: schools = [], isLoading: schoolsLoading } = useListSchools({ query: { queryKey: getListSchoolsQueryKey() } });
  const { data: plans = [], isLoading: plansLoading } = useListPlans({ query: { queryKey: getListPlansQueryKey() } });
  const { data: invoices = [], isLoading: invoicesLoading } = useListSubscriptionInvoices({}, { query: { queryKey: getListSubscriptionInvoicesQueryKey() } });

  const invalidateAll = () => {
    qc.invalidateQueries({ queryKey: getListSchoolsQueryKey() });
    qc.invalidateQueries({ queryKey: getListSubscriptionInvoicesQueryKey() });
    qc.invalidateQueries({ queryKey: getGetAdminSummaryQueryKey() });
  };

  const updateSchool = useUpdateSchool({ mutation: { onSuccess: () => invalidateAll() } });
  const createPlanMut = useCreatePlan({
    mutation: {
      onSuccess: () => { qc.invalidateQueries({ queryKey: getListPlansQueryKey() }); qc.invalidateQueries({ queryKey: getGetAdminSummaryQueryKey() }); setPlanDialog(null); toast({ title: "Plan created" }); },
    },
  });
  const updatePlanMut = useUpdatePlan({
    mutation: {
      onSuccess: () => { qc.invalidateQueries({ queryKey: getListPlansQueryKey() }); setPlanDialog(null); toast({ title: "Plan updated" }); },
    },
  });
  const deletePlanMut = useDeletePlan({
    mutation: {
      onSuccess: () => { qc.invalidateQueries({ queryKey: getListPlansQueryKey() }); qc.invalidateQueries({ queryKey: getGetAdminSummaryQueryKey() }); toast({ title: "Plan deleted" }); },
    },
  });
  const genInvoice = useGenerateSubscriptionInvoice({
    mutation: {
      onSuccess: () => { invalidateAll(); setGenInvSchoolId(""); setGenInvOpen(false); toast({ title: "Invoice generated", description: "School moved to past_due until paid." }); },
    },
  });
  const markPaid = useMarkSubscriptionInvoicePaid({
    mutation: {
      onSuccess: () => { invalidateAll(); toast({ title: "Invoice marked as paid", description: "School subscription reactivated." }); },
    },
  });
  const updateInvoice = useUpdateSubscriptionInvoice({
    mutation: {
      onSuccess: () => { invalidateAll(); setEditInvoice(null); toast({ title: "Invoice updated" }); },
    },
  });
  const deleteInvoice = useDeleteSubscriptionInvoice({
    mutation: {
      onSuccess: () => { invalidateAll(); setDeleteInvoiceTarget(null); toast({ title: "Invoice deleted", variant: "destructive" }); },
    },
  });

  const { data: banks = [], isLoading: banksLoading } = useListBillingBanks({ query: { queryKey: getListBillingBanksQueryKey() } });
  const invalidateBanks = () => qc.invalidateQueries({ queryKey: getListBillingBanksQueryKey() });
  const createBank = useCreateBillingBank({ mutation: { onSuccess: () => { invalidateBanks(); setBankDialog(null); toast({ title: "Bank added" }); } } });
  const updateBank = useUpdateBillingBank({ mutation: { onSuccess: () => { invalidateBanks(); setBankDialog(null); toast({ title: "Bank updated" }); } } });
  const deleteBank = useDeleteBillingBank({ mutation: { onSuccess: () => { invalidateBanks(); setDeleteBankTarget(null); toast({ title: "Bank removed", variant: "destructive" }); } } });

  type BankForm = { name: string; logoUrl: string; accountTitle: string; accountNumber: string; iban: string; branchCode: string; swiftCode: string; isActive: boolean };
  const emptyBankForm = (): BankForm => ({ name: "", logoUrl: "", accountTitle: "", accountNumber: "", iban: "", branchCode: "", swiftCode: "", isActive: true });
  const [bankDialog, setBankDialog] = useState<null | { mode: "create" | "edit"; id?: string; form: BankForm }>(null);
  const [deleteBankTarget, setDeleteBankTarget] = useState<{ id: string; name: string } | null>(null);

  const INSTRUCTIONS_KEY = "edvixpro_invoice_instructions";
  const [invoiceInstructions, setInvoiceInstructions] = useState<string>(
    () => localStorage.getItem(INSTRUCTIONS_KEY) ?? "Please transfer the total amount to any of the bank accounts listed above and send proof of payment (screenshot/receipt) to your account manager. Payments are processed within 1-2 business days."
  );
  const [instructionsDraft, setInstructionsDraft] = useState<string>(invoiceInstructions);
  const [instructionsSaved, setInstructionsSaved] = useState(false);
  function saveInstructions() {
    localStorage.setItem(INSTRUCTIONS_KEY, instructionsDraft);
    setInvoiceInstructions(instructionsDraft);
    setInstructionsSaved(true);
    setTimeout(() => setInstructionsSaved(false), 2000);
  }

  const VERSION_KEY = "edvixpro_app_version";
  const [appVersion, setAppVersion] = useState<string>(
    () => localStorage.getItem(VERSION_KEY) ?? "1.1.0"
  );
  const [versionDraft, setVersionDraft] = useState<string>(appVersion);
  const [versionSaved, setVersionSaved] = useState(false);
  function saveVersion() {
    localStorage.setItem(VERSION_KEY, versionDraft);
    setAppVersion(versionDraft);
    setVersionSaved(true);
    setTimeout(() => setVersionSaved(false), 2000);
  }

  const { data: platformSettings, refetch: refetchPlatformSettings } = useQuery<Record<string, string>>({
    queryKey: ["platform-settings"],
    queryFn: () => fetch("/api/platform/settings").then((r) => r.json()),
    staleTime: 60_000,
  });
  const trialDays = parseInt(platformSettings?.free_trial_days ?? "30", 10);
  const [trialDaysDraft, setTrialDaysDraft] = useState<string>("30");
  const [trialDaysSaved, setTrialDaysSaved] = useState(false);
  useEffect(() => {
    if (platformSettings?.free_trial_days !== undefined) {
      setTrialDaysDraft(platformSettings.free_trial_days);
    }
  }, [platformSettings?.free_trial_days]);
  async function saveTrialDays() {
    const val = Math.max(1, parseInt(trialDaysDraft, 10) || 14);
    await fetch("/api/platform/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ free_trial_days: val }),
    });
    await refetchPlatformSettings();
    setTrialDaysSaved(true);
    setTimeout(() => setTrialDaysSaved(false), 2000);
  }

  const [planDialog, setPlanDialog] = useState<null | { mode: "create" | "edit"; id?: string; form: PlanForm }>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [invStatusFilter, setInvStatusFilter] = useState<"all" | "paid" | "unpaid">("all");
  const [invSchoolFilter, setInvSchoolFilter] = useState("all");
  const [schoolSearch, setSchoolSearch] = useState("");
  const [genInvSchoolId, setGenInvSchoolId] = useState("");
  const [genInvOpen, setGenInvOpen] = useState(false);
  const [genInvDueDate, setGenInvDueDate] = useState("");
  const [genInvMethod, setGenInvMethod] = useState<string>("bank_transfer");
  const [viewInvoice, setViewInvoice] = useState<typeof invoices[0] | null>(null);
  const [markPaidDialog, setMarkPaidDialog] = useState<{ invoiceId: string; schoolName: string } | null>(null);
  const [markPaidMethod, setMarkPaidMethod] = useState<string>("bank_transfer");
  const [editInvoice, setEditInvoice] = useState<typeof invoices[0] | null>(null);
  const [editForm, setEditForm] = useState({ amount: "", dueDate: "", status: "", method: "", periodStart: "", periodEnd: "" });
  const [deleteInvoiceTarget, setDeleteInvoiceTarget] = useState<{ id: string; num: string } | null>(null);

  const { data: trialRequests = [], refetch: refetchTrials } = useQuery<any[]>({
    queryKey: ["trial-requests"],
    queryFn: async () => {
      const res = await fetch("/api/trial-requests", { credentials: "include" });
      return res.json();
    },
  });
  const [trialFilter, setTrialFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [trialActionId, setTrialActionId] = useState<string | null>(null);

  const updateTrialStatus = async (id: string, status: string) => {
    setTrialActionId(id);
    await fetch(`/api/trial-requests/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status }),
    });
    await refetchTrials();
    setTrialActionId(null);
  };

  function openEditInvoice(inv: typeof invoices[0]) {
    setEditInvoice(inv);
    setEditForm({
      amount: String(inv.amount ?? ""),
      dueDate: inv.dueDate ? String(inv.dueDate).slice(0, 10) : "",
      status: inv.status ?? "unpaid",
      method: inv.method ?? "none",
      periodStart: inv.periodStart ? String(inv.periodStart).slice(0, 10) : "",
      periodEnd: inv.periodEnd ? String(inv.periodEnd).slice(0, 10) : "",
    });
  }

  const s = summary;
  const mrr = s?.monthlyRevenue ?? 0;
  const arr = mrr * 12;
  const currentMonthRevenue = s?.currentMonthRevenue ?? 0;
  const currentYearRevenue = s?.currentYearRevenue ?? 0;

  const filteredInvoices = useMemo(() => {
    let list = invoices;
    if (invStatusFilter !== "all") list = list.filter((i) => i.status === invStatusFilter);
    if (invSchoolFilter !== "all") list = list.filter((i) => i.schoolId === invSchoolFilter);
    return list;
  }, [invoices, invStatusFilter, invSchoolFilter]);

  const filteredSchools = useMemo(() => {
    if (!schoolSearch.trim()) return schools;
    return schools.filter((sc) => sc.name.toLowerCase().includes(schoolSearch.toLowerCase()));
  }, [schools, schoolSearch]);

  const funnelData = useMemo(() => {
    const total = s?.totalSchools || 1;
    return [
      { label: "Total Schools", count: s?.totalSchools ?? 0, color: "bg-indigo-500", pct: 100 },
      { label: "Trial", count: s?.trialSchools ?? 0, color: "bg-amber-500", pct: Math.round(((s?.trialSchools ?? 0) / total) * 100) },
      { label: "Active", count: s?.activeSubscriptions ?? 0, color: "bg-emerald-500", pct: Math.round(((s?.activeSubscriptions ?? 0) / total) * 100) },
      { label: "Past Due", count: (s?.schoolsByStatus ?? []).find((x) => x.status === "past_due")?.count ?? 0, color: "bg-orange-500", pct: Math.round((((s?.schoolsByStatus ?? []).find((x) => x.status === "past_due")?.count ?? 0) / total) * 100) },
      { label: "Suspended", count: s?.suspendedSchools ?? 0, color: "bg-red-500", pct: Math.round(((s?.suspendedSchools ?? 0) / total) * 100) },
    ];
  }, [s]);

  function savePlan() {
    if (!planDialog) return;
    const { form, mode, id } = planDialog;
    const body = {
      name: form.name,
      monthlyPrice: Number(form.monthlyPrice),
      maxStudents: Number(form.maxStudents),
      maxStaff: Number(form.maxStaff),
      features: form.features.split(",").map((f) => f.trim()).filter(Boolean),
      active: form.active,
    };
    if (mode === "create") createPlanMut.mutate({ data: body });
    else if (id) updatePlanMut.mutate({ planId: id, data: body });
  }

  function openEditPlan(plan: typeof plans[0]) {
    setPlanDialog({
      mode: "edit", id: plan.id,
      form: {
        name: plan.name,
        monthlyPrice: String(plan.monthlyPrice),
        maxStudents: String(plan.maxStudents),
        maxStaff: String(plan.maxStaff),
        features: (plan.features ?? []).join(", "),
        active: plan.active ?? true,
      },
    });
  }

  const fmt = (d: string | Date) => new Date(d).toLocaleDateString();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-xl bg-[#4f46e5]/10">
          <Layers size={22} className="text-[#4f46e5]" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[#4f46e5]">Subscription Management</h1>
          <p className="text-sm text-muted-foreground">Manage plans, school subscriptions, and invoices</p>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-5">
        <TabsList className="bg-gray-100 dark:bg-gray-700 p-1 rounded-xl h-auto">
          <TabsTrigger value="overview" className="rounded-lg data-[state=active]:bg-white dark:bg-gray-800 data-[state=active]:shadow-sm gap-1.5 text-xs py-2">
            <Activity size={13} /> Overview
          </TabsTrigger>
          <TabsTrigger value="schools" className="rounded-lg data-[state=active]:bg-white dark:bg-gray-800 data-[state=active]:shadow-sm gap-1.5 text-xs py-2">
            <School size={13} /> Schools
          </TabsTrigger>
          <TabsTrigger value="plans" className="rounded-lg data-[state=active]:bg-white dark:bg-gray-800 data-[state=active]:shadow-sm gap-1.5 text-xs py-2">
            <Layers size={13} /> Plans
          </TabsTrigger>
          <TabsTrigger value="invoices" className="rounded-lg data-[state=active]:bg-white dark:bg-gray-800 data-[state=active]:shadow-sm gap-1.5 text-xs py-2">
            <Receipt size={13} /> Invoices
          </TabsTrigger>
          <TabsTrigger value="settings" className="rounded-lg data-[state=active]:bg-white dark:bg-gray-800 data-[state=active]:shadow-sm gap-1.5 text-xs py-2">
            <Settings size={13} /> Settings
          </TabsTrigger>
          <TabsTrigger value="trial-requests" className="rounded-lg data-[state=active]:bg-white dark:bg-gray-800 data-[state=active]:shadow-sm gap-1.5 text-xs py-2">
            <Inbox size={13} />
            Trial Requests
            {trialRequests.filter((r: any) => r.status === "pending").length > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-white">
                {trialRequests.filter((r: any) => r.status === "pending").length}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        {/* ── OVERVIEW ── */}
        <TabsContent value="overview" className="space-y-5">
          {summaryLoading ? (
            <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
              {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
            </div>
          ) : (
            <>
              <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
                <MetricCard title="Monthly Revenue" value={`PKR ${currentMonthRevenue.toLocaleString()}`} subtitle="Collected this month" icon={Wallet} gradient="bg-gradient-to-br from-violet-600 to-violet-700" delay={0} />
                <MetricCard title="Annual Revenue" value={`PKR ${currentYearRevenue.toLocaleString()}`} subtitle="Collected this year" icon={TrendingUp} gradient="bg-gradient-to-br from-indigo-600 to-indigo-700" delay={0.05} />
                <MetricCard title="Active Subscriptions" value={s?.activeSubscriptions ?? 0} subtitle={`of ${s?.totalSchools ?? 0} total schools`} icon={Shield} gradient="bg-gradient-to-br from-emerald-500 to-emerald-600" delay={0.1} />
                <MetricCard title="Unpaid Amount" value={`PKR ${(s?.unpaidAmount ?? 0).toLocaleString()}`} subtitle={`${s?.unpaidInvoices ?? 0} invoices pending`} icon={AlertCircle} gradient="bg-gradient-to-br from-rose-500 to-rose-600" delay={0.15} />
                <MetricCard title="Trial Schools" value={s?.trialSchools ?? 0} subtitle="Awaiting conversion" icon={Clock} gradient="bg-gradient-to-br from-amber-500 to-amber-600" delay={0.2} />
                <MetricCard title="Suspended" value={s?.suspendedSchools ?? 0} subtitle="Need attention" icon={XCircle} gradient="bg-gradient-to-br from-red-500 to-red-600" delay={0.25} />
                <MetricCard title="Active Plans" value={s?.activePlans ?? 0} subtitle={`${s?.totalPlans ?? 0} total plans`} icon={Layers} gradient="bg-gradient-to-br from-cyan-500 to-cyan-600" delay={0.3} />
                <MetricCard title="Total Schools" value={s?.totalSchools ?? 0} subtitle="On platform" icon={School} gradient="bg-gradient-to-br from-blue-500 to-blue-600" delay={0.35} />
              </div>

              <div className="grid gap-4 lg:grid-cols-3">
                <motion.div initial={{ opacity: 0, y: 25 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}>
                  <Card className="h-full">
                    <CardHeader className="pb-3 border-b dark:border-gray-700">
                      <CardTitle className="text-sm font-semibold flex items-center gap-2">
                        <ChevronRight size={14} className="text-[#4f46e5]" /> Subscription Pipeline
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4 space-y-4">
                      {funnelData.map((row) => (
                        <div key={row.label} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-muted-foreground">{row.label}</span>
                            <span className="font-semibold">{row.count} <span className="text-muted-foreground font-normal">({row.pct}%)</span></span>
                          </div>
                          <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${row.pct}%` }}
                              transition={{ duration: 0.9, delay: 0.5, ease: "easeOut" }}
                              className={`h-full rounded-full ${row.color}`}
                            />
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </motion.div>

                <motion.div initial={{ opacity: 0, y: 25 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }} className="lg:col-span-2">
                  <Card className="h-full">
                    <CardHeader className="pb-3 border-b dark:border-gray-700">
                      <CardTitle className="text-sm font-semibold flex items-center gap-2">
                        <BarChart3 size={14} className="text-[#4f46e5]" /> Revenue by Month
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4">
                      <div className="h-52">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={s?.revenueByMonth ?? []}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="month" fontSize={11} tickLine={false} axisLine={false} />
                            <YAxis fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => v.toLocaleString()} />
                            <Tooltip
                              contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}
                              formatter={(v: number) => [`PKR ${v.toLocaleString()}`, "Revenue"]}
                            />
                            <Bar dataKey="amount" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              </div>
            </>
          )}
        </TabsContent>

        {/* ── SCHOOLS ── */}
        <TabsContent value="schools" className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <Input
              placeholder="Search schools…"
              value={schoolSearch}
              onChange={(e) => setSchoolSearch(e.target.value)}
              className="max-w-xs h-9 text-sm"
            />
            <Button onClick={() => setGenInvOpen(true)} size="sm" variant="outline" className="gap-1.5 h-9">
              <Plus size={13} /> Generate Invoice
            </Button>
          </div>

          {schoolsLoading ? <Skeleton className="h-64" /> : (
            <div className="border rounded-xl overflow-hidden shadow-sm">
              <Table>
                <TableHeader className="bg-gray-50 dark:bg-gray-700/50/80">
                  <TableRow>
                    <TableHead className="font-semibold">School</TableHead>
                    <TableHead className="font-semibold">Status</TableHead>
                    <TableHead className="font-semibold">Plan</TableHead>
                    <TableHead className="font-semibold">Monthly</TableHead>
                    <TableHead className="font-semibold">Period End</TableHead>
                    <TableHead className="font-semibold">Students</TableHead>
                    <TableHead className="font-semibold">Staff</TableHead>
                    <TableHead className="text-right font-semibold">Invoice</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSchools.map((sc) => (
                    <TableRow key={sc.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/40 dark:bg-gray-700/50/60">
                      <TableCell className="font-medium">{sc.name}</TableCell>
                      <TableCell>
                        <Select
                          value={sc.subscriptionStatus ?? "trial"}
                          onValueChange={(v) => updateSchool.mutate({ schoolId: sc.id, data: { subscriptionStatus: v as "trial" | "active" | "past_due" | "suspended" } })}
                        >
                          <SelectTrigger className="w-[130px] h-7 text-xs gap-1 border border-gray-200 dark:border-gray-700 rounded-lg px-2 bg-white dark:bg-gray-800 shadow-sm">
                            <SubBadge status={sc.subscriptionStatus ?? "trial"} />
                          </SelectTrigger>
                          <SelectContent>
                            {STATUSES.map((st) => (
                              <SelectItem key={st} value={st} className="text-xs capitalize">{st.replace("_", " ")}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {(sc.subscriptionStatus === "trial" || sc.subscriptionStatus == null) && (() => {
                          const endDate = (sc as any).trialEndsAt
                            ? new Date((sc as any).trialEndsAt as string)
                            : sc.createdAt
                              ? (() => { const d = new Date(sc.createdAt as string); d.setDate(d.getDate() + trialDays); return d; })()
                              : null;
                          if (!endDate) return null;
                          const remaining = Math.ceil((endDate.getTime() - Date.now()) / 86400000);
                          return (
                            <div className={`mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium ${remaining <= 0 ? "bg-red-50 text-red-600" : remaining <= 3 ? "bg-orange-50 text-orange-600" : "bg-amber-50 text-amber-600"}`}>
                              <Clock size={9} />
                              {remaining <= 0 ? `Expired ${Math.abs(remaining)}d ago` : `${remaining}d left · ${trialDays}d trial`}
                            </div>
                          );
                        })()}
                      </TableCell>
                      <TableCell>
                        <Select
                          value={sc.planId ?? "none"}
                          onValueChange={(v) => updateSchool.mutate({ schoolId: sc.id, data: { planId: v === "none" ? null : v } })}
                        >
                          <SelectTrigger className="w-28 h-7 text-xs">
                            <SelectValue placeholder="No plan" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none" className="text-xs text-muted-foreground">No plan</SelectItem>
                            {plans.map((p) => (
                              <SelectItem key={p.id} value={p.id} className="text-xs">{p.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="text-sm font-mono">
                        <span className="text-[9px] text-muted-foreground align-super mr-0.5">PKR</span>
                        {(sc.monthlyPrice ?? 0).toLocaleString()}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {sc.currentPeriodEnd ? fmt(sc.currentPeriodEnd) : "—"}
                      </TableCell>
                      <TableCell className="text-sm">{sc.studentCount ?? 0}</TableCell>
                      <TableCell className="text-sm">{sc.staffCount ?? 0}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm" variant="outline"
                          className="h-7 text-xs gap-1"
                          onClick={() => genInvoice.mutate({ schoolId: sc.id })}
                          disabled={genInvoice.isPending}
                        >
                          <Receipt size={11} /> Invoice
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredSchools.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-10 text-muted-foreground text-sm">No schools found</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* ── PLANS ── */}
        <TabsContent value="plans" className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setPlanDialog({ mode: "create", form: { ...emptyPlan } })} className="gap-1.5 bg-[#4f46e5] hover:bg-[#4338ca] h-9">
              <Plus size={14} /> New Plan
            </Button>
          </div>

          {plansLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-52 rounded-xl" />)}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {plans.map((plan, i) => (
                <motion.div key={plan.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
                  <Card className={`relative overflow-hidden border-2 transition-all ${plan.active ? "border-[#4f46e5]/25 shadow-md" : "border-gray-200 dark:border-gray-700 opacity-60"}`}>
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#4f46e5] to-[#6366f1]" />
                    <CardHeader className="pb-2 pt-5">
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-lg">{plan.name}</CardTitle>
                          <p className="text-2xl font-bold mt-1">
                            <span className="text-[10px] font-semibold text-muted-foreground align-super mr-0.5">PKR</span>
                            {(plan.monthlyPrice ?? 0).toLocaleString()}
                            <span className="text-xs font-normal text-muted-foreground">/mo</span>
                          </p>
                        </div>
                        <SubBadge status={plan.active ? "active" : "inactive"} />
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-1.5 text-sm text-muted-foreground pb-3">
                      <div className="flex justify-between"><span>Max Students</span><span className="font-semibold text-foreground">{plan.maxStudents}</span></div>
                      <div className="flex justify-between"><span>Max Staff</span><span className="font-semibold text-foreground">{plan.maxStaff}</span></div>
                      {(plan.features ?? []).length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1.5">
                          {(plan.features ?? []).map((f, fi) => (
                            <span key={fi} className="bg-[#4f46e5]/10 text-[#4f46e5] text-[10px] px-2 py-0.5 rounded-full font-medium">{f}</span>
                          ))}
                        </div>
                      )}
                    </CardContent>
                    <CardFooter className="flex gap-1.5 pt-0 border-t pb-3">
                      <Button size="sm" variant="ghost" className="flex-1 gap-1 text-xs h-8" onClick={() => openEditPlan(plan)}>
                        <Pencil size={11} /> Edit
                      </Button>
                      <Button
                        size="sm" variant="ghost"
                        className="flex-1 gap-1 text-xs h-8"
                        onClick={() => updatePlanMut.mutate({
                          planId: plan.id,
                          data: { name: plan.name, monthlyPrice: plan.monthlyPrice, maxStudents: plan.maxStudents, maxStaff: plan.maxStaff, features: plan.features ?? [], active: !plan.active },
                        })}
                        disabled={updatePlanMut.isPending}
                      >
                        {plan.active ? <><XCircle size={11} /> Deactivate</> : <><CheckCircle2 size={11} /> Activate</>}
                      </Button>
                      <Button
                        size="sm" variant="ghost"
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 h-8 w-8 p-0"
                        onClick={() => setDeleteTarget(plan.id)}
                      >
                        <Trash2 size={12} />
                      </Button>
                    </CardFooter>
                  </Card>
                </motion.div>
              ))}
              {plans.length === 0 && (
                <div className="col-span-3 py-16 text-center text-muted-foreground text-sm">
                  No plans yet. Click <strong>New Plan</strong> to create your first.
                </div>
              )}
            </div>
          )}
        </TabsContent>

        {/* ── INVOICES ── */}
        <TabsContent value="invoices" className="space-y-4">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex rounded-lg border overflow-hidden text-xs shadow-sm">
              {(["all", "unpaid", "paid"] as const).map((f) => (
                <button
                  key={f}
                  className={`px-4 py-1.5 capitalize transition-colors font-medium ${invStatusFilter === f ? "bg-[#4f46e5] text-white" : "bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/40 dark:bg-gray-700/50 text-gray-600 dark:text-gray-300"}`}
                  onClick={() => setInvStatusFilter(f)}
                >
                  {f}
                </button>
              ))}
            </div>
            <Select value={invSchoolFilter} onValueChange={setInvSchoolFilter}>
              <SelectTrigger className="w-48 h-8 text-xs">
                <SelectValue placeholder="All schools" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">All schools</SelectItem>
                {schools.map((sc) => <SelectItem key={sc.id} value={sc.id} className="text-xs">{sc.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <div className="ml-auto flex items-center gap-2">
              <span className="text-xs text-muted-foreground">{filteredInvoices.length} invoice{filteredInvoices.length !== 1 ? "s" : ""}</span>
              <Button onClick={() => setGenInvOpen(true)} size="sm" className="gap-1.5 bg-[#4f46e5] hover:bg-[#4338ca] h-8 text-xs">
                <Plus size={13} /> Generate Invoice
              </Button>
            </div>
          </div>

          {invoicesLoading ? <Skeleton className="h-64" /> : (
            <div className="border rounded-xl overflow-hidden shadow-sm">
              <Table>
                <TableHeader className="bg-gray-50 dark:bg-gray-700/50/80">
                  <TableRow>
                    <TableHead className="font-semibold text-xs pl-4">Invoice #</TableHead>
                    <TableHead className="font-semibold text-xs">School</TableHead>
                    <TableHead className="font-semibold text-xs">Billing Period</TableHead>
                    <TableHead className="font-semibold text-xs">Due Date</TableHead>
                    <TableHead className="font-semibold text-xs">Amount</TableHead>
                    <TableHead className="font-semibold text-xs">Status</TableHead>
                    <TableHead className="font-semibold text-xs">Payment Method</TableHead>
                    <TableHead className="font-semibold text-xs">Paid On</TableHead>
                    <TableHead className="text-right font-semibold text-xs pr-4">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInvoices.map((inv) => {
                    const isOverdue = inv.status === "unpaid" && inv.dueDate && new Date(inv.dueDate) < new Date();
                    return (
                      <TableRow key={inv.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/40 dark:bg-gray-700/50/60 group">
                        <TableCell className="pl-4">
                          <span className="font-mono text-xs font-semibold text-[#4f46e5]">
                            {inv.invoiceNumber ?? `INV-${inv.id.slice(0, 8).toUpperCase()}`}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium text-sm">{inv.schoolName}</div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {fmt(inv.periodStart)} – {fmt(inv.periodEnd)}
                        </TableCell>
                        <TableCell>
                          {inv.dueDate ? (
                            <span className={`text-xs font-medium ${isOverdue ? "text-red-600" : "text-gray-700 dark:text-gray-300"}`}>
                              {isOverdue && <AlertCircle size={10} className="inline mr-1 mb-0.5" />}
                              {fmt(inv.dueDate)}
                            </span>
                          ) : <span className="text-xs text-muted-foreground">—</span>}
                        </TableCell>
                        <TableCell>
                          <span className="font-mono text-sm font-bold">
                            <span className="text-[9px] text-muted-foreground align-super mr-0.5 font-normal">PKR</span>
                            {(inv.amount ?? 0).toLocaleString()}
                          </span>
                        </TableCell>
                        <TableCell><SubBadge status={inv.status ?? "unpaid"} /></TableCell>
                        <TableCell>
                          {inv.method ? (
                            <span className="inline-flex items-center gap-1 text-xs text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded-full capitalize">
                              {inv.method === "cash" ? <Banknote size={10} /> : inv.method === "bank_transfer" ? <Building2 size={10} /> : <CreditCard size={10} />}
                              {inv.method.replace("_", " ")}
                            </span>
                          ) : <span className="text-xs text-muted-foreground">—</span>}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{inv.paidAt ? fmt(inv.paidAt) : "—"}</TableCell>
                        <TableCell className="text-right pr-4">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              size="sm" variant="ghost"
                              className="h-7 w-7 p-0 text-[#4f46e5] hover:bg-indigo-50"
                              onClick={() => setViewInvoice(inv)}
                              title="View invoice"
                            >
                              <Eye size={13} />
                            </Button>
                            <Button
                              size="sm" variant="ghost"
                              className="h-7 w-7 p-0 text-gray-500 dark:text-gray-300 hover:bg-gray-100 dark:bg-gray-700"
                              onClick={() => openEditInvoice(inv)}
                              title="Edit invoice"
                            >
                              <Pencil size={13} />
                            </Button>
                            <Button
                              size="sm" variant="ghost"
                              className="h-7 w-7 p-0 text-red-500 hover:bg-red-50"
                              onClick={() => setDeleteInvoiceTarget({ id: inv.id, num: inv.invoiceNumber ?? inv.id.slice(0, 8).toUpperCase() })}
                              title="Delete invoice"
                            >
                              <Trash2 size={13} />
                            </Button>
                            {inv.status !== "paid" && (
                              <Button
                                size="sm" variant="outline"
                                className="h-7 text-xs gap-1 text-emerald-700 border-emerald-300 hover:bg-emerald-50"
                                onClick={() => { setMarkPaidDialog({ invoiceId: inv.id, schoolName: inv.schoolName }); setMarkPaidMethod("bank_transfer"); }}
                                disabled={markPaid.isPending}
                              >
                                <CheckCircle2 size={11} /> Mark Paid
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {filteredInvoices.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-14 text-muted-foreground text-sm">
                        <Receipt size={32} className="mx-auto mb-3 opacity-20" />
                        No invoices found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* ── SETTINGS ── */}
        <TabsContent value="settings" className="space-y-6">
          {/* App Version */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm p-5 space-y-3">
            <div>
              <h4 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <Tag size={15} className="text-[#4f46e5]" /> App Version
              </h4>
              <p className="text-xs text-muted-foreground mt-0.5">Version number displayed next to the EdvixPro logo in the sidebar</p>
            </div>
            <Input
              className="text-xs h-8 max-w-[160px] font-mono"
              placeholder="e.g. 1.1.0"
              value={versionDraft}
              onChange={e => setVersionDraft(e.target.value)}
            />
            <div className="flex items-center justify-between">
              <p className="text-[11px] text-muted-foreground">Visible to all users in the sidebar header.</p>
              <Button
                size="sm"
                className={`h-7 text-xs gap-1.5 transition-colors ${versionSaved ? "bg-emerald-600 hover:bg-emerald-700" : "bg-[#4f46e5] hover:bg-[#4338ca]"} text-white`}
                onClick={saveVersion}
                disabled={versionDraft === appVersion && !versionSaved}
              >
                {versionSaved ? <><CheckCircle2 size={11} /> Saved</> : "Save"}
              </Button>
            </div>
          </div>

          {/* Free Trial Days */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm p-5 space-y-3">
            <div>
              <h4 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <Clock size={15} className="text-[#4f46e5]" /> Free Trial Period
              </h4>
              <p className="text-xs text-muted-foreground mt-0.5">
                Number of trial days granted when a new school is registered. After this period, the school must subscribe to continue.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Input
                  type="number"
                  min={1}
                  max={365}
                  className="text-xs h-8 w-28 font-mono pr-10"
                  placeholder="14"
                  value={trialDaysDraft}
                  onChange={e => setTrialDaysDraft(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && saveTrialDays()}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-muted-foreground pointer-events-none">days</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-medium">
                  <Clock size={10} /> Saved: {trialDays} days
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <p className="text-[11px] text-muted-foreground">
                New schools start with status <span className="font-medium text-amber-600">"trial"</span> for this many days.
              </p>
              <Button
                size="sm"
                className={`h-7 text-xs gap-1.5 transition-colors ${trialDaysSaved ? "bg-emerald-600 hover:bg-emerald-700" : "bg-[#4f46e5] hover:bg-[#4338ca]"} text-white`}
                onClick={saveTrialDays}
                disabled={trialDaysDraft === String(trialDays) && !trialDaysSaved}
              >
                {trialDaysSaved ? <><CheckCircle2 size={11} /> Saved</> : "Save"}
              </Button>
            </div>
          </div>

          {/* Invoice Instructions */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm p-5 space-y-3">
            <div>
              <h4 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <Receipt size={15} className="text-[#4f46e5]" /> Payment Instructions
              </h4>
              <p className="text-xs text-muted-foreground mt-0.5">This text appears as an instruction box on unpaid invoices</p>
            </div>
            <Textarea
              className="text-xs resize-none min-h-[80px]"
              placeholder="Enter payment instructions that will appear on invoices…"
              value={instructionsDraft}
              onChange={e => setInstructionsDraft(e.target.value)}
            />
            <div className="flex items-center justify-between">
              <p className="text-[11px] text-muted-foreground">Shown only on unpaid invoices, below bank details.</p>
              <Button
                size="sm"
                className={`h-7 text-xs gap-1.5 transition-colors ${instructionsSaved ? "bg-emerald-600 hover:bg-emerald-700" : "bg-[#4f46e5] hover:bg-[#4338ca]"} text-white`}
                onClick={saveInstructions}
                disabled={instructionsDraft === invoiceInstructions && !instructionsSaved}
              >
                {instructionsSaved ? <><CheckCircle2 size={11} /> Saved</> : "Save"}
              </Button>
            </div>
          </div>

          {/* ── Service Hold Configuration ─────────────────────────────────── */}
          <ServiceHoldConfig />

          {/* Billing Banks header */}
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2"><University size={18} className="text-[#4f46e5]" /> Billing Banks</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Bank accounts shown on invoices for payment reference</p>
            </div>
            <Button className="bg-[#4f46e5] hover:bg-[#4338ca] text-white gap-1.5 h-8 text-xs" onClick={() => setBankDialog({ mode: "create", form: emptyBankForm() })}>
              <Plus size={13} /> Add Bank
            </Button>
          </div>

          {/* Bank Cards */}
          {banksLoading ? (
            <div className="grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
              {[1,2,3].map(i => <div key={i} className="h-48 rounded-2xl bg-gray-100 dark:bg-gray-700 animate-pulse" />)}
            </div>
          ) : banks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <University size={48} className="text-gray-200 mb-4" />
              <p className="text-gray-500 dark:text-gray-300 font-medium">No banks added yet</p>
              <p className="text-sm text-muted-foreground mt-1">Add a bank to display payment details on invoices</p>
              <Button className="mt-4 bg-[#4f46e5] hover:bg-[#4338ca] text-white gap-1.5 h-8 text-xs" onClick={() => setBankDialog({ mode: "create", form: emptyBankForm() })}>
                <Plus size={13} /> Add First Bank
              </Button>
            </div>
          ) : (
            <div className="grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
              {banks.map((bank) => (
                <motion.div key={bank.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  className="relative bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden hover:shadow-md transition-shadow"
                >
                  {/* Card header band */}
                  <div className="h-1.5 w-full bg-gradient-to-r from-[#4f46e5] to-[#818cf8]" />
                  <div className="p-5">
                    {/* Top row: logo + name + badge */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        {bank.logoUrl ? (
                          <img src={bank.logoUrl} alt={bank.name} className="w-12 h-12 rounded-xl object-contain border border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50 p-1" onError={(e) => { (e.target as HTMLImageElement).style.display='none'; }} />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center">
                            <University size={20} className="text-[#4f46e5]" />
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-gray-900 dark:text-white text-sm">{bank.name}</p>
                          {bank.swiftCode && <p className="text-[11px] text-muted-foreground mt-0.5 font-mono">{bank.swiftCode}</p>}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${bank.isActive ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-gray-50 dark:bg-gray-700/50 text-gray-400 dark:text-gray-300 border-gray-200 dark:border-gray-700"}`}>
                          {bank.isActive ? <BadgeCheck size={10} /> : <XCircle size={10} />}
                          {bank.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </div>

                    {/* Account details */}
                    <div className="space-y-1.5 text-xs">
                      {bank.accountTitle && (
                        <div className="flex gap-2">
                          <span className="text-muted-foreground w-24 shrink-0">Account Title</span>
                          <span className="font-medium text-gray-800 dark:text-gray-200 truncate">{bank.accountTitle}</span>
                        </div>
                      )}
                      {bank.accountNumber && (
                        <div className="flex gap-2">
                          <span className="text-muted-foreground w-24 shrink-0">Account No.</span>
                          <span className="font-mono font-medium text-gray-800 dark:text-gray-200">{bank.accountNumber}</span>
                        </div>
                      )}
                      {bank.iban && (
                        <div className="flex gap-2">
                          <span className="text-muted-foreground w-24 shrink-0">IBAN</span>
                          <span className="font-mono font-medium text-gray-800 dark:text-gray-200 truncate">{bank.iban}</span>
                        </div>
                      )}
                      {bank.branchCode && (
                        <div className="flex gap-2">
                          <span className="text-muted-foreground w-24 shrink-0">Branch Code</span>
                          <span className="font-mono font-medium text-gray-800 dark:text-gray-200">{bank.branchCode}</span>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-50">
                      <button
                        className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-300 hover:text-gray-700 dark:text-gray-300"
                        onClick={() => updateBank.mutate({ bankId: bank.id, data: { isActive: !bank.isActive } })}
                        title={bank.isActive ? "Deactivate" : "Activate"}
                      >
                        {bank.isActive ? <ToggleRight size={14} className="text-emerald-500" /> : <ToggleLeft size={14} className="text-gray-400 dark:text-gray-300" />}
                        {bank.isActive ? "Active" : "Inactive"}
                      </button>
                      <div className="flex gap-1">
                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-gray-400 dark:text-gray-300 hover:text-[#4f46e5] hover:bg-indigo-50"
                          onClick={() => setBankDialog({ mode: "edit", id: bank.id, form: { name: bank.name, logoUrl: bank.logoUrl ?? "", accountTitle: bank.accountTitle ?? "", accountNumber: bank.accountNumber ?? "", iban: bank.iban ?? "", branchCode: bank.branchCode ?? "", swiftCode: bank.swiftCode ?? "", isActive: bank.isActive } })}>
                          <Pencil size={12} />
                        </Button>
                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-gray-400 dark:text-gray-300 hover:text-red-500 hover:bg-red-50"
                          onClick={() => setDeleteBankTarget({ id: bank.id, name: bank.name })}>
                          <Trash2 size={12} />
                        </Button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ── TRIAL REQUESTS ── */}
        <TabsContent value="trial-requests" className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h2 className="font-semibold text-slate-800">Trial Registration Requests</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Schools that submitted the "Start Free Trial" form from the landing page</p>
            </div>
            <div className="flex gap-2 flex-wrap">
              {(["all","pending","approved","rejected"] as const).map(f => (
                <button key={f} onClick={() => setTrialFilter(f)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${trialFilter === f ? "bg-[#4f46e5] text-white border-[#4f46e5]" : "bg-white dark:bg-gray-800 text-slate-600 border-slate-200 hover:border-[#4f46e5]/40"}`}>
                  {f === "all" ? "All" : f.charAt(0).toUpperCase() + f.slice(1)}
                  {f === "pending" && trialRequests.filter((r: any) => r.status === "pending").length > 0 && (
                    <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold">
                      {trialRequests.filter((r: any) => r.status === "pending").length}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {trialRequests.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <Inbox size={36} className="mx-auto mb-3 opacity-40" />
              <p className="font-medium">No trial requests yet</p>
              <p className="text-xs mt-1">When schools submit the "Start Free Trial" form, they'll appear here</p>
            </div>
          ) : (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">School</TableHead>
                    <TableHead className="text-xs">Contact</TableHead>
                    <TableHead className="text-xs">Plan</TableHead>
                    <TableHead className="text-xs">Referral</TableHead>
                    <TableHead className="text-xs">Date</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                    <TableHead className="text-xs text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {trialRequests
                    .filter((r: any) => trialFilter === "all" || r.status === trialFilter)
                    .map((r: any) => (
                      <TableRow key={r.id}>
                        <TableCell>
                          <div className="font-semibold text-sm text-slate-800">{r.school_name}</div>
                          {r.city && (
                            <div className="flex items-center gap-1 text-xs text-slate-400 mt-0.5">
                              <MapPin size={10} /> {r.city}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="text-sm text-slate-700">{r.contact_person}</div>
                          <div className="flex items-center gap-1 text-xs text-slate-400 mt-0.5">
                            <Mail size={10} /> {r.email}
                          </div>
                          <div className="flex items-center gap-1 text-xs text-slate-400">
                            <Phone size={10} /> {r.phone}
                          </div>
                        </TableCell>
                        <TableCell>
                          {r.plan_name ? (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-violet-100 text-violet-700">
                              {r.plan_name}
                            </span>
                          ) : <span className="text-slate-400 text-xs">—</span>}
                        </TableCell>
                        <TableCell>
                          {r.referral_code ? (
                            <code className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[11px] font-mono font-semibold border border-emerald-200">
                              {r.referral_code}
                            </code>
                          ) : <span className="text-slate-400 text-xs">—</span>}
                        </TableCell>
                        <TableCell className="text-xs text-slate-500">
                          {new Date(r.created_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                            r.status === "pending"  ? "bg-amber-100 text-amber-700 border-amber-200" :
                            r.status === "approved" ? "bg-emerald-100 text-emerald-700 border-emerald-200" :
                            "bg-red-100 text-red-600 border-red-200"
                          }`}>
                            {r.status}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          {r.status === "pending" && (
                            <div className="flex gap-2 justify-end">
                              <Button size="sm" disabled={trialActionId === r.id}
                                className="h-7 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700"
                                onClick={() => updateTrialStatus(r.id, "approved")}>
                                <ThumbsUp size={11} /> Approve
                              </Button>
                              <Button size="sm" variant="outline" disabled={trialActionId === r.id}
                                className="h-7 text-xs gap-1 border-red-200 text-red-600 hover:bg-red-50"
                                onClick={() => updateTrialStatus(r.id, "rejected")}>
                                <ThumbsDown size={11} /> Reject
                              </Button>
                            </div>
                          )}
                          {r.status !== "pending" && (
                            <Button size="sm" variant="outline" disabled={trialActionId === r.id}
                              className="h-7 text-xs"
                              onClick={() => updateTrialStatus(r.id, "pending")}>
                              Reset
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Plan Create / Edit Dialog */}
      <Dialog open={!!planDialog} onOpenChange={(o) => !o && setPlanDialog(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{planDialog?.mode === "create" ? "New Plan" : "Edit Plan"}</DialogTitle>
          </DialogHeader>
          {planDialog && (
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label>Plan Name</Label>
                <Input
                  value={planDialog.form.name}
                  onChange={(e) => setPlanDialog((d) => d && ({ ...d, form: { ...d.form, name: e.target.value } }))}
                  placeholder="e.g. Basic, Standard, Pro"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Monthly Price (PKR)</Label>
                  <Input
                    type="number"
                    value={planDialog.form.monthlyPrice}
                    onChange={(e) => setPlanDialog((d) => d && ({ ...d, form: { ...d.form, monthlyPrice: e.target.value } }))}
                    placeholder="5000"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Max Students</Label>
                  <Input
                    type="number"
                    value={planDialog.form.maxStudents}
                    onChange={(e) => setPlanDialog((d) => d && ({ ...d, form: { ...d.form, maxStudents: e.target.value } }))}
                    placeholder="500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Max Staff</Label>
                  <Input
                    type="number"
                    value={planDialog.form.maxStaff}
                    onChange={(e) => setPlanDialog((d) => d && ({ ...d, form: { ...d.form, maxStaff: e.target.value } }))}
                    placeholder="50"
                  />
                </div>
                <div className="flex items-end pb-1.5 gap-2">
                  <Switch
                    checked={planDialog.form.active}
                    onCheckedChange={(v) => setPlanDialog((d) => d && ({ ...d, form: { ...d.form, active: v } }))}
                  />
                  <Label className="cursor-pointer">Active</Label>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Features <span className="text-muted-foreground text-xs">(comma-separated)</span></Label>
                <Input
                  value={planDialog.form.features}
                  onChange={(e) => setPlanDialog((d) => d && ({ ...d, form: { ...d.form, features: e.target.value } }))}
                  placeholder="Timetable, Fee Management, SMS Alerts"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPlanDialog(null)}>Cancel</Button>
            <Button
              onClick={savePlan}
              disabled={createPlanMut.isPending || updatePlanMut.isPending}
              className="bg-[#4f46e5] hover:bg-[#4338ca]"
            >
              {planDialog?.mode === "create" ? "Create Plan" : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Edit Invoice Dialog ── */}
      <Dialog open={!!editInvoice} onOpenChange={(o) => !o && setEditInvoice(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil size={16} className="text-[#4f46e5]" />
              Edit Invoice {editInvoice?.invoiceNumber ?? ""}
            </DialogTitle>
          </DialogHeader>
          {editInvoice && (
            <div className="space-y-4 py-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Amount (PKR)</Label>
                  <Input
                    type="number" min={0}
                    value={editForm.amount}
                    onChange={(e) => setEditForm((f) => ({ ...f, amount: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Status</Label>
                  <Select value={editForm.status} onValueChange={(v) => setEditForm((f) => ({ ...f, status: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unpaid">Unpaid</SelectItem>
                      <SelectItem value="paid">Paid</SelectItem>
                      <SelectItem value="void">Void</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Payment Method</Label>
                <Select value={editForm.method} onValueChange={(v) => setEditForm((f) => ({ ...f, method: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select method" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">— None —</SelectItem>
                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="cheque">Cheque</SelectItem>
                    <SelectItem value="online">Online</SelectItem>
                    <SelectItem value="manual">Manual</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Due Date</Label>
                <Input
                  type="date"
                  value={editForm.dueDate}
                  onChange={(e) => setEditForm((f) => ({ ...f, dueDate: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Period Start</Label>
                  <Input
                    type="date"
                    value={editForm.periodStart}
                    onChange={(e) => setEditForm((f) => ({ ...f, periodStart: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Period End</Label>
                  <Input
                    type="date"
                    value={editForm.periodEnd}
                    onChange={(e) => setEditForm((f) => ({ ...f, periodEnd: e.target.value }))}
                  />
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditInvoice(null)}>Cancel</Button>
            <Button
              className="bg-[#4f46e5] hover:bg-[#4338ca] text-white"
              disabled={updateInvoice.isPending}
              onClick={() => {
                if (!editInvoice) return;
                updateInvoice.mutate({
                  invoiceId: editInvoice.id,
                  data: {
                    amount: editForm.amount ? Number(editForm.amount) : undefined,
                    dueDate: editForm.dueDate || null,
                    status: (editForm.status as "unpaid" | "paid" | "void") || undefined,
                    method: editForm.method === "none" ? null : (editForm.method as "manual" | "bank_transfer" | "cash" | "cheque" | "online" | "stripe") || null,
                    periodStart: editForm.periodStart || undefined,
                    periodEnd: editForm.periodEnd || undefined,
                  },
                });
              }}
            >
              {updateInvoice.isPending ? "Saving…" : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete Invoice Confirm ── */}
      <AlertDialog open={!!deleteInvoiceTarget} onOpenChange={(o) => !o && setDeleteInvoiceTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Invoice?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete invoice <strong>{deleteInvoiceTarget?.num}</strong>. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={() => {
                if (deleteInvoiceTarget) {
                  deleteInvoice.mutate({ invoiceId: deleteInvoiceTarget.id });
                }
              }}
            >
              {deleteInvoice.isPending ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Plan Confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Plan?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the plan. Schools currently assigned to it will keep their existing pricing but lose their plan reference.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={() => { if (deleteTarget) { deletePlanMut.mutate({ planId: deleteTarget }); setDeleteTarget(null); } }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Bank Create / Edit Dialog ── */}
      <Dialog open={!!bankDialog} onOpenChange={(o) => !o && setBankDialog(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <University size={16} className="text-[#4f46e5]" />
              {bankDialog?.mode === "create" ? "Add Billing Bank" : "Edit Billing Bank"}
            </DialogTitle>
          </DialogHeader>
          {bankDialog && (
            <div className="space-y-4 pt-1">
              {/* Name */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Bank Name <span className="text-red-500">*</span></Label>
                <Input placeholder="e.g. National Bank" value={bankDialog.form.name}
                  onChange={e => setBankDialog(d => d && ({ ...d, form: { ...d.form, name: e.target.value } }))} />
              </div>
              {/* Logo URL */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium flex items-center gap-1"><ImageIcon size={11} /> Logo URL <span className="text-muted-foreground font-normal">(optional)</span></Label>
                <Input placeholder="https://..." value={bankDialog.form.logoUrl}
                  onChange={e => setBankDialog(d => d && ({ ...d, form: { ...d.form, logoUrl: e.target.value } }))} />
              </div>
              {/* Account Title + Number */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Account Title</Label>
                  <Input placeholder="Account holder name" value={bankDialog.form.accountTitle}
                    onChange={e => setBankDialog(d => d && ({ ...d, form: { ...d.form, accountTitle: e.target.value } }))} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium flex items-center gap-1"><Hash size={11} /> Account Number</Label>
                  <Input placeholder="1234567890" value={bankDialog.form.accountNumber}
                    onChange={e => setBankDialog(d => d && ({ ...d, form: { ...d.form, accountNumber: e.target.value } }))} />
                </div>
              </div>
              {/* IBAN */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">IBAN</Label>
                <Input placeholder="PK36SCBL0000001123456702" value={bankDialog.form.iban}
                  onChange={e => setBankDialog(d => d && ({ ...d, form: { ...d.form, iban: e.target.value } }))} />
              </div>
              {/* Branch Code + SWIFT */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Branch Code</Label>
                  <Input placeholder="0001" value={bankDialog.form.branchCode}
                    onChange={e => setBankDialog(d => d && ({ ...d, form: { ...d.form, branchCode: e.target.value } }))} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium flex items-center gap-1"><Globe size={11} /> SWIFT / BIC</Label>
                  <Input placeholder="SCBLPKKA" value={bankDialog.form.swiftCode}
                    onChange={e => setBankDialog(d => d && ({ ...d, form: { ...d.form, swiftCode: e.target.value } }))} />
                </div>
              </div>
              {/* Active toggle */}
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setBankDialog(d => d && ({ ...d, form: { ...d.form, isActive: !d.form.isActive } }))}
                  className={`w-10 h-6 rounded-full transition-colors flex items-center ${bankDialog.form.isActive ? "bg-[#4f46e5]" : "bg-gray-200"}`}
                >
                  <span className={`inline-block w-4 h-4 rounded-full bg-white dark:bg-gray-800 shadow transition-transform mx-1 ${bankDialog.form.isActive ? "translate-x-4" : "translate-x-0"}`} />
                </button>
                <span className="text-xs text-muted-foreground">{bankDialog.form.isActive ? "Active — shown on invoices" : "Inactive — hidden from invoices"}</span>
              </div>
            </div>
          )}
          <DialogFooter className="mt-2">
            <Button variant="outline" onClick={() => setBankDialog(null)}>Cancel</Button>
            <Button
              className="bg-[#4f46e5] hover:bg-[#4338ca] text-white"
              disabled={!bankDialog?.form.name.trim() || createBank.isPending || updateBank.isPending}
              onClick={() => {
                if (!bankDialog) return;
                const payload = {
                  name: bankDialog.form.name.trim(),
                  logoUrl: bankDialog.form.logoUrl || null,
                  accountTitle: bankDialog.form.accountTitle || null,
                  accountNumber: bankDialog.form.accountNumber || null,
                  iban: bankDialog.form.iban || null,
                  branchCode: bankDialog.form.branchCode || null,
                  swiftCode: bankDialog.form.swiftCode || null,
                  isActive: bankDialog.form.isActive,
                };
                if (bankDialog.mode === "create") {
                  createBank.mutate({ data: payload });
                } else {
                  updateBank.mutate({ bankId: bankDialog.id!, data: payload });
                }
              }}
            >
              {(createBank.isPending || updateBank.isPending) ? "Saving…" : bankDialog?.mode === "create" ? "Add Bank" : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete Bank Confirm ── */}
      <AlertDialog open={!!deleteBankTarget} onOpenChange={(o) => !o && setDeleteBankTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Bank?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove <strong>{deleteBankTarget?.name}</strong> from billing banks. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={() => { if (deleteBankTarget) deleteBank.mutate({ bankId: deleteBankTarget.id }); }}
            >
              {deleteBank.isPending ? "Removing…" : "Remove"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Invoice View Modal ── */}
      <Dialog open={!!viewInvoice} onOpenChange={(o) => !o && setViewInvoice(null)}>
        <DialogContent className="max-w-2xl p-0 overflow-hidden">
          {viewInvoice && (
            <div className="bg-white dark:bg-gray-800">
              {/* Header band */}
              <div className="bg-gradient-to-r from-[#4f46e5] to-[#6366f1] px-8 py-6 text-white">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight">EdvixPro</h2>
                    <p className="text-indigo-200 text-xs mt-0.5">School Management Platform</p>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-indigo-200 uppercase tracking-widest mb-1">Invoice</div>
                    <div className="text-xl font-mono font-bold">{viewInvoice.invoiceNumber ?? `INV-${viewInvoice.id.slice(0, 8).toUpperCase()}`}</div>
                    <div className={`mt-1.5 inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${viewInvoice.status === "paid" ? "bg-emerald-400/30 text-emerald-100" : "bg-red-400/30 text-red-100"}`}>
                      {viewInvoice.status?.toUpperCase()}
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-8 py-6 space-y-6">
                {/* Meta row */}
                <div className="grid grid-cols-3 gap-6 text-sm">
                  <div>
                    <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold mb-1">Issued Date</p>
                    <p className="font-medium">{fmt(viewInvoice.createdAt)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold mb-1">Due Date</p>
                    <p className={`font-medium ${viewInvoice.status === "unpaid" && viewInvoice.dueDate && new Date(viewInvoice.dueDate) < new Date() ? "text-red-600 font-bold" : ""}`}>
                      {viewInvoice.dueDate ? fmt(viewInvoice.dueDate) : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold mb-1">Billing Period</p>
                    <p className="font-medium">{fmt(viewInvoice.periodStart)} – {fmt(viewInvoice.periodEnd)}</p>
                  </div>
                </div>

                {/* Bill To */}
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4">
                  <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold mb-2">Bill To</p>
                  <p className="font-bold text-base text-gray-900 dark:text-white">{viewInvoice.schoolName}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Subscription Account</p>
                </div>

                {/* Line items */}
                <div className="border rounded-xl overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-700/50 border-b dark:border-gray-700">
                      <tr>
                        <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-600 dark:text-gray-300">Description</th>
                        <th className="text-right px-4 py-2.5 text-xs font-semibold text-gray-600 dark:text-gray-300">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b dark:border-gray-700 last:border-0">
                        <td className="px-4 py-3">
                          <p className="font-medium text-gray-900 dark:text-white">Monthly Subscription Fee</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Service period: {fmt(viewInvoice.periodStart)} to {fmt(viewInvoice.periodEnd)}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold">
                          <span className="text-[10px] text-muted-foreground align-super mr-0.5">PKR</span>
                          {(viewInvoice.amount ?? 0).toLocaleString()}
                        </td>
                      </tr>
                    </tbody>
                    <tfoot className="bg-[#4f46e5]/5 border-t-2 border-[#4f46e5]/20">
                      <tr>
                        <td className="px-4 py-3 font-bold text-[#4f46e5]">Total Due</td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-lg text-[#4f46e5]">
                          <span className="text-xs align-super mr-0.5">PKR</span>
                          {(viewInvoice.amount ?? 0).toLocaleString()}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* Bank payment details */}
                {banks.filter(b => b.isActive).length > 0 && viewInvoice.status === "unpaid" && (
                  <div className="space-y-2">
                    <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Pay To</p>
                    <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
                      {banks.filter(b => b.isActive).map(bank => (
                        <div key={bank.id} className="border border-gray-100 dark:border-gray-700 rounded-xl p-3 bg-gray-50 dark:bg-gray-700/50 flex gap-3 items-start">
                          {bank.logoUrl ? (
                            <img src={bank.logoUrl} alt={bank.name} className="w-9 h-9 rounded-lg object-contain border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 p-0.5 shrink-0" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                          ) : (
                            <div className="w-9 h-9 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
                              <University size={14} className="text-[#4f46e5]" />
                            </div>
                          )}
                          <div className="min-w-0 space-y-0.5 text-xs">
                            <p className="font-semibold text-gray-900 dark:text-white">{bank.name}</p>
                            {bank.accountTitle && <p className="text-muted-foreground">{bank.accountTitle}</p>}
                            {bank.accountNumber && <p className="font-mono text-gray-700 dark:text-gray-300">A/C: {bank.accountNumber}</p>}
                            {bank.iban && <p className="font-mono text-gray-700 dark:text-gray-300 truncate">IBAN: {bank.iban}</p>}
                            {bank.branchCode && <p className="text-muted-foreground">Branch: {bank.branchCode}</p>}
                            {bank.swiftCode && <p className="text-muted-foreground">SWIFT: {bank.swiftCode}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Instructions box */}
                {viewInvoice.status === "unpaid" && invoiceInstructions.trim() && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 flex gap-3">
                    <AlertCircle size={15} className="text-amber-500 shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-800 leading-relaxed">{invoiceInstructions}</p>
                  </div>
                )}

                {/* Payment info (if paid) */}
                {viewInvoice.status === "paid" && (
                  <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
                    <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                    <div className="text-sm">
                      <span className="font-semibold text-emerald-700">Payment Received</span>
                      {viewInvoice.paidAt && <span className="text-emerald-600 ml-2">on {fmt(viewInvoice.paidAt)}</span>}
                      {viewInvoice.method && (
                        <span className="ml-2 text-emerald-600 capitalize">via {viewInvoice.method.replace("_", " ")}</span>
                      )}
                    </div>
                  </div>
                )}

                {/* Footer note */}
                <p className="text-[10px] text-center text-muted-foreground border-t pt-4">
                  This invoice is generated by EdvixPro platform. For queries, contact your platform administrator.
                </p>
              </div>

              {/* Action footer */}
              <div className="flex justify-end gap-2 px-8 py-4 border-t bg-gray-50 dark:bg-gray-700/50">
                <Button variant="outline" size="sm" onClick={() => setViewInvoice(null)}>Close</Button>
                {viewInvoice.status !== "paid" && (
                  <Button
                    size="sm"
                    className="bg-[#4f46e5] hover:bg-[#4338ca] gap-1.5"
                    onClick={() => {
                      setMarkPaidDialog({ invoiceId: viewInvoice.id, schoolName: viewInvoice.schoolName });
                      setMarkPaidMethod("bank_transfer");
                      setViewInvoice(null);
                    }}
                  >
                    <CheckCircle2 size={13} /> Mark as Paid
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Mark Paid Dialog ── */}
      <Dialog open={!!markPaidDialog} onOpenChange={(o) => !o && setMarkPaidDialog(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-600" /> Mark Invoice Paid
            </DialogTitle>
          </DialogHeader>
          {markPaidDialog && (
            <div className="space-y-4 py-1">
              <p className="text-sm text-muted-foreground">
                Recording payment for <strong className="text-foreground">{markPaidDialog.schoolName}</strong>.
                Select the payment method used.
              </p>
              <div className="space-y-2">
                {([
                  { value: "bank_transfer", label: "Bank Transfer", icon: Building2 },
                  { value: "cash", label: "Cash", icon: Banknote },
                  { value: "cheque", label: "Cheque", icon: Receipt },
                  { value: "online", label: "Online Payment", icon: CreditCard },
                  { value: "manual", label: "Manual / Other", icon: CheckCircle2 },
                ] as const).map(({ value, label, icon: Icon }) => (
                  <button
                    key={value}
                    onClick={() => setMarkPaidMethod(value)}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg border text-sm transition-all text-left ${markPaidMethod === value ? "border-[#4f46e5] bg-indigo-50 text-[#4f46e5] font-medium" : "border-gray-200 dark:border-gray-700 hover:border-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/40 dark:bg-gray-700/50 text-gray-700 dark:text-gray-300"}`}
                  >
                    <Icon size={15} />
                    {label}
                    {markPaidMethod === value && <CheckCircle2 size={14} className="ml-auto" />}
                  </button>
                ))}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setMarkPaidDialog(null)}>Cancel</Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700 gap-1.5"
              disabled={markPaid.isPending}
              onClick={() => {
                if (markPaidDialog) {
                  markPaid.mutate({ invoiceId: markPaidDialog.invoiceId, data: { method: markPaidMethod as "manual" | "bank_transfer" | "cash" | "cheque" | "online" | "stripe" } });
                  setMarkPaidDialog(null);
                }
              }}
            >
              <CheckCircle2 size={13} /> Confirm Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Generate Invoice Dialog */}
      <Dialog open={genInvOpen} onOpenChange={(o) => { setGenInvOpen(o); if (!o) { setGenInvSchoolId(""); setGenInvDueDate(""); setGenInvMethod("bank_transfer"); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Receipt size={16} className="text-[#4f46e5]" /> Generate Invoice</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-1">
            <div className="space-y-1.5">
              <Label>School <span className="text-red-500">*</span></Label>
              <Select value={genInvSchoolId} onValueChange={setGenInvSchoolId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a school…" />
                </SelectTrigger>
                <SelectContent>
                  {schools.map((sc) => (
                    <SelectItem key={sc.id} value={sc.id}>{sc.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Due Date</Label>
                <Input
                  type="date"
                  value={genInvDueDate}
                  onChange={(e) => setGenInvDueDate(e.target.value)}
                  className="h-9 text-sm"
                />
                <p className="text-[10px] text-muted-foreground">Default: 15 days from today</p>
              </div>

              <div className="space-y-1.5">
                <Label>Payment Mode</Label>
                <Select value={genInvMethod} onValueChange={setGenInvMethod}>
                  <SelectTrigger className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="cheque">Cheque</SelectItem>
                    <SelectItem value="online">Online</SelectItem>
                    <SelectItem value="manual">Manual / Other</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-[10px] text-muted-foreground">Expected payment method</p>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex gap-2">
              <AlertCircle size={14} className="text-amber-600 mt-0.5 shrink-0" />
              <p className="text-xs text-amber-800">
                Generates invoice for the <strong>current billing month</strong>. School moves to <strong>past_due</strong> until paid — a warning will appear on their dashboard.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGenInvOpen(false)}>Cancel</Button>
            <Button
              disabled={!genInvSchoolId || genInvoice.isPending}
              onClick={() => {
                if (genInvSchoolId) genInvoice.mutate({
                  schoolId: genInvSchoolId,
                  data: {
                    dueDate: genInvDueDate || null,
                    method: genInvMethod as "bank_transfer" | "cash" | "cheque" | "online" | "manual" | "stripe" | null,
                  },
                });
              }}
              className="bg-[#4f46e5] hover:bg-[#4338ca] gap-1.5"
            >
              <Receipt size={13} /> Generate Invoice
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
