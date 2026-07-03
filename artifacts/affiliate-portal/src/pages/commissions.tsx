import {
  useListAffiliateCommissions,
  getListAffiliateCommissionsQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BadgeDollarSign, TrendingUp } from "lucide-react";

const statusConfig: Record<string, { label: string; className: string }> = {
  pending:  { label: "Pending",  className: "bg-amber-50 text-amber-700" },
  approved: { label: "Approved", className: "bg-blue-50 text-blue-700" },
  paid:     { label: "Paid",     className: "bg-emerald-50 text-emerald-700" },
  rejected: { label: "Rejected", className: "bg-red-50 text-red-600" },
};

export default function Commissions() {
  const { data: commissions, isLoading } = useListAffiliateCommissions({
    query: { queryKey: getListAffiliateCommissionsQueryKey() }
  });

  const totalPaid = commissions?.filter(c => c.status === "paid").reduce((s, c) => s + c.amount, 0) ?? 0;
  const totalPending = commissions?.filter(c => c.status === "pending" || c.status === "approved").reduce((s, c) => s + c.amount, 0) ?? 0;

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 px-8 py-8">
        <div className="pointer-events-none absolute -top-20 -right-20 h-80 w-80 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="relative flex items-start justify-between gap-4 flex-wrap">
          <div>
            <p className="text-indigo-300 text-sm font-medium mb-1">Earnings tracker 💵</p>
            <h1 className="text-2xl font-bold text-white">Commissions</h1>
            <p className="text-slate-400 text-sm mt-1">Your complete commission history and earnings breakdown.</p>
          </div>
          <div className="flex gap-3 flex-wrap">
            <div className="bg-emerald-500/20 backdrop-blur border border-emerald-400/20 rounded-2xl px-5 py-3 text-center">
              <p className="text-xs text-emerald-300 mb-0.5">Total Paid</p>
              <p className="text-xl font-bold text-emerald-200">PKR {totalPaid.toLocaleString()}</p>
            </div>
            <div className="bg-white/8 backdrop-blur border border-white/10 rounded-2xl px-5 py-3 text-center">
              <p className="text-xs text-slate-400 mb-0.5">Pending</p>
              <p className="text-xl font-bold text-white">PKR {totalPending.toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="px-8 pb-8">
        <Card className="border-0 shadow-sm shadow-slate-200/80 rounded-2xl overflow-hidden">
          <CardHeader className="border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-xl bg-indigo-50 flex items-center justify-center">
                <TrendingUp className="h-4 w-4 text-indigo-500" />
              </div>
              <CardTitle className="text-base font-semibold text-slate-800">Commission History</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/60 hover:bg-slate-50/60">
                  <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wide pl-5">Date</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Reference</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Type</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Amount</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={5} className="text-center h-24 text-slate-400">Loading commissions…</TableCell></TableRow>
                ) : !commissions || commissions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-40 text-center">
                      <div className="flex flex-col items-center gap-2 text-slate-400">
                        <BadgeDollarSign className="h-10 w-10 text-slate-200" />
                        <p className="text-sm font-medium">No commissions yet</p>
                        <p className="text-xs">Share your referral link to start earning</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  commissions.map((c) => {
                    const cfg = statusConfig[c.status] ?? { label: c.status, className: "bg-slate-100 text-slate-600" };
                    return (
                      <TableRow key={c.id} className="hover:bg-slate-50/60">
                        <TableCell className="pl-5 text-sm text-slate-500">{new Date(c.createdAt).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <div className="h-7 w-7 rounded-lg bg-emerald-50 flex items-center justify-center flex-shrink-0">
                              <BadgeDollarSign className="h-3.5 w-3.5 text-emerald-500" />
                            </div>
                            <div>
                              <div className="text-sm font-semibold text-slate-700">{c.referenceLabel}</div>
                              {c.notes && <div className="text-xs text-slate-400 truncate max-w-[180px]">{c.notes}</div>}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-xs font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full capitalize">
                            {c.commissionType.replace("_", " ")}
                          </span>
                        </TableCell>
                        <TableCell className="font-bold text-indigo-600">PKR {c.amount.toLocaleString()}</TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${cfg.className}`}>
                            {cfg.label}
                          </span>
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
