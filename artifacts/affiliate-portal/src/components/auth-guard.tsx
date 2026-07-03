import { useState, useRef } from "react";
import { useAffiliateAuth } from "@/contexts/auth-context";
import { useGetAffiliateSelf, getGetAffiliateSelfQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, UserPlus, Clock, AlertCircle, Upload, X, Camera, LogOut } from "lucide-react";
import { AppLayout } from "./layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { logoutAffiliate } from "@/lib/affiliate-auth";

/* ── Photo upload helper ── */
async function uploadPhoto(file: File): Promise<string> {
  const urlRes = await fetch("/api/storage/uploads/request-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: file.name, size: file.size, contentType: file.type }),
  });
  if (!urlRes.ok) throw new Error("Failed to get upload URL");
  const { uploadURL, objectPath } = await urlRes.json();
  const putRes = await fetch(uploadURL, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  });
  if (!putRes.ok) throw new Error("Failed to upload photo");
  return objectPath as string;
}

/* ── Photo picker ── */
function PhotoPicker({
  value, onChange, disabled,
}: { value: File | null; onChange: (f: File | null) => void; disabled?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const preview = value ? URL.createObjectURL(value) : null;

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        onClick={() => !disabled && ref.current?.click()}
        className="relative w-24 h-24 rounded-full border-2 border-dashed border-primary/40 bg-muted flex items-center justify-center overflow-hidden cursor-pointer hover:border-primary transition-colors group"
      >
        {preview ? (
          <>
            <img src={preview} alt="Preview" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <Camera size={18} className="text-white" />
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-1 text-muted-foreground">
            <Upload size={22} />
            <span className="text-[10px] font-semibold">Upload Photo</span>
          </div>
        )}
      </div>
      {value && (
        <button
          type="button"
          onClick={() => onChange(null)}
          disabled={disabled}
          className="text-xs text-destructive hover:underline flex items-center gap-1"
        >
          <X size={11} /> Remove
        </button>
      )}
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="hidden"
        disabled={disabled}
        onChange={(e) => onChange(e.target.files?.[0] ?? null)}
      />
      <p className="text-[11px] text-muted-foreground text-center">Profile photo <span className="text-destructive">*</span><br />JPG, PNG up to 5MB</p>
    </div>
  );
}

/* ── Sign-out link ── */
function SignOutLink({ label = "Use a different account" }: { label?: string }) {
  const { logout } = useAffiliateAuth();
  return (
    <button
      type="button"
      onClick={() => { logout(); logoutAffiliate(); }}
      className="text-xs text-muted-foreground hover:text-foreground hover:underline"
    >
      {label}
    </button>
  );
}

/* ── Apply Form ── */
function ApplyForm({ onApplied }: { onApplied: () => void }) {
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [form, setForm] = useState({
    email: "",
    name: "",
    phone: "",
    cnic: "",
    paymentMethod: "",
    paymentDetails: "",
  });

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!photo) { toast({ title: "Profile photo is required", variant: "destructive" }); return; }
    if (!form.email.trim()) { toast({ title: "Email is required", variant: "destructive" }); return; }
    if (!form.name.trim()) { toast({ title: "Full name is required", variant: "destructive" }); return; }
    if (!form.phone.trim()) { toast({ title: "Phone number is required", variant: "destructive" }); return; }
    if (!form.cnic.trim()) { toast({ title: "CNIC is required", variant: "destructive" }); return; }
    if (!form.paymentMethod) { toast({ title: "Payment method is required", variant: "destructive" }); return; }
    if (!form.paymentDetails.trim()) { toast({ title: "Payment details are required", variant: "destructive" }); return; }

    setSubmitting(true);
    try {
      let photoUrl: string | undefined;
      try {
        photoUrl = await uploadPhoto(photo);
      } catch {
        toast({ title: "Photo upload failed", description: "Please try again.", variant: "destructive" });
        setSubmitting(false);
        return;
      }

      const res = await fetch("/api/affiliate/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          cnic: form.cnic.trim(),
          paymentMethod: form.paymentMethod,
          paymentDetails: form.paymentDetails.trim(),
          photoUrl,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as { error?: string }).error ?? `Server error ${res.status}`);
      }
      toast({ title: "Application submitted!", description: "We'll review and get back to you soon." });
      onApplied();
    } catch (err: unknown) {
      toast({ title: "Submission failed", description: err instanceof Error ? err.message : String(err), variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center pb-2">
          <div className="flex justify-center mb-3">
            <div className="p-3 rounded-full bg-primary/10">
              <UserPlus className="h-6 w-6 text-primary" />
            </div>
          </div>
          <CardTitle className="text-2xl">Apply to Become an Affiliate</CardTitle>
          <CardDescription>
            All fields are required. We'll review your application and activate your account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">

            <div className="flex flex-col items-center pb-2">
              <PhotoPicker value={photo} onChange={setPhoto} disabled={submitting} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="af-email">Email <span className="text-destructive">*</span></Label>
              <Input id="af-email" type="email" placeholder="your@email.com"
                value={form.email} onChange={set("email")} disabled={submitting} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="af-name">Full Name <span className="text-destructive">*</span></Label>
              <Input id="af-name" placeholder="Your full name"
                value={form.name} onChange={set("name")} disabled={submitting} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="af-phone">Phone <span className="text-destructive">*</span></Label>
                <Input id="af-phone" placeholder="+92 300 0000000"
                  value={form.phone} onChange={set("phone")} disabled={submitting} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="af-cnic">CNIC <span className="text-destructive">*</span></Label>
                <Input id="af-cnic" placeholder="35202-1234567-1"
                  value={form.cnic} onChange={set("cnic")} disabled={submitting} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Payment Method <span className="text-destructive">*</span></Label>
              <Select value={form.paymentMethod}
                onValueChange={(v) => setForm((f) => ({ ...f, paymentMethod: v }))}
                disabled={submitting}>
                <SelectTrigger>
                  <SelectValue placeholder="Select method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bank">Bank Transfer</SelectItem>
                  <SelectItem value="jazzcash">JazzCash</SelectItem>
                  <SelectItem value="easypaisa">EasyPaisa</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="af-pd">Payment Details <span className="text-destructive">*</span></Label>
              <Input id="af-pd"
                placeholder={
                  form.paymentMethod === "bank"
                    ? "Account title / Account number / Bank name"
                    : form.paymentMethod === "jazzcash" || form.paymentMethod === "easypaisa"
                    ? "Mobile wallet number"
                    : "Account / wallet details"
                }
                value={form.paymentDetails} onChange={set("paymentDetails")} disabled={submitting} />
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Submitting…</> : "Submit Application"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

/* ── Pending / Rejected / Suspended card ── */
function PendingCard({ status, onSignOut }: { status?: string; onSignOut: () => void }) {
  const isPending   = !status || status === "pending";
  const isSuspended = status === "suspended";
  const isRejected  = status === "rejected";

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center pb-2">
          <div className="flex justify-center mb-3">
            <div className={`p-3 rounded-full ${isSuspended || isRejected ? "bg-destructive/10" : "bg-amber-500/10"}`}>
              {isSuspended || isRejected
                ? <AlertCircle className="h-6 w-6 text-destructive" />
                : <Clock className="h-6 w-6 text-amber-500" />}
            </div>
          </div>
          <CardTitle className="text-2xl">
            {isPending ? "Application Under Review" : isSuspended ? "Account Suspended" : isRejected ? "Application Not Approved" : "Account Inactive"}
          </CardTitle>
          <CardDescription>
            {isPending
              ? "Your application is being reviewed. We'll notify you once it's approved."
              : isSuspended
              ? "Your affiliate account has been suspended. Please contact support for assistance."
              : isRejected
              ? "Your affiliate application was not approved. Please contact support for more information."
              : "Your affiliate account is not currently active."}
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center space-y-3">
          <Button className="w-full" asChild>
            <a href="mailto:support@edvixpro.com">Contact Support</a>
          </Button>
          <div className="pt-1">
            <button
              type="button"
              onClick={onSignOut}
              className="text-xs text-muted-foreground hover:text-foreground hover:underline flex items-center gap-1 mx-auto"
            >
              <LogOut size={11} /> Sign out
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/* ── Auth Guard ── */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isLoaded, isLoggedIn, logout } = useAffiliateAuth();
  const queryClient = useQueryClient();
  const [applied, setApplied] = useState(false);
  const BASE = (import.meta.env.BASE_URL || "/affiliate-portal/").replace(/\/$/, "");

  const {
    data: affiliate,
    isLoading: isLoadingAffiliate,
    error: affiliateError,
  } = useGetAffiliateSelf({
    query: {
      enabled: isLoaded && isLoggedIn,
      retry: false,
    },
  });

  function handleSignOut() {
    logout();
    logoutAffiliate();
  }

  if (!isLoaded || (isLoggedIn && isLoadingAffiliate)) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-muted/40">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isLoggedIn) {
    window.location.replace(window.location.origin + BASE + "/login");
    return null;
  }

  const errAny = affiliateError as { status?: number; data?: { status?: string } } | null;
  const errStatus: number | null = errAny?.status ?? null;

  if (affiliateError) {
    if (errStatus === 404) {
      if (applied) return <PendingCard status="pending" onSignOut={handleSignOut} />;
      return (
        <ApplyForm
          onApplied={() => {
            setApplied(true);
            queryClient.invalidateQueries({ queryKey: getGetAffiliateSelfQueryKey() });
          }}
        />
      );
    }
    const errBody = errAny?.data;
    return <PendingCard status={errBody?.status} onSignOut={handleSignOut} />;
  }

  if (affiliate && affiliate.status !== "approved") {
    return <PendingCard status={affiliate.status} onSignOut={handleSignOut} />;
  }

  return <AppLayout>{children}</AppLayout>;
}
