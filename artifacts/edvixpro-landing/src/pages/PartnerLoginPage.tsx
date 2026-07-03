import { useState, useEffect } from "react";
import { Link } from "wouter";
import {
  TrendingUp, Users, DollarSign, Award, Sparkles, ArrowRight,
  ShieldCheck, LogIn,
} from "lucide-react";

const CYAN       = "#00C2CB";
const APP_ORIGIN = window.location.origin;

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
  const [fade, setFade]           = useState(true);
  const phrases = ["Earn More", "Grow Together", "Refer & Reward", "Build Your Network"];

  useEffect(() => {
    const id = setInterval(() => {
      setFade(false);
      setTimeout(() => { setPhraseIdx(i => (i + 1) % phrases.length); setFade(true); }, 400);
    }, 2800);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="hidden md:flex md:w-[55%] relative overflow-hidden flex-col items-center justify-center select-none"
      style={{ background: "linear-gradient(145deg, #003d40 0%, #006166 30%, #007b82 60%, #004a50 100%)" }}>
      <style>{`
        @keyframes p-orb-pulse  { 0%,100%{transform:scale(1);opacity:0.55}50%{transform:scale(1.18);opacity:0.85} }
        @keyframes p-orb-drift  { 0%{transform:translate(0,0)}33%{transform:translate(30px,-20px)}66%{transform:translate(-20px,25px)}100%{transform:translate(0,0)} }
        @keyframes p-card-float { 0%,100%{transform:translateY(0px)}50%{transform:translateY(-8px)} }
        @keyframes p-grid-scroll{ 0%{transform:translateY(0)}100%{transform:translateY(40px)} }
        @keyframes p-badge-pop  { 0%,100%{transform:scale(1);box-shadow:0 0 0 0 rgba(0,194,203,0.4)}50%{transform:scale(1.06);box-shadow:0 0 0 8px rgba(0,194,203,0)} }
      `}</style>

      <div style={{ position:"absolute",inset:0,opacity:0.1,backgroundImage:"radial-gradient(circle,rgba(255,255,255,0.6) 1px,transparent 1px)",backgroundSize:"30px 30px",animation:"p-grid-scroll 6s linear infinite" }} />
      <div style={{ position:"absolute",top:"-10%",left:"-5%",width:380,height:380,borderRadius:"50%",background:`radial-gradient(circle,${CYAN}88,transparent 70%)`,animation:"p-orb-pulse 5s ease-in-out infinite,p-orb-drift 14s ease-in-out infinite" }} />
      <div style={{ position:"absolute",bottom:"-8%",right:"-4%",width:300,height:300,borderRadius:"50%",background:"radial-gradient(circle,#34d39966,transparent 70%)",animation:"p-orb-pulse 7s ease-in-out infinite 1.5s,p-orb-drift 18s ease-in-out infinite reverse" }} />

      {STATS.map((s, i) => {
        const Icon = s.icon;
        const pos: Record<string,string> = {};
        if (s.top) pos.top = s.top;
        if (s.left) pos.left = s.left;
        if ((s as any).right) pos.right = (s as any).right;
        return (
          <div key={i} style={{ position:"absolute",...pos,zIndex:10,background:"rgba(255,255,255,0.07)",border:"1px solid rgba(255,255,255,0.15)",backdropFilter:"blur(14px)",borderRadius:16,padding:"10px 16px",display:"flex",alignItems:"center",gap:10,animation:`p-card-float ${3+i*0.5}s ease-in-out infinite ${s.delay}`,boxShadow:"0 8px 32px rgba(0,0,0,0.3)" }}>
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

      <div className="relative z-10 text-center px-10">
        <div style={{ display:"inline-flex",alignItems:"center",gap:6,background:"rgba(0,194,203,0.18)",border:`1.5px solid ${CYAN}66`,borderRadius:999,padding:"6px 16px",marginBottom:20,animation:"p-badge-pop 3s ease-in-out infinite" }}>
          <Sparkles size={13} color={CYAN} />
          <span style={{ fontSize:11,fontWeight:700,color:CYAN,letterSpacing:"0.08em" }}>EDVIXPRO PARTNER PROGRAM</span>
        </div>
        <h2 style={{ fontSize:30,fontWeight:900,color:"white",lineHeight:1.2,marginBottom:8 }}>
          Turn Referrals Into<br />
          <span style={{ color:CYAN }}>Real Income</span>
        </h2>
        <div style={{ height:28,overflow:"hidden",marginBottom:22 }}>
          <span style={{ display:"inline-block",fontSize:15,fontWeight:700,color:CYAN,opacity:fade?1:0,transition:"opacity 0.4s ease" }}>✦ {phrases[phraseIdx]}</span>
        </div>
        <div style={{ display:"flex",flexDirection:"column",gap:6,alignItems:"flex-start",maxWidth:260,margin:"0 auto" }}>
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

export default function PartnerLoginPage() {
  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <PartnerPanel />

      {/* ── RIGHT PANEL ─────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col items-center justify-center bg-white px-8 py-12">
        <div className="w-full max-w-sm space-y-8">

          <div className="flex justify-between items-center">
            <Link to="/partner" className="text-xs text-gray-400 hover:text-gray-600 transition-colors">← Partner Program</Link>
            <Link to="/"        className="text-xs text-gray-400 hover:text-gray-600 transition-colors">Home →</Link>
          </div>

          {/* Header */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full"
                style={{ background:`${CYAN}18`, color:CYAN, border:`1px solid ${CYAN}44` }}>
                <Sparkles size={11} /> Partner Portal
              </span>
            </div>
            <h1 className="text-2xl font-extrabold text-gray-900">Partner Login</h1>
            <p className="text-sm text-gray-500 leading-relaxed">
              Access your affiliate dashboard to track referrals, commissions, and payouts.
            </p>
          </div>

          {/* Trust badges */}
          <div className="rounded-2xl border p-5 space-y-3" style={{ borderColor:`${CYAN}33`, background:`${CYAN}08` }}>
            {[
              { icon: ShieldCheck, text: "Secure login via EdvixPro's encrypted portal" },
              { icon: TrendingUp,  text: "Real-time commission & referral tracking" },
              { icon: DollarSign,  text: "Weekly payouts — bank, Easypaisa, JazzCash" },
            ].map(({ icon: Icon, text }, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{ background:`${CYAN}22` }}>
                  <Icon size={15} style={{ color:CYAN }} />
                </div>
                <p className="text-sm text-gray-600 leading-snug pt-1">{text}</p>
              </div>
            ))}
          </div>

          {/* CTA */}
          <button
            onClick={() => { window.location.href = `${APP_ORIGIN}/affiliate-portal/login`; }}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-black text-white transition-all hover:brightness-110 hover:-translate-y-0.5"
            style={{ background:`linear-gradient(135deg, #007b82, ${CYAN})`, boxShadow:`0 8px 20px ${CYAN}44` }}>
            <LogIn size={15} /> Enter Partner Portal
          </button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-100" /></div>
            <div className="relative text-center"><span className="bg-white px-3 text-xs text-gray-400">not a partner yet?</span></div>
          </div>

          <Link to="/partner"
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold border transition-all hover:-translate-y-0.5"
            style={{ borderColor:`${CYAN}55`, color:CYAN }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = `${CYAN}0d`; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = ""; }}>
            Learn About the Program <ArrowRight size={14} />
          </Link>

          <p className="text-center text-xs text-gray-400">
            Looking for{" "}
            <Link to="/login" className="hover:underline" style={{ color:CYAN }}>school/staff login?</Link>
          </p>

        </div>
      </div>
    </div>
  );
}
