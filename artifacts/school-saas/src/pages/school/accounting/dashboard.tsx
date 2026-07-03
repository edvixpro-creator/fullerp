import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  TrendingUp, TrendingDown, DollarSign, Building2,
  FileText, CheckCircle, Clock, Sparkles, Database,
  RefreshCw, ChevronRight,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie, Legend,
} from "recharts";

const fmt = (n: number) =>
  "PKR " + Math.abs(n).toLocaleString("en-PK", { minimumFractionDigits: 0, maximumFractionDigits: 0 });

const fmtShort = (n: number) => {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(0)}K`;
  return String(n);
};

const VOUCHER_TYPE_LABELS: Record<string, string> = {
  JV: "Journal Voucher", PV: "Payment Voucher", RV: "Receipt Voucher",
  CPV: "Cash Payment",   CRV: "Cash Receipt",   BPV: "Bank Payment", BRV: "Bank Receipt",
};

const VOUCHER_TYPE_COLORS: Record<string, string> = {
  JV: "#6366f1", PV: "#f59e0b", RV: "#10b981",
  CPV: "#f97316", CRV: "#14b8a6", BPV: "#3b82f6", BRV: "#a855f7",
};

const statusBadge = (s: string) =>
  s === "posted" ? "bg-emerald-100 text-emerald-700 border-emerald-200"
  : s === "draft" ? "bg-amber-100 text-amber-700 border-amber-200"
  :                 "bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300 dark:text-gray-300 border-gray-200 dark:border-gray-700";

const PIE_COLORS = ["#0d9488", "#1e3a5f", "#7c3aed", "#f59e0b", "#ef4444", "#6366f1"];

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, delay, type: "spring" as const, damping: 22 },
});

export default function DashboardPage({ onNavigate }: { onNavigate: (s: string) => void }) {
  const { toast } = useToast();
  const [data, setData]             = useState<any>(null);
  const [plData, setPlData]         = useState<any>(null);
  const [loading, setLoading]       = useState(true);
  const [seeding, setSeeding]       = useState(false);
  const [aiInsight, setAiInsight]   = useState("");
  const [loadingAI, setLoadingAI]   = useState(false);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    try {
      const [dashRes, plRes] = await Promise.all([
        fetch("/api/accounting/dashboard"),
        fetch("/api/accounting/profit-loss"),
      ]);
      if (dashRes.ok) setData(await dashRes.json());
      if (plRes.ok)   setPlData(await plRes.json());
    } catch {
      toast({ title: "Failed to load dashboard", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  async function seedCOA() {
    setSeeding(true);
    try {
      const res  = await fetch("/api/accounts/seed", { method: "POST" });
      const json = await res.json();
      toast({ title: json.message });
    } catch { toast({ title: "Seeding failed", variant: "destructive" }); }
    finally { setSeeding(false); }
  }


  async function getAIInsight() {
    if (!data) return;
    setLoadingAI(true);
    setAiInsight("");
    await new Promise(r => setTimeout(r, 1000));
    const profit = data.netProfit ?? 0;
    const ratio  = data.totalIncome > 0 ? ((profit / data.totalIncome) * 100).toFixed(1) : "0";
    setAiInsight(
      profit >= 0
        ? `Your school is operating with a healthy net surplus of ${fmt(profit)} (${ratio}% profit margin). Income is tracking well against expenses. Consider allocating surplus to infrastructure or staff development funds.`
        : `Your school shows a deficit of ${fmt(Math.abs(profit))}. Review your top expense categories — payroll and utilities are typically the largest drivers. Budget planning for next quarter is recommended.`,
    );
    setLoadingAI(false);
  }

  /* ── Derived chart data ── */
  const incomeAccounts: { name: string; amount: number }[] =
    (plData?.incomeAccounts ?? [])
      .filter((a: any) => a.total > 0)
      .sort((a: any, b: any) => b.total - a.total)
      .slice(0, 6)
      .map((a: any) => ({ name: a.accountName ?? a.name ?? "Account", amount: a.total }));

  const expenseAccounts: { name: string; amount: number }[] =
    (plData?.expenseAccounts ?? [])
      .filter((a: any) => a.total > 0)
      .sort((a: any, b: any) => b.total - a.total)
      .slice(0, 6)
      .map((a: any) => ({ name: a.accountName ?? a.name ?? "Account", amount: a.total }));

  const barData = expenseAccounts.length > 0 ? expenseAccounts : incomeAccounts;

  const donutData = [
    ...(data?.totalIncome  > 0 ? [{ name: "Income",   value: data.totalIncome  }] : []),
    ...(data?.totalExpense > 0 ? [{ name: "Expenses",  value: data.totalExpense }] : []),
    ...(data?.totalAssets  > 0 ? [{ name: "Assets",    value: data.totalAssets  }] : []),
  ];

  /* ── Group recent vouchers by type for the by-type bar ── */
  const vouchersByType: Record<string, number> = {};
  (data?.recentVouchers ?? []).forEach((v: any) => {
    vouchersByType[v.type] = (vouchersByType[v.type] || 0) + (v.totalDebit || 0);
  });
  const typeBarData = Object.entries(vouchersByType)
    .map(([type, amount]) => ({ type, amount, label: VOUCHER_TYPE_LABELS[type] ?? type }))
    .sort((a, b) => b.amount - a.amount);

  const chartData = barData.length > 0 ? barData
    : typeBarData.map(d => ({ name: d.label, amount: d.amount }));

  /* ── KPI config ── */
  const kpis = [
    {
      label: "Total Assets",
      value: data?.totalAssets  ?? 0,
      sub:   "in PKR",
      gradient: "linear-gradient(135deg, #1e3a5f 0%, #1e4976 100%)",
      icon: Building2,
    },
    {
      label: "YTD Income",
      value: data?.totalIncome  ?? 0,
      sub:   "this fiscal year",
      gradient: "linear-gradient(135deg, #0e7490 0%, #0d9488 100%)",
      icon: TrendingUp,
    },
    {
      label: "YTD Expenses",
      value: data?.totalExpense ?? 0,
      sub:   "this fiscal year",
      gradient: "linear-gradient(135deg, #065f46 0%, #047857 100%)",
      icon: TrendingDown,
    },
    {
      label: (data?.netProfit ?? 0) >= 0 ? "Net Surplus" : "Net Deficit",
      value: data?.netProfit ?? 0,
      sub:   "income minus expenses",
      gradient: (data?.netProfit ?? 0) >= 0
        ? "linear-gradient(135deg, #581c87 0%, #7c3aed 100%)"
        : "linear-gradient(135deg, #7f1d1d 0%, #b91c1c 100%)",
      icon: DollarSign,
    },
  ];

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-16 rounded-2xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Skeleton className="h-52 rounded-2xl" />
          <Skeleton className="h-52 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">

      {/* ── Header ─────────────────────────────────────────────── */}
      <motion.div {...fadeUp(0)}>
        <div className="rounded-2xl overflow-hidden"
          style={{ background: "linear-gradient(135deg, #1e3a5f 0%, #1e4080 50%, #312e81 100%)" }}>
          <div className="px-6 py-5 flex items-center justify-between flex-wrap gap-3">
            <div>
              <p className="text-white/60 text-xs font-semibold uppercase tracking-widest mb-0.5">EdvixPro ERP</p>
              <h2 className="text-white text-2xl font-black">Financial Dashboard</h2>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Button size="sm" onClick={seedCOA} disabled={seeding}
                className="bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs gap-1.5 backdrop-blur-sm">
                {seeding ? "Seeding…" : "Seed COA"}
              </Button>
              <Button size="sm" onClick={load}
                className="bg-white dark:bg-gray-800 text-[#1e3a5f] dark:text-blue-300 hover:bg-white/90 text-xs font-bold gap-1.5">
                <RefreshCw size={12} />
                Refresh
              </Button>
            </div>
          </div>
        </div>
      </motion.div>

      {/* ── KPI Cards ──────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, i) => (
          <motion.div key={kpi.label} {...fadeUp(0.06 + i * 0.05)}>
            <div className="rounded-2xl p-5 flex flex-col justify-between min-h-[112px]"
              style={{ background: kpi.gradient }}>
              <div className="flex items-center justify-between mb-3">
                <p className="text-white/70 text-xs font-semibold uppercase tracking-wide leading-tight">
                  {kpi.label}
                </p>
                <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center">
                  <kpi.icon size={14} className="text-white" />
                </div>
              </div>
              <div>
                <p className="text-white font-black text-2xl leading-none">
                  {fmtShort(kpi.value)}
                </p>
                <p className="text-white/50 text-[10px] mt-1">{kpi.sub}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* ── Charts row ─────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Horizontal bar chart */}
        <motion.div className="lg:col-span-2" {...fadeUp(0.22)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-gray-900/20 border border-slate-100 p-5 h-full">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="font-bold text-slate-800 text-sm">
                  {expenseAccounts.length > 0 ? "Top Expense Categories" : "Voucher Amounts by Type"}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">in PKR</p>
              </div>
              <button onClick={() => onNavigate("reports")}
                className="text-xs text-violet-600 hover:underline flex items-center gap-0.5 font-medium">
                Full Report <ChevronRight size={12} />
              </button>
            </div>
            {chartData.length === 0 ? (
              <div className="flex items-center justify-center h-44 text-slate-300 text-sm">
                No data yet — create your first voucher to get started
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                  <XAxis type="number" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false}
                    tickFormatter={fmtShort} />
                  <YAxis type="category" dataKey="name" width={120}
                    tick={{ fontSize: 10, fill: "#475569" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(v: number) => [fmt(v), "Amount"]}
                    contentStyle={{ borderRadius: 10, border: "none", boxShadow: "0 4px 20px rgba(0,0,0,0.09)", fontSize: 11 }}
                  />
                  <Bar dataKey="amount" radius={[0, 6, 6, 0]} maxBarSize={22}>
                    {chartData.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </motion.div>

        {/* Donut chart */}
        <motion.div {...fadeUp(0.28)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-gray-900/20 border border-slate-100 p-5 h-full">
            <div className="mb-4">
              <p className="font-bold text-slate-800 text-sm">Financial Breakdown</p>
              <p className="text-[11px] text-slate-400 mt-0.5">in PKR</p>
            </div>
            {donutData.length === 0 ? (
              <div className="flex items-center justify-center h-44 text-slate-300 text-sm">No data yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={donutData} dataKey="value" nameKey="name"
                    cx="50%" cy="45%" innerRadius={52} outerRadius={78} paddingAngle={3}>
                    {donutData.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => fmt(v)}
                    contentStyle={{ borderRadius: 10, border: "none", boxShadow: "0 4px 20px rgba(0,0,0,0.09)", fontSize: 11 }} />
                  <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 10, paddingTop: 6 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </motion.div>
      </div>

      {/* ── Bottom row: Voucher summary + Recent transactions ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Voucher status card */}
        <motion.div {...fadeUp(0.34)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-gray-900/20 border border-slate-100 overflow-hidden h-full">
            <div className="px-5 py-4 border-b dark:border-gray-700 border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-[#1e3a5f]/10">
                  <FileText size={14} className="text-[#1e3a5f] dark:text-blue-300" />
                </div>
                <p className="font-semibold text-sm text-slate-800">Voucher Summary</p>
              </div>
              <button onClick={() => onNavigate("vouchers")}
                className="text-xs text-violet-600 hover:underline flex items-center gap-0.5 font-medium">
                View All <ChevronRight size={12} />
              </button>
            </div>

            <div className="p-5 space-y-3">
              {/* Status rows */}
              {[
                { icon: Clock,        label: "Draft Vouchers",   value: data?.draftVouchers  ?? 0, color: "#f59e0b", bg: "#fffbeb", border: "#fde68a" },
                { icon: CheckCircle,  label: "Posted Vouchers",  value: data?.postedVouchers ?? 0, color: "#10b981", bg: "#ecfdf5", border: "#6ee7b7" },
              ].map(row => (
                <button key={row.label}
                  onClick={() => onNavigate("vouchers")}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-xl border transition-all hover:opacity-90"
                  style={{ background: row.bg, borderColor: row.border }}>
                  <div className="flex items-center gap-2">
                    <row.icon size={14} style={{ color: row.color }} />
                    <span className="text-sm font-medium text-slate-700">{row.label}</span>
                  </div>
                  <span className="text-xl font-black" style={{ color: row.color }}>{row.value}</span>
                </button>
              ))}

              {/* Total */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-xs text-slate-400 font-medium">Total Vouchers</span>
                <span className="text-sm font-bold text-slate-700">
                  {(data?.draftVouchers ?? 0) + (data?.postedVouchers ?? 0)}
                </span>
              </div>

              {/* Quick action buttons */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Button size="sm" className="text-xs gap-1 bg-[#1e3a5f] hover:bg-[#1e4080] text-white"
                  onClick={() => onNavigate("vouchers")}>
                  <FileText size={11} /> New Voucher
                </Button>
                <Button size="sm" variant="outline" className="text-xs gap-1"
                  onClick={() => onNavigate("reports")}>
                  View Reports
                </Button>
              </div>
            </div>

            {/* AI insight panel */}
            <div className="mx-5 mb-5 rounded-xl border border-purple-100 bg-purple-50/60 overflow-hidden">
              <div className="px-4 py-3 flex items-center justify-between border-b dark:border-gray-700 border-purple-100">
                <div className="flex items-center gap-1.5 text-purple-700">
                  <Sparkles size={13} />
                  <span className="text-xs font-bold">AI Analysis</span>
                </div>
                <Button size="sm" onClick={getAIInsight} disabled={loadingAI}
                  className="h-6 text-[10px] px-2 bg-purple-600 hover:bg-purple-700 text-white">
                  {loadingAI ? "Analyzing…" : aiInsight ? "Refresh" : "Analyze"}
                </Button>
              </div>
              <div className="px-4 py-3">
                {aiInsight ? (
                  <p className="text-xs text-purple-900 leading-relaxed">{aiInsight}</p>
                ) : (
                  <p className="text-xs text-purple-400 italic">Click Analyze to get an AI-powered financial overview.</p>
                )}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Recent transactions */}
        <motion.div {...fadeUp(0.38)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-gray-900/20 border border-slate-100 overflow-hidden h-full">
            <div className="px-5 py-4 border-b dark:border-gray-700 border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-[#1e3a5f]/10">
                  <FileText size={14} className="text-[#1e3a5f] dark:text-blue-300" />
                </div>
                <p className="font-semibold text-sm text-slate-800">Recent Transactions</p>
              </div>
              <button onClick={() => onNavigate("vouchers")}
                className="text-xs text-violet-600 hover:underline flex items-center gap-0.5 font-medium">
                View All <ChevronRight size={12} />
              </button>
            </div>

            {!data?.recentVouchers?.length ? (
              <div className="p-10 text-center">
                <FileText size={28} className="mx-auto text-slate-200 mb-2" />
                <p className="text-sm text-slate-400 font-medium">No vouchers yet</p>
                <p className="text-xs text-slate-300 mt-0.5">Seed the COA then create your first voucher</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-50">
                {/* Table header */}
                <div className="grid grid-cols-[1fr_auto_auto_auto] gap-2 px-5 py-2.5 bg-slate-50/80">
                  {["No.", "Type", "Date", "Amount"].map(h => (
                    <span key={h} className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{h}</span>
                  ))}
                </div>
                {data.recentVouchers.map((v: any) => (
                  <div key={v.id}
                    className="grid grid-cols-[1fr_auto_auto_auto] gap-2 items-center px-5 py-3 hover:bg-slate-50/80 transition-colors cursor-pointer"
                    onClick={() => onNavigate("vouchers")}>
                    <div>
                      <p className="text-xs font-mono font-bold text-slate-700">{v.voucherNo}</p>
                      <p className="text-[10px] text-slate-400 truncate max-w-[110px]">{v.narration || "—"}</p>
                    </div>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full text-white"
                      style={{ background: VOUCHER_TYPE_COLORS[v.type] ?? "#6b7280" }}>
                      {v.type}
                    </span>
                    <span className="text-[10px] text-slate-400 whitespace-nowrap">{v.voucherDate}</span>
                    <div className="text-right">
                      <p className="text-xs font-bold text-slate-700">{fmtShort(v.totalDebit || 0)}</p>
                      <Badge className={`text-[9px] px-1 py-0 border ${statusBadge(v.status)}`}>{v.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
