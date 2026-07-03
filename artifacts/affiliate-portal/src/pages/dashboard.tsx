import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { BadgeDollarSign, Users, Link as LinkIcon, CheckCircle2, TrendingUp, ArrowUpRight, Clock } from "lucide-react";
import { getAffToken } from "@/lib/affiliate-auth";

function authFetch(url: string, init?: RequestInit) {
  const token = getAffToken();
  return fetch(url, {
    ...init,
    headers: { ...(init?.headers ?? {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
}

export const DASHBOARD_KEY = ["affiliate-me-dashboard"] as const;

export function useAffiliateDashboard() {
  return useQuery({
    queryKey: DASHBOARD_KEY,
    queryFn: async () => {
      const res = await authFetch("/api/affiliate/me/dashboard");
      if (!res.ok) throw new Error(`${res.status}`);
      return res.json();
    },
  });
}

export default function Dashboard() {
  const { data: dashboard, isLoading } = useAffiliateDashboard();

  if (isLoading) {
    return (
      <div className="p-8 space-y-6 animate-pulse">
        <div className="h-40 bg-slate-200 rounded-2xl" />
        <div className="grid grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="h-28 bg-slate-200 rounded-xl" />)}
        </div>
        <div className="h-72 bg-slate-200 rounded-xl" />
      </div>
    );
  }

  if (!dashboard) return null;

  const stats = [
    {
      label: "Total Earnings",
      value: `PKR ${dashboard.totalEarnings.toLocaleString()}`,
      icon: BadgeDollarSign,
      iconBg: "bg-emerald-500",
      change: "+12% this month",
      color: "text-emerald-600",
    },
    {
      label: "Converted Leads",
      value: dashboard.convertedLeads,
      sub: `of ${dashboard.totalLeads} total`,
      icon: CheckCircle2,
      iconBg: "bg-blue-500",
      change: `${dashboard.totalLeads > 0 ? Math.round((dashboard.convertedLeads / dashboard.totalLeads) * 100) : 0}% conversion`,
      color: "text-blue-600",
    },
    {
      label: "Pending Payouts",
      value: `PKR ${dashboard.pendingPayouts.toLocaleString()}`,
      icon: Clock,
      iconBg: "bg-amber-500",
      change: "Awaiting processing",
      color: "text-amber-600",
    },
    {
      label: "Link Clicks",
      value: dashboard.linkClicks.toLocaleString(),
      icon: LinkIcon,
      iconBg: "bg-violet-500",
      change: "Referral traffic",
      color: "text-violet-600",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 px-8 pt-8 pb-10">
        <div className="pointer-events-none absolute -top-20 -right-20 h-80 w-80 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-10 left-10 h-60 w-60 rounded-full bg-violet-600/15 blur-3xl" />
        <div className="relative flex items-start justify-between gap-6 flex-wrap">
          <div>
            <p className="text-indigo-300 text-sm font-medium mb-1">Welcome back 👋</p>
            <h1 className="text-2xl font-bold text-white">{dashboard.profile.name}</h1>
            <p className="text-slate-400 text-sm mt-1">Here's how your affiliate performance is looking</p>
          </div>
          <div className="flex gap-3 flex-wrap">
            <div className="bg-white/8 backdrop-blur border border-white/10 rounded-2xl px-5 py-3 text-center">
              <p className="text-xs text-slate-400 mb-0.5">Available Balance</p>
              <p className="text-xl font-bold text-white">PKR {(dashboard.totalEarnings - dashboard.pendingPayouts).toLocaleString()}</p>
            </div>
            <div className="bg-indigo-500/20 backdrop-blur border border-indigo-400/20 rounded-2xl px-5 py-3 text-center">
              <p className="text-xs text-indigo-300 mb-0.5">Commission Rate</p>
              <p className="text-xl font-bold text-indigo-200">10%</p>
            </div>
          </div>
        </div>
      </div>

      <div className="px-8 space-y-6 pb-8">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 -mt-2">
          {stats.map((s) => (
            <Card key={s.label} className="border-0 shadow-sm shadow-slate-200/80 rounded-2xl overflow-hidden">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${s.iconBg} shadow-lg`}>
                    <s.icon className="h-5 w-5 text-white" />
                  </div>
                  <ArrowUpRight className={`h-4 w-4 ${s.color} opacity-60`} />
                </div>
                <p className="text-2xl font-bold text-slate-800 leading-none mb-1">{s.value}</p>
                {"sub" in s && s.sub && <p className="text-xs text-slate-400 mb-1">{s.sub}</p>}
                <p className="text-xs font-medium text-slate-500">{s.label}</p>
                <p className={`text-[11px] font-semibold mt-2 ${s.color}`}>{s.change}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-7">
          <Card className="lg:col-span-4 border-0 shadow-sm shadow-slate-200/80 rounded-2xl">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold text-slate-800">Earnings Overview</CardTitle>
                <div className="flex items-center gap-1.5 text-xs font-medium text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full">
                  <TrendingUp className="h-3 w-3" /> Monthly
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dashboard.monthlyEarnings} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                    <defs>
                      <linearGradient id="earningsGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} width={40} />
                    <Tooltip
                      formatter={(value: number) => [`PKR ${value.toLocaleString()}`, "Earnings"]}
                      contentStyle={{ borderRadius: "12px", border: "none", boxShadow: "0 4px 20px rgba(0,0,0,0.1)", fontSize: "12px" }}
                      cursor={{ stroke: "#6366f1", strokeWidth: 1, strokeDasharray: "4 4" }}
                    />
                    <Area type="monotone" dataKey="amount" stroke="#6366f1" strokeWidth={2.5} fill="url(#earningsGrad)" dot={false} activeDot={{ r: 5, fill: "#6366f1", strokeWidth: 2, stroke: "#fff" }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-3 border-0 shadow-sm shadow-slate-200/80 rounded-2xl">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold text-slate-800">Recent Commissions</CardTitle>
            </CardHeader>
            <CardContent>
              {dashboard.recentCommissions.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-[200px] text-center">
                  <div className="h-12 w-12 rounded-2xl bg-slate-100 flex items-center justify-center mb-3">
                    <BadgeDollarSign className="h-6 w-6 text-slate-400" />
                  </div>
                  <p className="text-sm font-medium text-slate-500">No commissions yet</p>
                  <p className="text-xs text-slate-400 mt-1">Share your link to start earning</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {dashboard.recentCommissions.map((commission: any, i: number) => (
                    <div key={commission.id} className={`flex items-center justify-between p-3 rounded-xl transition-colors hover:bg-slate-50 ${i !== 0 ? "border-t border-slate-50" : ""}`}>
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-xl bg-emerald-50 flex items-center justify-center flex-shrink-0">
                          <BadgeDollarSign className="h-4 w-4 text-emerald-500" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-700 leading-none">{commission.referenceLabel}</p>
                          <p className="text-xs text-slate-400 mt-0.5">{new Date(commission.createdAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <span className="text-sm font-bold text-emerald-600">+PKR {commission.amount.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
