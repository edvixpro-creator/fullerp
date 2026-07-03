import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAffiliateAuth } from "@/contexts/auth-context";
import { TrendingUp, Users, DollarSign, Award, Sparkles, Loader2, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const CYAN = "#00C2CB";

const STATS = [
  { icon: DollarSign, label: "Avg Monthly Earnings", value: "PKR 45K",  color: "#00C2CB", delay: "0s",   top: "12%", left: "6%"  },
  { icon: Users,      label: "Partner Network",       value: "1,200+",   color: "#34d399", delay: "0.5s", top: "30%", right: "5%" },
  { icon: TrendingUp, label: "Referral Conversions",  value: "68%",      color: "#f472b6", delay: "1s",   top: "60%", left: "4%"  },
  { icon: Award,      label: "Top Partner Tier",      value: "Platinum", color: "#fbbf24", delay: "1.4s", top: "74%", right: "6%" },
];

const PERKS = [
  "Earn 15% commission per referral",
  "Real-time earnings dashboard",
  "Weekly payout via bank/Easypaisa",
  "Exclusive partner training & support",
  "Dedicated referral tracking links",
];

function PartnerPanel() {
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [fade, setFade] = useState(true);
  const phrases = ["Earn More", "Grow Together", "Refer & Reward", "Build Your Network"];

  useEffect(() => {
    const id = setInterval(() => {
      setFade(false);
      setTimeout(() => { setPhraseIdx(i => (i + 1) % phrases.length); setFade(true); }, 400);
    }, 2800);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      className="hidden md:flex md:w-[45%] relative overflow-hidden flex-col items-center justify-center select-none"
      style={{ background: "linear-gradient(145deg,#003d40 0%,#006166 30%,#007b82 60%,#004a50 100%)" }}
    >
      <style>{`
        @keyframes ap-orb-pulse  {0%,100%{transform:scale(1);opacity:0.55}50%{transform:scale(1.18);opacity:0.85}}
        @keyframes ap-orb-drift  {0%{transform:translate(0,0)}33%{transform:translate(30px,-20px)}66%{transform:translate(-20px,25px)}100%{transform:translate(0,0)}}
        @keyframes ap-card-float {0%,100%{transform:translateY(0px)}50%{transform:translateY(-8px)}}
        @keyframes ap-grid-scroll{0%{transform:translateY(0)}100%{transform:translateY(40px)}}
        @keyframes ap-badge-pop  {0%,100%{transform:scale(1);box-shadow:0 0 0 0 rgba(0,194,203,0.4)}50%{transform:scale(1.06);box-shadow:0 0 0 8px rgba(0,194,203,0)}}
      `}</style>

      <div style={{ position:"absolute",inset:0,opacity:0.1,backgroundImage:"radial-gradient(circle,rgba(255,255,255,0.6) 1px,transparent 1px)",backgroundSize:"30px 30px",animation:"ap-grid-scroll 6s linear infinite" }} />
      <div style={{ position:"absolute",top:"-10%",left:"-5%",width:360,height:360,borderRadius:"50%",background:`radial-gradient(circle,${CYAN}88,transparent 70%)`,animation:"ap-orb-pulse 5s ease-in-out infinite,ap-orb-drift 14s ease-in-out infinite" }} />
      <div style={{ position:"absolute",bottom:"-8%",right:"-4%",width:280,height:280,borderRadius:"50%",background:"radial-gradient(circle,#34d39966,transparent 70%)",animation:"ap-orb-pulse 7s ease-in-out infinite 1.5s,ap-orb-drift 18s ease-in-out infinite reverse" }} />

      {STATS.map((s, i) => {
        const Icon = s.icon;
        const pos: Record<string, string> = {};
        if (s.top)          pos.top   = s.top;
        if (s.left)         pos.left  = s.left;
        if ((s as any).right) pos.right = (s as any).right;
        return (
          <div key={i} style={{ position:"absolute",...pos,zIndex:10,background:"rgba(255,255,255,0.07)",border:"1px solid rgba(255,255,255,0.15)",backdropFilter:"blur(14px)",borderRadius:16,padding:"10px 16px",display:"flex",alignItems:"center",gap:10,animation:`ap-card-float ${3+i*0.5}s ease-in-out infinite ${s.delay}`,boxShadow:"0 8px 32px rgba(0,0,0,0.3)" }}>
            <div style={{ width:36,height:36,borderRadius:10,background:`${s.color}22`,border:`1.5px solid ${s.color}55`,display:"flex",alignItems:"center",justifyContent:"center" }}>
              <Icon size={18} color={s.color} />
            </div>
            <div>
              <div style={{ fontSize:10,color:"rgba(255,255,255,0.5)",fontWeight:600,letterSpacing:"0.04em",textTransform:"uppercase" }}>{s.label}</div>
              <div style={{ fontSize:17,color:"white",fontWeight:800,lineHeight:1.2 }}>{s.value}</div>
            </div>
          </div>
        );
      })}

      <div className="relative z-10 text-center px-8">
        <div style={{ display:"inline-flex",alignItems:"center",gap:6,background:"rgba(0,194,203,0.18)",border:`1.5px solid ${CYAN}66`,borderRadius:999,padding:"6px 16px",marginBottom:20,animation:"ap-badge-pop 3s ease-in-out infinite" }}>
          <Sparkles size={13} color={CYAN} />
          <span style={{ fontSize:11,fontWeight:700,color:CYAN,letterSpacing:"0.08em" }}>EDVIXPRO PARTNER PROGRAM</span>
        </div>
        <h2 style={{ fontSize:28,fontWeight:900,color:"white",lineHeight:1.2,marginBottom:8 }}>
          Turn Referrals Into<br /><span style={{ color:CYAN }}>Real Income</span>
        </h2>
        <div style={{ height:26,overflow:"hidden",marginBottom:20 }}>
          <span style={{ display:"inline-block",fontSize:14,fontWeight:700,color:CYAN,opacity:fade?1:0,transition:"opacity 0.4s ease" }}>
            ✦ {phrases[phraseIdx]}
          </span>
        </div>
        <div style={{ display:"flex",flexDirection:"column",gap:6,alignItems:"flex-start",maxWidth:240,margin:"0 auto" }}>
          {PERKS.map((p, i) => (
            <div key={i} style={{ display:"flex",alignItems:"center",gap:8,fontSize:12,color:"rgba(255,255,255,0.78)",fontWeight:500 }}>
              <span style={{ width:18,height:18,borderRadius:"50%",background:`${CYAN}33`,border:`1.5px solid ${CYAN}66`,display:"inline-flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:10,color:CYAN,fontWeight:800 }}>✓</span>
              {p}
            </div>
          ))}
        </div>
      </div>

      <div style={{ position:"absolute",bottom:24,left:0,right:0,textAlign:"center" }}>
        <span style={{ fontSize:12,color:"rgba(255,255,255,0.35)",fontWeight:500 }}>EdvixPro — Partner & Affiliate Program</span>
      </div>
    </div>
  );
}

export default function LoginPage() {
  const { isLoggedIn, login } = useAffiliateAuth();
  const [, navigate] = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isLoggedIn) navigate("/");
  }, [isLoggedIn]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/affiliate/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login failed");
      login(data.token);
      navigate("/");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <PartnerPanel />

      <div className="flex-1 flex flex-col items-center justify-center bg-gray-50 px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 text-center">
            <div className="inline-flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${CYAN}22`, border: `1.5px solid ${CYAN}55` }}>
                <TrendingUp size={16} style={{ color: CYAN }} />
              </div>
              <span className="font-bold text-gray-800">EdvixPro Affiliate</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Welcome back</h1>
            <p className="text-sm text-gray-500 mt-1">Sign in to your partner account</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                disabled={loading}
                required
                autoComplete="email"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPw ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  disabled={loading}
                  required
                  autoComplete="current-password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  tabIndex={-1}
                >
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={loading} style={{ background: CYAN, borderColor: CYAN }}>
              {loading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Signing in…</> : "Sign In"}
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-gray-400">
            New affiliates are added by the admin.{" "}
            <a href="/edvixpro-landing/partner" className="hover:underline font-semibold" style={{ color: CYAN }}>
              Learn about the program →
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
