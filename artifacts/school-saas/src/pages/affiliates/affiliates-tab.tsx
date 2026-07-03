import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { UserPlus, Search, CheckCircle, XCircle, Copy, ExternalLink, Trash2, Eye, RefreshCw, KeyRound, EyeOff, Mail, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const DEFAULT_AFFILIATE_PASSWORD = "EdvixPro@2024";

function WhatsAppIcon({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  );
}

function waLink(phone: string): string {
  const cleaned = phone.replace(/\D/g, "");
  const normalized = cleaned.startsWith("0") ? "92" + cleaned.slice(1) : cleaned;
  return `https://wa.me/${normalized}`;
}

const fmt = (n: number) => "PKR " + Math.round(n).toLocaleString("en-PK");

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-amber-100 text-amber-700",
  approved: "bg-green-100 text-green-700",
  rejected: "bg-red-100 text-red-700",
  suspended: "bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300",
};
const LEVEL_COLORS: Record<string, string> = {
  bronze: "bg-amber-100 text-amber-700",
  silver: "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300",
  gold: "bg-yellow-100 text-yellow-700",
  platinum: "bg-purple-100 text-purple-700",
};

const EMPTY_FORM = { name: "", email: "", phone: "", cnic: "", paymentMethod: "bank", paymentDetails: "", notes: "" };

export default function AffiliatesTab({ onNavigate: _ }: { onNavigate: (t: string) => void }) {
  const { toast } = useToast();
  const [affs, setAffs]       = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState("");
  const [statusF, setStatusF] = useState("all");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm]       = useState({ ...EMPTY_FORM });
  const [saving, setSaving]   = useState(false);
  const [detail, setDetail]   = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [credAffiliate, setCredAffiliate] = useState<any>(null);
  const [showCredPw, setShowCredPw]       = useState(false);
  const [copiedField, setCopiedField]     = useState<"email" | "password" | null>(null);

  function copyField(text: string, field: "email" | "password") {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    });
  }

  async function load() {
    setLoading(true);
    try {
      const r = await fetch("/api/affiliates", { cache: "no-store" });
      if (!r.ok) { toast({ title: "Failed to load affiliates", variant: "destructive" }); return; }
      const data = await r.json();
      setAffs(Array.isArray(data) ? data : []);
    } catch { toast({ title: "Failed to load", variant: "destructive" }); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  async function openDetail(id: string) {
    setDetailLoading(true);
    setDetail({ id });
    try {
      const r = await fetch(`/api/affiliates/${id}`, { cache: "no-store" });
      setDetail(await r.json());
    } catch { toast({ title: "Failed to load", variant: "destructive" }); }
    finally { setDetailLoading(false); }
  }

  async function setStatus(id: string, status: string) {
    try {
      await fetch(`/api/affiliates/${id}/status`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      toast({ title: `Affiliate ${status}` });
      await load();
      if (detail?.id === id) await openDetail(id);
    } catch { toast({ title: "Failed", variant: "destructive" }); }
  }

  async function saveNew() {
    if (!form.name || !form.email) { toast({ title: "Name and email required", variant: "destructive" }); return; }
    setSaving(true);
    try {
      const r = await fetch("/api/affiliates", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      if (!r.ok) { const e = await r.json(); toast({ title: e.error || "Failed", variant: "destructive" }); return; }
      toast({ title: "Affiliate added" });
      setShowAdd(false); setForm({ ...EMPTY_FORM }); await load();
    } catch { toast({ title: "Failed", variant: "destructive" }); }
    finally { setSaving(false); }
  }

  async function deleteAff(id: string) {
    if (!confirm("Delete this affiliate? This cannot be undone.")) return;
    await fetch(`/api/affiliates/${id}`, { method: "DELETE" });
    toast({ title: "Deleted" });
    setDetail(null); await load();
  }

  const filtered = affs.filter(a =>
    (statusF === "all" || a.status === statusF) &&
    (a.name.toLowerCase().includes(search.toLowerCase()) || a.email.toLowerCase().includes(search.toLowerCase()) || a.referralCode.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-4 mt-4">
      <div className="flex flex-wrap items-center gap-2 justify-between">
        <div className="flex gap-2 flex-1 min-w-0">
          <div className="relative flex-1 max-w-xs">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-8 h-8 text-xs" placeholder="Search name, email, code…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Select value={statusF} onValueChange={setStatusF}>
            <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="suspended">Suspended</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={load}><RefreshCw size={13} /></Button>
          <Button size="sm" className="bg-[#1e3a5f] text-white" onClick={() => setShowAdd(true)}>
            <UserPlus size={13} className="mr-1" /> Add Affiliate
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>
      ) : filtered.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No affiliates found</CardContent></Card>
      ) : (
        <div className="space-y-2">
          {filtered.map(a => (
            <Card key={a.id} className="hover:shadow-sm transition-shadow">
              <CardContent className="p-3 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-semibold truncate">{a.name}</p>
                    <Badge className={`${STATUS_COLORS[a.status]} border-0 text-[10px] capitalize`}>{a.status}</Badge>
                    <Badge className={`${LEVEL_COLORS[a.level]} border-0 text-[10px] capitalize`}>{a.level}</Badge>
                  </div>
                  <div className="flex items-center gap-3 mt-0.5">
                    <p className="text-[11px] text-muted-foreground truncate">{a.email}</p>
                    <code className="text-[11px] bg-gray-100 dark:bg-gray-700 px-1.5 rounded font-mono flex items-center gap-1">
                      {a.referralCode}
                      <Copy size={10} className="cursor-pointer hover:text-blue-600" onClick={() => { navigator.clipboard.writeText(a.referralCode); toast({ title: "Copied!" }); }} />
                    </code>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {a.totalReferrals} referrals · {a.totalConversions} conversions · {fmt(a.totalEarnings)} earned
                  </p>
                </div>
                <div className="flex gap-1 shrink-0">
                  {a.status === "pending" && <>
                    <Button size="sm" variant="outline" className="h-7 text-[11px] text-green-700 border-green-200 hover:bg-green-50" onClick={() => setStatus(a.id, "approved")}>
                      <CheckCircle size={12} className="mr-1" />Approve
                    </Button>
                    <Button size="sm" variant="outline" className="h-7 text-[11px] text-red-600 border-red-200 hover:bg-red-50" onClick={() => setStatus(a.id, "rejected")}>
                      <XCircle size={12} className="mr-1" />Reject
                    </Button>
                  </>}
                  {a.status === "approved" && (
                    <Button size="sm" variant="outline" className="h-7 text-[11px] text-amber-600 border-amber-200" onClick={() => setStatus(a.id, "suspended")}>Suspend</Button>
                  )}
                  {a.status === "suspended" && (
                    <Button size="sm" variant="outline" className="h-7 text-[11px] text-green-700 border-green-200" onClick={() => setStatus(a.id, "approved")}>Reinstate</Button>
                  )}
                  {a.phone && (
                    <a href={waLink(a.phone)} target="_blank" rel="noreferrer">
                      <Button size="sm" variant="outline" className="h-7 w-7 p-0 text-[#25D366] border-[#25D366]/30 hover:bg-[#25D366]/10">
                        <WhatsAppIcon size={13} />
                      </Button>
                    </a>
                  )}
                  <Button size="sm" variant="outline" className="h-7 w-7 p-0 text-amber-600 border-amber-200 hover:bg-amber-50"
                    title="View login credentials"
                    onClick={() => { setCredAffiliate(a); setShowCredPw(false); setCopiedField(null); }}>
                    <KeyRound size={12} />
                  </Button>
                  <Button size="sm" variant="outline" className="h-7 w-7 p-0" onClick={() => openDetail(a.id)}><Eye size={12} /></Button>
                  <Button size="sm" variant="outline" className="h-7 w-7 p-0 text-red-500 border-red-200" onClick={() => deleteAff(a.id)}><Trash2 size={12} /></Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add Affiliate</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            {[
              { key: "name",    label: "Full Name *",    type: "text" },
              { key: "email",   label: "Email *",        type: "email" },
              { key: "phone",   label: "Phone",          type: "text" },
              { key: "cnic",    label: "CNIC (optional)",type: "text" },
            ].map(({ key, label, type }) => (
              <div key={key} className="space-y-1">
                <Label className="text-xs">{label}</Label>
                <Input type={type} className="h-8 text-sm" value={(form as any)[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} />
              </div>
            ))}
            <div className="space-y-1">
              <Label className="text-xs">Payment Method</Label>
              <Select value={form.paymentMethod} onValueChange={v => setForm(f => ({ ...f, paymentMethod: v }))}>
                <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="bank">Bank Transfer</SelectItem>
                  <SelectItem value="easypaisa">Easypaisa</SelectItem>
                  <SelectItem value="jazzcash">JazzCash</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Account / Payment Details</Label>
              <Input className="h-8 text-sm" placeholder="Account no / phone number" value={form.paymentDetails} onChange={e => setForm(f => ({ ...f, paymentDetails: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Notes</Label>
              <Input className="h-8 text-sm" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button className="bg-[#1e3a5f] text-white" onClick={saveNew} disabled={saving}>{saving ? "Saving…" : "Add Affiliate"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Credentials dialog */}
      <Dialog open={!!credAffiliate} onOpenChange={(o) => { if (!o) setCredAffiliate(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound size={16} className="text-amber-600" /> Login Credentials
            </DialogTitle>
          </DialogHeader>
          {credAffiliate && (
            <div className="space-y-4 py-2">
              <p className="text-xs text-muted-foreground">
                Affiliate portal login for <span className="font-semibold text-foreground">{credAffiliate.name}</span>
              </p>

              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground uppercase tracking-wide font-semibold">Email</label>
                <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2">
                  <Mail size={14} className="text-muted-foreground shrink-0" />
                  <span className="flex-1 text-sm font-mono truncate">{credAffiliate.email}</span>
                  <button type="button" onClick={() => copyField(credAffiliate.email, "email")}
                    className="text-muted-foreground hover:text-foreground transition-colors" title="Copy email">
                    {copiedField === "email" ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground uppercase tracking-wide font-semibold">Default Password</label>
                <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2">
                  <KeyRound size={14} className="text-muted-foreground shrink-0" />
                  <span className="flex-1 text-sm font-mono">
                    {showCredPw ? DEFAULT_AFFILIATE_PASSWORD : "••••••••••••"}
                  </span>
                  <button type="button" onClick={() => setShowCredPw(v => !v)}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                    title={showCredPw ? "Hide" : "Show"}>
                    {showCredPw ? <EyeOff size={13} /> : <Eye size={13} />}
                  </button>
                  <button type="button" onClick={() => copyField(DEFAULT_AFFILIATE_PASSWORD, "password")}
                    className="text-muted-foreground hover:text-foreground transition-colors" title="Copy password">
                    {copiedField === "password" ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                  </button>
                </div>
                <p className="text-[11px] text-muted-foreground">System default — affiliate should change it after first login.</p>
              </div>

              <a href="/affiliate-portal/login" target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full py-2 rounded-lg bg-[#1e3a5f] hover:bg-[#16304f] text-white text-sm font-semibold transition-colors">
                <KeyRound size={14} /> Open Affiliate Portal Login
              </a>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Detail dialog */}
      <Dialog open={!!detail} onOpenChange={() => setDetail(null)}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Affiliate Detail</DialogTitle></DialogHeader>
          {detailLoading ? <Skeleton className="h-40" /> : detail && (
            <div className="space-y-4 py-2">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-muted-foreground text-xs">Name</span><p className="font-medium">{detail.name}</p></div>
                <div><span className="text-muted-foreground text-xs">Email</span><p className="font-medium">{detail.email}</p></div>
                <div>
                  <span className="text-muted-foreground text-xs">Phone</span>
                  <div className="flex items-center gap-1.5">
                    <p>{detail.phone ?? "—"}</p>
                    {detail.phone && (
                      <a href={waLink(detail.phone)} target="_blank" rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#25D366] text-[11px] hover:underline">
                        <WhatsAppIcon size={11} /> WhatsApp
                      </a>
                    )}
                  </div>
                </div>
                <div><span className="text-muted-foreground text-xs">CNIC</span><p>{detail.cnic ?? "—"}</p></div>
                <div><span className="text-muted-foreground text-xs">Referral Code</span>
                  <code className="bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded text-xs font-mono flex items-center gap-1 w-fit">
                    {detail.referralCode}
                    <Copy size={10} className="cursor-pointer" onClick={() => { navigator.clipboard.writeText(detail.referralCode); toast({ title: "Copied!" }); }} />
                  </code>
                </div>
                <div><span className="text-muted-foreground text-xs">Level</span>
                  <Badge className={`${LEVEL_COLORS[detail.level]} border-0 text-[10px] capitalize mt-0.5`}>{detail.level}</Badge>
                </div>
                <div><span className="text-muted-foreground text-xs">Payment Method</span><p className="capitalize">{detail.paymentMethod ?? "—"}</p></div>
                <div><span className="text-muted-foreground text-xs">Payment Details</span><p>{detail.paymentDetails ?? "—"}</p></div>
                <div><span className="text-muted-foreground text-xs">Total Referrals</span><p className="font-semibold">{detail.totalReferrals}</p></div>
                <div><span className="text-muted-foreground text-xs">Conversions</span><p className="font-semibold">{detail.totalConversions}</p></div>
                <div><span className="text-muted-foreground text-xs">Total Earned</span><p className="font-semibold text-emerald-700">{fmt(detail.totalEarnings ?? 0)}</p></div>
                <div><span className="text-muted-foreground text-xs">Pending Payouts</span><p className="font-semibold text-orange-600">{fmt(detail.pendingPayouts ?? 0)}</p></div>
              </div>
              {detail.notes && <p className="text-xs text-muted-foreground border rounded p-2">{detail.notes}</p>}
              <div>
                <p className="text-xs font-semibold mb-1">Recent Clicks ({(detail.clicks ?? []).length})</p>
                {(detail.clicks ?? []).slice(0, 5).map((c: any) => (
                  <p key={c.id} className="text-[11px] text-muted-foreground">{new Date(c.createdAt).toLocaleString()} — {c.ipAddress ?? "unknown IP"}</p>
                ))}
              </div>
              <div>
                <p className="text-xs font-semibold mb-1">Commissions ({(detail.commissions ?? []).length})</p>
                {(detail.commissions ?? []).slice(0, 5).map((c: any) => (
                  <div key={c.id} className="flex justify-between text-[11px] border-b dark:border-gray-700 py-1">
                    <span className="capitalize">{c.referenceType} · {c.referenceLabel ?? "—"}</span>
                    <span className="font-semibold text-emerald-700">+{fmt(c.amount)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetail(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
