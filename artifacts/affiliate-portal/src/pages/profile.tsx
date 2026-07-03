import { useState, useRef } from "react";
import { useGetAffiliateSelf, useUpdateAffiliateSelf, getGetAffiliateSelfQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import { Camera, Upload, Loader2, User, Shield, CreditCard, CheckCircle2 } from "lucide-react";

async function uploadPhoto(file: File): Promise<string> {
  const urlRes = await fetch("/api/storage/uploads/request-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: file.name, size: file.size, contentType: file.type }),
  });
  if (!urlRes.ok) throw new Error("Failed to get upload URL");
  const { uploadURL, objectPath } = await urlRes.json();
  const putRes = await fetch(uploadURL, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
  if (!putRes.ok) throw new Error("Failed to upload photo");
  return objectPath as string;
}

const profileFormSchema = z.object({
  name:           z.string().min(2, "Name must be at least 2 characters."),
  phone:          z.string().min(1, "Phone number is required."),
  cnic:           z.string().min(1, "CNIC is required."),
  paymentMethod:  z.string().min(1, "Payment method is required."),
  paymentDetails: z.string().min(1, "Payment details are required."),
});
type ProfileFormValues = z.infer<typeof profileFormSchema>;

export default function Profile() {
  const { data: affiliate } = useGetAffiliateSelf({ query: { queryKey: getGetAffiliateSelfQueryKey() } });
  const updateAffiliate = useUpdateAffiliateSelf();
  const queryClient     = useQueryClient();
  const { toast }       = useToast();
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name:           affiliate?.name           || "",
      phone:          affiliate?.phone          || "",
      cnic:           affiliate?.cnic           || "",
      paymentMethod:  affiliate?.paymentMethod  || "",
      paymentDetails: affiliate?.paymentDetails || "",
    },
  });

  if (!affiliate) return null;

  const currentPhotoPath = (affiliate as unknown as { photoUrl?: string }).photoUrl;
  const currentPhotoSrc  = currentPhotoPath
    ? `/api/storage/objects/${currentPhotoPath.replace(/^\/objects\//, "")}`
    : null;
  const initials = affiliate.name?.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "?";

  async function handlePhotoUpload(file: File) {
    setUploadingPhoto(true);
    try {
      const objectPath = await uploadPhoto(file);
      await updateAffiliate.mutateAsync({ data: { photoUrl: objectPath } as any });
      queryClient.invalidateQueries({ queryKey: getGetAffiliateSelfQueryKey() });
      toast({ title: "Photo updated" });
    } catch {
      toast({ title: "Photo upload failed", variant: "destructive" });
    } finally { setUploadingPhoto(false); }
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    handlePhotoUpload(file);
    e.target.value = "";
  }

  function onSubmit(data: ProfileFormValues) {
    updateAffiliate.mutate({ data }, {
      onSuccess: () => { toast({ title: "Profile saved" }); queryClient.invalidateQueries({ queryKey: getGetAffiliateSelfQueryKey() }); },
      onError: () => toast({ title: "Failed to save", variant: "destructive" })
    });
  }

  const profileComplete = !!(affiliate.name && affiliate.phone && affiliate.cnic && affiliate.paymentMethod && affiliate.paymentDetails);

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 px-8 py-8">
        <div className="pointer-events-none absolute -top-20 -right-20 h-80 w-80 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="relative flex items-center gap-5">
          {/* Avatar in hero */}
          <div
            onClick={() => !uploadingPhoto && fileRef.current?.click()}
            className="relative w-16 h-16 rounded-2xl border-2 border-white/20 bg-white/10 flex items-center justify-center overflow-hidden cursor-pointer group flex-shrink-0 hover:border-white/40 transition-colors"
          >
            {currentPhotoSrc ? (
              <>
                <img src={currentPhotoSrc} alt="Profile" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  {uploadingPhoto ? <Loader2 size={16} className="text-white animate-spin" /> : <Camera size={16} className="text-white" />}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center gap-1">
                {uploadingPhoto
                  ? <Loader2 size={20} className="text-white animate-spin" />
                  : initials
                  ? <span className="text-xl font-black text-white">{initials}</span>
                  : <User size={20} className="text-white" />
                }
              </div>
            )}
          </div>
          <div>
            <p className="text-indigo-300 text-sm font-medium mb-0.5">Account settings ⚙️</p>
            <h1 className="text-2xl font-bold text-white">{affiliate.name || "Your Profile"}</h1>
            <div className={`flex items-center gap-1.5 mt-1 text-xs font-medium ${profileComplete ? "text-emerald-300" : "text-amber-300"}`}>
              <CheckCircle2 className="h-3.5 w-3.5" />
              {profileComplete ? "Profile complete — eligible for payouts" : "Complete your profile to receive payouts"}
            </div>
          </div>
        </div>
      </div>

      <div className="px-8 pb-8 max-w-2xl space-y-5">
        {/* Photo card */}
        <Card className="border-0 shadow-sm shadow-slate-200/80 rounded-2xl">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-xl bg-blue-50 flex items-center justify-center">
                <User className="h-4 w-4 text-blue-500" />
              </div>
              <div>
                <CardTitle className="text-sm font-semibold text-slate-800">Profile Photo</CardTitle>
                <CardDescription className="text-xs">Used for identity verification.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-5">
              <div
                onClick={() => !uploadingPhoto && fileRef.current?.click()}
                className="relative w-20 h-20 rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50 flex items-center justify-center overflow-hidden cursor-pointer hover:border-indigo-400 transition-colors group flex-shrink-0"
              >
                {currentPhotoSrc ? (
                  <>
                    <img src={currentPhotoSrc} alt="Profile" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      {uploadingPhoto ? <Loader2 size={16} className="text-white animate-spin" /> : <Camera size={16} className="text-white" />}
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-1 text-indigo-400">
                    {uploadingPhoto ? <Loader2 size={20} className="animate-spin" /> : initials ? <span className="text-2xl font-black">{initials}</span> : <User size={20} />}
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <Button type="button" variant="outline" size="sm" disabled={uploadingPhoto}
                  onClick={() => fileRef.current?.click()}
                  className="rounded-xl border-slate-200 gap-2">
                  {uploadingPhoto ? <><Loader2 className="h-4 w-4 animate-spin" />Uploading…</> : <><Upload className="h-4 w-4" />{currentPhotoSrc ? "Change Photo" : "Upload Photo"}</>}
                </Button>
                <p className="text-xs text-slate-400">JPG, PNG up to 5MB</p>
              </div>
            </div>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFileChange} />
          </CardContent>
        </Card>

        {/* Personal info */}
        <Card className="border-0 shadow-sm shadow-slate-200/80 rounded-2xl">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-xl bg-indigo-50 flex items-center justify-center">
                <Shield className="h-4 w-4 text-indigo-500" />
              </div>
              <div>
                <CardTitle className="text-sm font-semibold text-slate-800">Personal Information</CardTitle>
                <CardDescription className="text-xs">All fields required for payout processing.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem><FormLabel className="text-slate-700">Full Name <span className="text-red-500">*</span></FormLabel><FormControl><Input className="rounded-xl border-slate-200" placeholder="John Doe" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <FormField control={form.control} name="phone" render={({ field }) => (
                    <FormItem><FormLabel className="text-slate-700">Phone <span className="text-red-500">*</span></FormLabel><FormControl><Input className="rounded-xl border-slate-200" placeholder="+92 300 1234567" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="cnic" render={({ field }) => (
                    <FormItem><FormLabel className="text-slate-700">CNIC <span className="text-red-500">*</span></FormLabel><FormControl><Input className="rounded-xl border-slate-200" placeholder="12345-1234567-1" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                </div>

                <div className="border-t border-slate-100 pt-5">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="h-7 w-7 rounded-lg bg-emerald-50 flex items-center justify-center">
                      <CreditCard className="h-3.5 w-3.5 text-emerald-500" />
                    </div>
                    <p className="text-sm font-semibold text-slate-700">Payout Settings</p>
                  </div>
                  <div className="space-y-4">
                    <FormField control={form.control} name="paymentMethod" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-slate-700">Preferred Method <span className="text-red-500">*</span></FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl><SelectTrigger className="rounded-xl border-slate-200"><SelectValue placeholder="Select a payment method" /></SelectTrigger></FormControl>
                          <SelectContent>
                            <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                            <SelectItem value="easypaisa">Easypaisa</SelectItem>
                            <SelectItem value="jazzcash">JazzCash</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="paymentDetails" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-slate-700">Account Details <span className="text-red-500">*</span></FormLabel>
                        <FormControl>
                          <Textarea className="resize-none rounded-xl border-slate-200" placeholder="Account title, account number, bank name…" {...field} />
                        </FormControl>
                        <FormDescription className="text-xs">Used to process your withdrawals. Ensure accuracy.</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                </div>

                <Button type="submit" disabled={updateAffiliate.isPending} className="bg-indigo-600 hover:bg-indigo-700 rounded-xl gap-2">
                  {updateAffiliate.isPending ? <><Loader2 className="h-4 w-4 animate-spin" />Saving…</> : "Save Changes"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
