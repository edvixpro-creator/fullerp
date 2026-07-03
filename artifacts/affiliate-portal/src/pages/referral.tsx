import { useGetAffiliateSelf, getGetAffiliateSelfQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { QRCodeCanvas } from "qrcode.react";
import { Copy, Share2, Mail, Link as LinkIcon, TrendingUp, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Referral() {
  const { data: affiliate } = useGetAffiliateSelf({
    query: { queryKey: getGetAffiliateSelfQueryKey() }
  });
  const { toast } = useToast();

  if (!affiliate) return null;

  const referralUrl = `https://edvixpro.com/r/${affiliate.referralCode}`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(referralUrl);
    toast({ title: "Copied!", description: "Referral link copied to clipboard." });
  };

  const shareWhatsApp = () => {
    window.open(`https://wa.me/?text=Check out EdvixPro School ERP: ${referralUrl}`, "_blank");
  };

  const shareEmail = () => {
    window.open(`mailto:?subject=EdvixPro School ERP&body=Check out EdvixPro School ERP: ${referralUrl}`, "_blank");
  };

  const perks = [
    { icon: TrendingUp, label: "10% lifetime commission", desc: "Earn recurring commissions on every payment" },
    { icon: Zap,        label: "Instant tracking",        desc: "Real-time lead and conversion tracking" },
    { icon: LinkIcon,  label: "Unique referral link",    desc: "One link, unlimited referrals" },
  ];

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 px-8 py-8">
        <div className="pointer-events-none absolute -top-20 -right-20 h-80 w-80 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="relative">
          <p className="text-indigo-300 text-sm font-medium mb-1">Your referral hub 🔗</p>
          <h1 className="text-2xl font-bold text-white">Referral Link</h1>
          <p className="text-slate-400 text-sm mt-1">Share your link and earn 10% lifetime recurring commissions.</p>
        </div>
      </div>

      <div className="px-8 pb-8">
        <div className="grid gap-6 lg:grid-cols-5">
          {/* Main card */}
          <div className="lg:col-span-3 space-y-4">
            <Card className="border-0 shadow-sm shadow-slate-200/80 rounded-2xl">
              <CardHeader>
                <CardTitle className="text-base font-semibold text-slate-800">Your Unique Link</CardTitle>
                <CardDescription>Anyone who signs up using this link will be tracked as your referral.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input readOnly value={referralUrl} className="pl-9 bg-slate-50 border-slate-200 text-slate-700 font-mono text-sm rounded-xl" />
                  </div>
                  <Button onClick={copyToClipboard} className="bg-indigo-600 hover:bg-indigo-700 rounded-xl gap-2 shrink-0">
                    <Copy className="h-4 w-4" /> Copy
                  </Button>
                </div>

                <div className="flex gap-3">
                  <Button variant="outline" className="flex-1 rounded-xl gap-2 border-slate-200 hover:bg-slate-50 text-slate-700" onClick={shareWhatsApp}>
                    <Share2 className="h-4 w-4 text-emerald-600" />
                    WhatsApp
                  </Button>
                  <Button variant="outline" className="flex-1 rounded-xl gap-2 border-slate-200 hover:bg-slate-50 text-slate-700" onClick={shareEmail}>
                    <Mail className="h-4 w-4 text-blue-600" />
                    Email
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Perks */}
            <div className="grid gap-3">
              {perks.map((p) => (
                <div key={p.label} className="flex items-start gap-4 bg-white border border-slate-100 rounded-2xl p-4 shadow-sm shadow-slate-200/60">
                  <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-indigo-50">
                    <p.icon className="h-5 w-5 text-indigo-500" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-700">{p.label}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{p.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* QR card */}
          <Card className="lg:col-span-2 border-0 shadow-sm shadow-slate-200/80 rounded-2xl">
            <CardContent className="flex flex-col items-center justify-center h-full p-8 gap-5">
              <p className="text-sm font-semibold text-slate-700">Scan QR Code</p>
              <div className="bg-white p-4 rounded-2xl shadow-md border border-slate-100">
                <QRCodeCanvas value={referralUrl} size={180} />
              </div>
              <div className="text-center">
                <p className="text-xs text-slate-400">Share this QR to let schools</p>
                <p className="text-xs text-slate-400">sign up via your referral</p>
              </div>
              <div className="w-full bg-slate-50 rounded-xl px-4 py-2.5 text-center">
                <p className="text-[11px] text-slate-400 font-mono break-all">{affiliate.referralCode}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
