import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { BadgeDollarSign, Wallet as WalletIcon, ArrowUpRight, History, TrendingDown } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { getAffToken } from "@/lib/affiliate-auth";
import { DASHBOARD_KEY } from "./dashboard";

function authFetch(url: string, init?: RequestInit) {
  const token = getAffToken();
  return fetch(url, {
    ...init,
    headers: { ...(init?.headers ?? {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
}

const PAYOUTS_KEY = ["affiliate-me-payouts"] as const;

function useAffiliateDashboard() {
  return useQuery({
    queryKey: DASHBOARD_KEY,
    queryFn: async () => {
      const res = await authFetch("/api/affiliate/me/dashboard");
      if (!res.ok) throw new Error(`${res.status}`);
      return res.json();
    },
  });
}

function useAffiliatePayouts() {
  return useQuery({
    queryKey: PAYOUTS_KEY,
    queryFn: async () => {
      const res = await authFetch("/api/affiliate/me/payouts");
      if (!res.ok) throw new Error(`${res.status}`);
      return res.json() as Promise<Payout[]>;
    },
  });
}

function useRequestPayout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: PayoutFormValues) => {
      const res = await authFetch("/api/affiliate/me/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as any).error || `${res.status}`);
      }
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PAYOUTS_KEY });
      qc.invalidateQueries({ queryKey: DASHBOARD_KEY });
    },
  });
}

interface Payout {
  id: string;
  amount: number;
  method: string;
  accountDetails: string | null;
  status: string;
  requestedAt: string;
  processedAt: string | null;
}

const payoutSchema = z.object({
  amount: z.coerce.number().min(1000, "Minimum withdrawal is PKR 1,000"),
  method: z.string().min(1, "Payment method is required"),
  accountDetails: z.string().min(10, "Please provide complete account details"),
});
type PayoutFormValues = z.infer<typeof payoutSchema>;

const statusConfig: Record<string, { label: string; className: string }> = {
  requested:  { label: "Pending Review", className: "bg-amber-50 text-amber-700 border-amber-200" },
  processing: { label: "Processing",     className: "bg-blue-50 text-blue-700 border-blue-200" },
  paid:       { label: "Paid",           className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  rejected:   { label: "Rejected",       className: "bg-red-50 text-red-700 border-red-200" },
};

export default function Wallet() {
  const [isRequestOpen, setIsRequestOpen] = useState(false);
  const { toast } = useToast();

  const { data: dashboard } = useAffiliateDashboard();
  const { data: payouts, isLoading: isLoadingPayouts } = useAffiliatePayouts();
  const requestPayout = useRequestPayout();

  const availableBalance = dashboard
    ? dashboard.totalEarnings - (dashboard.totalWithdrawn ?? 0) - dashboard.pendingPayouts
    : 0;

  const form = useForm<PayoutFormValues>({
    resolver: zodResolver(payoutSchema),
    defaultValues: {
      amount: 0,
      method: dashboard?.profile?.paymentMethod || "",
      accountDetails: dashboard?.profile?.paymentDetails || "",
    },
  });

  const onSubmit = (data: PayoutFormValues) => {
    if (data.amount > availableBalance) {
      form.setError("amount", { message: "Amount exceeds available balance" });
      return;
    }
    requestPayout.mutate(data, {
      onSuccess: () => {
        setIsRequestOpen(false);
        form.reset();
        toast({ title: "Withdrawal requested!", description: "Your request is pending review." });
      },
      onError: (err: any) => {
        toast({ title: "Failed", description: err?.message || "Please try again.", variant: "destructive" });
      },
    });
  };

  const balanceCards = [
    {
      label: "Available Balance",
      value: `PKR ${availableBalance.toLocaleString()}`,
      sub: "Ready for withdrawal",
      icon: WalletIcon,
      light: false,
    },
    {
      label: "Pending Payouts",
      value: `PKR ${(dashboard?.pendingPayouts ?? 0).toLocaleString()}`,
      sub: "Currently processing",
      icon: History,
      light: true,
    },
    {
      label: "Total Withdrawn",
      value: `PKR ${(dashboard?.totalWithdrawn ?? 0).toLocaleString()}`,
      sub: "Lifetime withdrawals",
      icon: TrendingDown,
      light: true,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 px-8 py-8">
        <div className="pointer-events-none absolute -top-20 -right-20 h-80 w-80 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="relative">
          <p className="text-indigo-300 text-sm font-medium mb-1">Your earnings 💰</p>
          <h1 className="text-2xl font-bold text-white">Wallet</h1>
          <p className="text-slate-400 text-sm mt-1">Manage your earnings and request withdrawals.</p>
        </div>
      </div>

      <div className="px-8 pb-8 space-y-6">
        <div className="grid gap-4 md:grid-cols-3">
          {balanceCards.map((c) => (
            <Card key={c.label} className={`border-0 shadow-sm rounded-2xl overflow-hidden ${c.light ? "bg-white shadow-slate-200/80" : ""}`}
              style={!c.light ? { background: "linear-gradient(135deg, #4f46e5, #7c3aed)" } : {}}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${c.light ? "bg-slate-100" : "bg-white/15"}`}>
                    <c.icon className={`h-5 w-5 ${c.light ? "text-slate-500" : "text-white"}`} />
                  </div>
                </div>
                <p className={`text-2xl font-bold leading-none mb-1 ${c.light ? "text-slate-800" : "text-white"}`}>{c.value}</p>
                <p className={`text-xs font-medium ${c.light ? "text-slate-500" : "text-indigo-200"}`}>{c.label}</p>
                <p className={`text-[11px] mt-0.5 ${c.light ? "text-slate-400" : "text-indigo-300"}`}>{c.sub}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex justify-end">
          <Dialog open={isRequestOpen} onOpenChange={setIsRequestOpen}>
            <DialogTrigger asChild>
              <Button
                size="lg"
                disabled={availableBalance < 1000}
                className="bg-indigo-600 hover:bg-indigo-700 rounded-xl gap-2 px-6"
              >
                <ArrowUpRight className="h-5 w-5" />
                Request Withdrawal
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-2xl">
              <DialogHeader>
                <DialogTitle>Request Withdrawal</DialogTitle>
                <DialogDescription>
                  Available: <strong>PKR {availableBalance.toLocaleString()}</strong>. Minimum PKR 1,000.
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField control={form.control} name="amount" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amount (PKR)</FormLabel>
                      <FormControl><Input type="number" min={1000} max={availableBalance} className="rounded-xl" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="method" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Transfer Method</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger className="rounded-xl"><SelectValue placeholder="Select method" /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                          <SelectItem value="easypaisa">Easypaisa</SelectItem>
                          <SelectItem value="jazzcash">JazzCash</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="accountDetails" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Account Details</FormLabel>
                      <FormControl>
                        <Textarea placeholder="IBAN / Account Number / Account Title" className="resize-none rounded-xl" {...field} />
                      </FormControl>
                      <FormDescription>Ensure accuracy to avoid delays.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <div className="flex justify-end pt-2">
                    <Button type="submit" disabled={requestPayout.isPending} className="bg-indigo-600 hover:bg-indigo-700 rounded-xl">
                      {requestPayout.isPending ? "Submitting…" : "Submit Request"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        <Card className="border-0 shadow-sm shadow-slate-200/80 rounded-2xl overflow-hidden">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="text-base font-semibold text-slate-800">Payout History</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/60 hover:bg-slate-50/60">
                  <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Date</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Amount</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Method</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Status</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Processed</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingPayouts ? (
                  <TableRow><TableCell colSpan={5} className="text-center h-24 text-slate-400">Loading…</TableCell></TableRow>
                ) : !payouts || payouts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center">
                      <div className="flex flex-col items-center gap-2 text-slate-400">
                        <WalletIcon className="h-8 w-8 text-slate-300" />
                        <p className="text-sm">No withdrawal requests yet</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  payouts.map((payout) => {
                    const cfg = statusConfig[payout.status] ?? { label: payout.status, className: "bg-slate-50 text-slate-600 border-slate-200" };
                    return (
                      <TableRow key={payout.id} className="hover:bg-slate-50/60">
                        <TableCell className="text-sm text-slate-600">{new Date(payout.requestedAt).toLocaleDateString()}</TableCell>
                        <TableCell className="font-bold text-indigo-600">PKR {payout.amount.toLocaleString()}</TableCell>
                        <TableCell>
                          <div className="text-sm text-slate-700 capitalize">{payout.method.replace("_", " ")}</div>
                          {payout.accountDetails && <div className="text-xs text-slate-400 truncate max-w-[130px]">{payout.accountDetails}</div>}
                        </TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cfg.className}`}>
                            {cfg.label}
                          </span>
                        </TableCell>
                        <TableCell className="text-sm text-slate-500">
                          {payout.processedAt ? new Date(payout.processedAt).toLocaleDateString() : "—"}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
