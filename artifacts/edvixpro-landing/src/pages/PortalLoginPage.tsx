import { useState, useEffect, useRef } from "react";
import { Link } from "wouter";
import {
  Eye, EyeOff, ArrowRight, Brain, BarChart3, Users, BookOpen,
  Sparkles, TrendingUp, ArrowLeft, Mail, Lock, User, LogIn,
} from "lucide-react";

const BASE_URL   = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
const APP_ORIGIN = window.location.origin;

type PortalRole = "school" | "teacher" | "student" | "parent";

const portals: { id: PortalRole; label: string; desc: string; group: "email" | "username" }[] = [
  { id: "school",  label: "School Admin", desc: "Manage your school",   group: "email"    },
  { id: "teacher", label: "Teacher",      desc: "Classes & attendance",  group: "username" },
  { id: "student", label: "Student",      desc: "Grades & schedule",     group: "username" },
  { id: "parent",  label: "Parent",       desc: "Track your child",      group: "username" },
];

/* ── Floating stat cards ── */
const CARDS = [
  { icon: Users,      label: "Total Students",  value: "4,821",  color: "#a78bfa", delay: "0s",   top: "12%", left: "6%"  },
  { icon: BarChart3,  label: "Attendance Rate",  value: "94.3%",  color: "#34d399", delay: "0.4s", top: "28%", right: "5%" },
  { icon: BookOpen,   label: "Exams Graded",     value: "12,340", color: "#f472b6", delay: "0.8s", top: "58%", left: "4%"  },
  { icon: TrendingUp, label: "Fee Collection",   value: "₨ 2.1M", color: "#fb923c", delay: "1.2s", top: "72%", right: "6%" },
];

const NODES = [
  { cx: 260, cy: 180 }, { cx: 420, cy: 120 }, { cx: 580, cy: 200 },
  { cx: 160, cy: 320 }, { cx: 340, cy: 300 }, { cx: 510, cy: 340 }, { cx: 660, cy: 260 },
  { cx: 230, cy: 460 }, { cx: 430, cy: 430 }, { cx: 620, cy: 420 },
  { cx: 300, cy: 560 }, { cx: 510, cy: 540 },
];
const EDGES = [
  [0,1],[1,2],[0,3],[1,4],[2,5],[2,6],[3,4],[4,5],[5,6],
  [3,7],[4,8],[5,9],[6,9],[7,8],[8,9],[7,10],[8,10],[9,11],[10,11],
];
const AI_PHRASES = ["Smart Attendance", "AI Grade Insights", "Predictive Analytics", "Auto Fee Reminders", "Smart Timetables"];

function AnimatedPanel() {
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [fade, setFade] = useState(true);
  useEffect(() => {
    const id = setInterval(() => {
      setFade(false);
      setTimeout(() => { setPhraseIdx(i => (i + 1) % AI_PHRASES.length); setFade(true); }, 400);
    }, 2600);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="hidden md:flex md:w-[55%] relative overflow-hidden flex-col items-center justify-center select-none"
      style={{ background: "linear-gradient(145deg, #1e0546 0%, #3b0764 30%, #4c1d95 65%, #2d1060 100%)" }}>
      <style>{`
        @keyframes orb-pulse { 0%,100%{transform:scale(1);opacity:0.55}50%{transform:scale(1.18);opacity:0.85} }
        @keyframes orb-drift { 0%{transform:translate(0,0)}33%{transform:translate(30px,-20px)}66%{transform:translate(-20px,25px)}100%{transform:translate(0,0)} }
        @keyframes card-float { 0%,100%{transform:translateY(0px)}50%{transform:translateY(-8px)} }
        @keyframes node-ping { 0%{r:6;opacity:0.9}50%{r:10;opacity:0.5}100%{r:6;opacity:0.9} }
        @keyframes edge-flow { 0%{stroke-dashoffset:200;opacity:0.15}50%{opacity:0.55}100%{stroke-dashoffset:0;opacity:0.15} }
        @keyframes grid-scroll { 0%{transform:translateY(0)}100%{transform:translateY(40px)} }
        @keyframes badge-pop { 0%,100%{transform:scale(1);box-shadow:0 0 0 0 rgba(167,139,250,0.4)}50%{transform:scale(1.06);box-shadow:0 0 0 8px rgba(167,139,250,0)} }
      `}</style>
      <div style={{ position:"absolute",inset:0,opacity:0.12,backgroundImage:"radial-gradient(circle,rgba(255,255,255,0.5) 1px,transparent 1px)",backgroundSize:"30px 30px",animation:"grid-scroll 6s linear infinite" }} />
      <div style={{ position:"absolute",top:"-10%",left:"-5%",width:380,height:380,borderRadius:"50%",background:"radial-gradient(circle,#7c3aed88,transparent 70%)",animation:"orb-pulse 5s ease-in-out infinite,orb-drift 14s ease-in-out infinite" }} />
      <div style={{ position:"absolute",bottom:"-8%",right:"-4%",width:320,height:320,borderRadius:"50%",background:"radial-gradient(circle,#4f46e566,transparent 70%)",animation:"orb-pulse 7s ease-in-out infinite 1.5s,orb-drift 18s ease-in-out infinite reverse" }} />
      <div style={{ position:"absolute",top:"40%",left:"55%",width:200,height:200,borderRadius:"50%",background:"radial-gradient(circle,#06b6d444,transparent 70%)",animation:"orb-pulse 6s ease-in-out infinite 3s" }} />
      <svg viewBox="0 0 820 680" className="absolute inset-0 w-full h-full" style={{ opacity:0.6 }}>
        {EDGES.map(([a,b],i) => { const n1=NODES[a],n2=NODES[b]; return <line key={i} x1={n1.cx} y1={n1.cy} x2={n2.cx} y2={n2.cy} stroke="rgba(167,139,250,0.6)" strokeWidth="1.5" strokeDasharray="200" strokeDashoffset="200" style={{ animation:`edge-flow ${2.5+(i%5)*0.4}s ease-in-out infinite ${(i*0.18).toFixed(2)}s` }} />; })}
        {NODES.map((n,i) => <g key={i}><circle cx={n.cx} cy={n.cy} r={14} fill="rgba(139,92,246,0.12)" /><circle cx={n.cx} cy={n.cy} r={6} fill={i%4===0?"#a78bfa":i%4===1?"#818cf8":i%4===2?"#c4b5fd":"#7c3aed"} style={{ animation:`node-ping ${2+(i%3)*0.7}s ease-in-out infinite ${(i*0.22).toFixed(2)}s` }} /></g>)}
      </svg>
      {CARDS.map((c,i) => { const Icon=c.icon; const pos: Record<string,string>={}; if(c.top) pos.top=c.top; if(c.left) pos.left=c.left; if((c as any).right) pos.right=(c as any).right; return <div key={i} style={{ position:"absolute",...pos,zIndex:10,background:"rgba(255,255,255,0.07)",border:"1px solid rgba(255,255,255,0.15)",backdropFilter:"blur(14px)",borderRadius:16,padding:"10px 16px",display:"flex",alignItems:"center",gap:10,animation:`card-float ${3+i*0.5}s ease-in-out infinite ${c.delay}`,boxShadow:"0 8px 32px rgba(0,0,0,0.3)" }}><div style={{ width:36,height:36,borderRadius:10,background:`${c.color}22`,border:`1.5px solid ${c.color}55`,display:"flex",alignItems:"center",justifyContent:"center" }}><Icon size={18} color={c.color} /></div><div><div style={{ fontSize:10,color:"rgba(255,255,255,0.5)",fontWeight:600,letterSpacing:"0.04em",textTransform:"uppercase" }}>{c.label}</div><div style={{ fontSize:17,color:"white",fontWeight:800,lineHeight:1.2 }}>{c.value}</div></div></div>; })}
      <div className="relative z-10 text-center px-10">
        <div style={{ display:"inline-flex",alignItems:"center",gap:6,background:"rgba(167,139,250,0.18)",border:"1.5px solid rgba(167,139,250,0.4)",borderRadius:999,padding:"6px 16px",marginBottom:20,animation:"badge-pop 3s ease-in-out infinite" }}>
          <Sparkles size={13} color="#c4b5fd" />
          <span style={{ fontSize:11,fontWeight:700,color:"#c4b5fd",letterSpacing:"0.08em" }}>AI-POWERED SCHOOL ERP</span>
        </div>
        <h2 style={{ fontSize:32,fontWeight:900,color:"white",lineHeight:1.2,marginBottom:10 }}>Manage Smarter<br />with EdvixPro</h2>
        <div style={{ height:28,overflow:"hidden",marginBottom:24 }}>
          <span style={{ display:"inline-block",fontSize:15,fontWeight:700,color:"#a78bfa",opacity:fade?1:0,transition:"opacity 0.4s ease" }}>✦ {AI_PHRASES[phraseIdx]}</span>
        </div>
        <div style={{ display:"flex",flexWrap:"wrap",gap:8,justifyContent:"center" }}>
          {["Exams & Grades","Fee Management","Attendance AI","Staff Payroll","Parent Portal"].map((f,i) => <span key={f} style={{ fontSize:11,fontWeight:600,color:"rgba(255,255,255,0.7)",background:"rgba(255,255,255,0.07)",border:"1px solid rgba(255,255,255,0.12)",borderRadius:999,padding:"4px 12px",animationDelay:`${i*0.2}s` }}>{f}</span>)}
        </div>
      </div>
      <div style={{ position:"absolute",bottom:24,left:0,right:0,textAlign:"center" }}>
        <div style={{ display:"flex",alignItems:"center",justifyContent:"center",gap:6 }}>
          <Brain size={14} color="rgba(167,139,250,0.7)" />
          <span style={{ fontSize:12,color:"rgba(255,255,255,0.4)",fontWeight:500 }}>EdvixPro — The Complete AI School Platform</span>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════ */

export default function PortalLoginPage() {
  const [role, setRole] = useState<PortalRole>("school");
  
  const [step, setStep] = useState<"select" | "credentials">("select");

  const [email,    setEmail]    = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPw,   setShowPw]   = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState("");

  const portal   = portals.find(p => p.id === role)!;
  const isEmail  = portal.group === "email";

  function handleContinue(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setStep("credentials");
  }

  function handleBack() {
    setStep("select");
    setError("");
    setEmail("");
    setUsername("");
    setPassword("");
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (isEmail) {
      // School Admin → custom email+password login
      if (!email.trim() || !password.trim()) return;
      setLoading(true);
      try {
        const res = await fetch("/api/auth/school-admin-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ email: email.trim(), password: password.trim() }),
        });
        let data: any = {};
        try { data = await res.json(); } catch {}
        if (res.ok && data.ok) {
          window.location.href = `${APP_ORIGIN}/app/portal`;
        } else {
          setError(data.error || "Invalid email or password. Please try again.");
        }
      } catch {
        setError("Connection error. Please try again.");
      } finally {
        setLoading(false);
      }
      return;
    }

    // Teacher / Student / Parent → custom auth
    if (!username.trim() || !password.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/auth/custom-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ username: username.trim(), password: password.trim() }),
      });
      let data: any = {};
      try { data = await res.json(); } catch {}
      if (res.ok && data.ok) {
        window.location.href = `${APP_ORIGIN}/app/portal`;
      } else {
        setError(data.error || "Invalid username or password. Please try again.");
      }
    } catch {
      setError("Connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <AnimatedPanel />

      {/* ── RIGHT PANEL ─────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col items-center justify-center bg-white px-8 py-12">
        <div className="w-full max-w-sm">

          <div className="flex justify-end mb-10">
            <Link to="/" className="text-xs text-gray-400 hover:text-gray-600 transition-colors">← Home</Link>
          </div>

          {/* ── STEP 1: Role selection ── */}
          {step === "select" && (
            <form onSubmit={handleContinue} className="space-y-6">
              <div>
                <h1 className="text-2xl font-extrabold text-gray-900 mb-1">Welcome to EdvixPro!</h1>
                <p className="text-sm text-gray-500">Sign in to your portal</p>
              </div>

              {/* Role pills */}
              <div className="flex flex-wrap gap-2">
                {portals.map(p => (
                  <button key={p.id} type="button"
                    onClick={() => setRole(p.id)}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all"
                    style={role === p.id
                      ? { background:"#5b21b6", borderColor:"#5b21b6", color:"white" }
                      : { background:"white",   borderColor:"#e5e7eb",  color:"#6b7280" }}>
                    <span className="w-2 h-2 rounded-full border-2"
                      style={{ borderColor: role===p.id ? "white" : "#d1d5db",
                               background:  role===p.id ? "white" : "transparent" }} />
                    {p.label}
                  </button>
                ))}
              </div>

              {/* Role description card */}
              <div className="rounded-xl border border-violet-100 bg-violet-50/60 px-4 py-3 text-sm text-violet-700">
                <span className="font-semibold">{portal.label}</span>
                <span className="text-violet-500 ml-2">— {portal.desc}</span>
              </div>

              <button type="submit"
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-black text-white transition-all hover:brightness-110 hover:-translate-y-0.5"
                style={{ background:"linear-gradient(135deg,#5b21b6,#7c3aed)", boxShadow:"0 8px 20px rgba(91,33,182,0.35)" }}>
                Continue to Sign In <ArrowRight size={15} />
              </button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-100" /></div>
                <div className="relative text-center"><span className="bg-white px-3 text-xs text-gray-400">or</span></div>
              </div>

              <a href={`${BASE_URL}/#pricing`}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold border border-gray-200 text-gray-600 hover:border-violet-300 hover:text-violet-700 transition-all">
                Not a Member Yet? Start Free Trial <ArrowRight size={14} />
              </a>

              <p className="text-center text-xs text-gray-400">
                By signing in, you agree to EdvixPro's{" "}
                <a href="#" className="text-violet-600 hover:underline">Terms</a> &{" "}
                <a href="#" className="text-violet-600 hover:underline">Privacy Policy</a>
              </p>
            </form>
          )}

          {/* ── STEP 2: Credential form ── */}
          {step === "credentials" && (
            <form onSubmit={handleSignIn} className="space-y-5">
              {/* Header */}
              <div>
                <button type="button" onClick={handleBack}
                  className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-600 transition-colors mb-5">
                  <ArrowLeft size={13} /> Back
                </button>
                <h1 className="text-2xl font-extrabold text-gray-900 mb-1">
                  {isEmail ? "Sign In with Email" : "Staff / Student Login"}
                </h1>
                <p className="text-sm text-gray-500">
                  Signing in as <span className="font-semibold text-violet-700">{portal.label}</span>
                </p>
              </div>

              {/* Error */}
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-600 text-xs rounded-xl px-4 py-3">
                  {error}
                </div>
              )}

              {isEmail ? (
                /* ── Email + Password (School Admin / Affiliate) ── */
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        autoFocus
                        autoComplete="email"
                        className="w-full pl-10 pr-4 h-11 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-300 focus:border-violet-400 transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type={showPw ? "text" : "password"}
                        placeholder="Enter your password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        autoComplete="current-password"
                        className="w-full pl-10 pr-10 h-11 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-300 focus:border-violet-400 transition-all"
                      />
                      <button type="button" onClick={() => setShowPw(!showPw)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors">
                        {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>

                  <button type="submit"
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-black text-white transition-all hover:brightness-110 hover:-translate-y-0.5"
                    style={{ background:"linear-gradient(135deg,#5b21b6,#7c3aed)", boxShadow:"0 8px 20px rgba(91,33,182,0.35)" }}>
                    <LogIn size={15} /> Sign In
                  </button>

                  <p className="text-center text-xs text-gray-400">
                    You'll be redirected to complete sign-in securely
                  </p>
                </>
              ) : (
                /* ── Username + Password (Teacher / Student / Parent) ── */
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Username</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Enter your username"
                        value={username}
                        onChange={e => setUsername(e.target.value)}
                        autoFocus
                        autoComplete="username"
                        className="w-full pl-10 pr-4 h-11 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-300 focus:border-violet-400 transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type={showPw ? "text" : "password"}
                        placeholder="Enter your password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        autoComplete="current-password"
                        className="w-full pl-10 pr-10 h-11 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-300 focus:border-violet-400 transition-all"
                      />
                      <button type="button" onClick={() => setShowPw(!showPw)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors">
                        {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                    <p className="text-[11px] text-gray-400">Your username and password are set by your school admin</p>
                  </div>

                  <button type="submit"
                    disabled={loading || !username.trim() || !password.trim()}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-black text-white transition-all hover:brightness-110 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:translate-y-0"
                    style={{ background:"linear-gradient(135deg,#5b21b6,#7c3aed)", boxShadow:"0 8px 20px rgba(91,33,182,0.35)" }}>
                    {loading
                      ? <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" /></svg>
                      : <LogIn size={15} />}
                    {loading ? "Signing in…" : "Sign In"}
                  </button>
                </>
              )}

              <p className="text-center text-xs text-gray-400">
                By signing in, you agree to EdvixPro's{" "}
                <a href="#" className="text-violet-600 hover:underline">Terms</a> &{" "}
                <a href="#" className="text-violet-600 hover:underline">Privacy Policy</a>
              </p>
            </form>
          )}

        </div>
      </div>
    </div>
  );
}
