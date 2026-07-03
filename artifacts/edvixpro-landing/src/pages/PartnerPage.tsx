import { useState, useEffect, useRef } from "react";
import { Link } from "wouter";
import { motion, useInView, AnimatePresence } from "framer-motion";
import {
  DollarSign, TrendingUp, BarChart2, Megaphone, Shield,
  CheckCircle, Users, Briefcase, Globe, Zap, Award,
  School, ArrowRight, Star, ChevronDown, ChevronRight,
  BookOpen, Calendar, MessageSquare, Cpu, Share2,
  Settings, Clock, UserCheck, Building2, GraduationCap,
  ClipboardList, CreditCard, FileText, LayoutGrid,
  Twitter, Facebook, Linkedin, Instagram, Handshake,
  MapPin, Phone, Mail, X, Loader2, PartyPopper,
} from "lucide-react";

const edvixproLogo = `${import.meta.env.BASE_URL}edvixpro-logo.png`;

const PURPLE      = "#5b21b6";
const PURPLE_DARK = "#3b0764";
const PURPLE_MID  = "#7c3aed";
const CYAN        = "#06b6d4";
const PINK        = "#db2777";

/* ── Helpers ── */
function FadeUp({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  return (
    <motion.div ref={ref} className={className}
      initial={{ opacity: 0, y: 32 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  );
}
function FadeIn({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  return (
    <motion.div ref={ref} className={className}
      initial={{ opacity: 0 }} animate={inView ? { opacity: 1 } : {}}
      transition={{ duration: 0.7, delay }}>
      {children}
    </motion.div>
  );
}
function FloatBlob({ size, color, style, delay = 0 }: { size: number; color: string; style?: React.CSSProperties; delay?: number }) {
  return (
    <motion.div className="absolute pointer-events-none rounded-full"
      style={{ width: size, height: size, background: color, filter: "blur(70px)", opacity: 0.55, ...style }}
      animate={{ y: [0, -22, 0], scale: [1, 1.06, 1] }}
      transition={{ duration: 7 + delay, repeat: Infinity, ease: "easeInOut", delay }} />
  );
}
function GreenBlob({ style }: { style?: React.CSSProperties }) {
  return (
    <motion.div className="absolute pointer-events-none"
      style={{
        width: 180, height: 180,
        background: "radial-gradient(circle at 35% 30%, #a3e635 0%, #4d7c0f 60%, #166534 100%)",
        borderRadius: "62% 38% 46% 54% / 60% 44% 56% 40%",
        boxShadow: "inset -12px -12px 30px rgba(0,0,0,0.4), 6px 6px 24px rgba(163,230,53,0.4)",
        ...style,
      }}
      animate={{ rotate: [0, 8, -5, 0], y: [0, -14, 0] }}
      transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }} />
  );
}

/* ── Navbar ── */
function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);
  return (
    <motion.nav className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={{ background: scrolled ? "rgba(59,7,100,0.97)" : "rgba(59,7,100,0.75)", backdropFilter: "blur(12px)" }}
      initial={{ y: -80 }} animate={{ y: 0 }} transition={{ duration: 0.5 }}>
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link href="/">
          <img src={edvixproLogo} alt="EdvixPro" style={{ width: 150, height: "auto", filter: "brightness(0) invert(1)" }} />
        </Link>
        <div className="hidden md:flex items-center gap-6">
          <Link href="/" className="text-sm font-semibold text-white/70 hover:text-white transition-colors">Home</Link>
          <a href="#why-join" className="text-sm font-semibold text-white/70 hover:text-white transition-colors">Why Join</a>
          <a href="#how-it-works" className="text-sm font-semibold text-white/70 hover:text-white transition-colors">How It Works</a>
          <a href="#benefits" className="text-sm font-semibold text-white/70 hover:text-white transition-colors">Benefits</a>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/" className="text-sm font-semibold text-white/70 hover:text-white transition-colors hidden md:block">← Back to Home</Link>
          <a href="/affiliate-portal/login"
            className="text-sm font-black text-white px-5 py-2.5 rounded-xl transition-all hover:shadow-lg hover:-translate-y-0.5 hover:brightness-110"
            style={{ background: CYAN }}>
            Partner Login
          </a>
        </div>
      </div>
    </motion.nav>
  );
}

/* ── Modern Grid Background ── */
function TechGrid() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {/* Grid lines */}
      <svg className="w-full h-full" style={{ opacity: 0.12 }}>
        <defs>
          <pattern id="tech-grid" width="60" height="60" patternUnits="userSpaceOnUse">
            <path d="M 60 0 L 0 0 0 60" fill="none" stroke="white" strokeWidth="0.8" />
          </pattern>
          <pattern id="tech-grid-large" width="240" height="240" patternUnits="userSpaceOnUse">
            <path d="M 240 0 L 0 0 0 240" fill="none" stroke="white" strokeWidth="1.5" />
          </pattern>
          <radialGradient id="grid-fade" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="white" stopOpacity="1" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </radialGradient>
          <mask id="grid-mask">
            <rect width="100%" height="100%" fill="url(#grid-fade)" />
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="url(#tech-grid)" mask="url(#grid-mask)" />
        <rect width="100%" height="100%" fill="url(#tech-grid-large)" mask="url(#grid-mask)" />
      </svg>
      {/* Glowing corner accents */}
      <div className="absolute top-0 left-0 w-96 h-96 pointer-events-none"
        style={{ background: `radial-gradient(circle at 0% 0%, ${CYAN}22 0%, transparent 70%)` }} />
      <div className="absolute bottom-0 right-0 w-96 h-96 pointer-events-none"
        style={{ background: `radial-gradient(circle at 100% 100%, #a855f722 0%, transparent 70%)` }} />
      {/* Horizontal glow line */}
      <div className="absolute w-full h-px"
        style={{ top: "55%", background: `linear-gradient(90deg, transparent 0%, ${CYAN}40 30%, ${CYAN}60 50%, ${CYAN}40 70%, transparent 100%)`, filter: "blur(1px)" }} />
      {/* Vertical glow line */}
      <div className="absolute h-full w-px"
        style={{ left: "20%", background: `linear-gradient(180deg, transparent 0%, #a855f730 30%, #a855f750 50%, #a855f730 70%, transparent 100%)`, filter: "blur(1px)" }} />
    </div>
  );
}

/* Floating ambient stat decorations */
function FloatingStats() {
  const items = [
    { val: "10%",    label: "commission", x: "8%",  y: "22%", delay: 0   },
    { val: "₨∞",    label: "potential",  x: "88%", y: "18%", delay: 1.5 },
    { val: "500+",   label: "partners",   x: "5%",  y: "72%", delay: 3   },
    { val: "48hr",   label: "approval",   x: "83%", y: "68%", delay: 2   },
  ];
  return (
    <>
      {items.map(({ val, label, x, y, delay }) => (
        <motion.div key={val}
          className="absolute pointer-events-none hidden lg:flex flex-col items-center"
          style={{ left: x, top: y }}
          animate={{ y: [0, -10, 0], opacity: [0.35, 0.6, 0.35] }}
          transition={{ duration: 5 + delay, repeat: Infinity, ease: "easeInOut", delay }}>
          <div className="text-2xl font-black" style={{ color: CYAN, textShadow: `0 0 20px ${CYAN}80` }}>{val}</div>
          <div className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.3)" }}>{label}</div>
        </motion.div>
      ))}
    </>
  );
}

/* ── Registration Modal ── */
const PAYMENT_METHODS = ["Bank Transfer", "JazzCash", "EasyPaisa", "Meezan Bank", "HBL", "Other"];

function RegisterModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = useState<1 | 2 | "done">(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "", email: "", phone: "",
    cnic: "", paymentMethod: "", accountTitle: "", accountNumber: "",
  });

  function set(k: keyof typeof form, v: string) {
    setForm(p => ({ ...p, [k]: v }));
    setError("");
  }

  function handleBackdrop(e: React.MouseEvent<HTMLDivElement>) {
    if (e.target === e.currentTarget) onClose();
  }

  useEffect(() => {
    if (!open) { setStep(1); setForm({ name: "", email: "", phone: "", cnic: "", paymentMethod: "", accountTitle: "", accountNumber: "" }); setError(""); }
  }, [open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.paymentMethod) { setError("Please select a payment method."); return; }
    if (!form.accountTitle.trim() || !form.accountNumber.trim()) { setError("Please enter account details."); return; }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/affiliate/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          phone: form.phone.trim(),
          cnic: form.cnic.trim(),
          paymentMethod: form.paymentMethod,
          paymentDetails: { accountTitle: form.accountTitle.trim(), accountNumber: form.accountNumber.trim() },
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Registration failed. Please try again."); return; }
      setStep("done");
    } catch {
      setError("Network error. Please check your connection.");
    } finally {
      setLoading(false);
    }
  }

  if (!open) return null;

  const inputCls = "w-full rounded-xl px-4 py-3 text-sm text-white placeholder-white/30 outline-none focus:ring-2 focus:ring-cyan-400 transition-all";
  const inputStyle = { background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)" };
  const labelCls = "block text-xs font-bold uppercase tracking-wider mb-1.5";
  const labelStyle = { color: "rgba(255,255,255,0.4)" };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={handleBackdrop}
      style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}>
      <motion.div initial={{ opacity: 0, scale: 0.95, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md rounded-2xl overflow-hidden relative"
        style={{ background: "linear-gradient(145deg, #0d0320, #1e0a3c)", border: "1px solid rgba(255,255,255,0.1)" }}>

        {/* Header */}
        <div className="px-7 pt-7 pb-5 flex items-start justify-between"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ background: "rgba(6,182,212,0.25)" }}>
                <Handshake size={13} style={{ color: CYAN }} />
              </div>
              <span className="text-xs font-black uppercase tracking-widest" style={{ color: CYAN }}>Affiliate Program</span>
            </div>
            <h2 className="text-xl font-black text-white">
              {step === "done" ? "You're In! 🎉" : step === 1 ? "Create Your Account" : "Payment Details"}
            </h2>
            {step !== "done" && (
              <p className="text-xs mt-1" style={{ color: "rgba(255,255,255,0.4)" }}>Step {step} of 2 — {step === 1 ? "Basic information" : "How we pay you"}</p>
            )}
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 transition-colors hover:bg-white/10"
            style={{ color: "rgba(255,255,255,0.4)" }}>
            <X size={18} />
          </button>
        </div>

        {/* Progress bar */}
        {step !== "done" && (
          <div className="h-0.5 w-full" style={{ background: "rgba(255,255,255,0.06)" }}>
            <div className="h-full transition-all duration-500" style={{ width: step === 1 ? "50%" : "100%", background: CYAN }} />
          </div>
        )}

        {/* Body */}
        <div className="px-7 py-6">
          {step === "done" ? (
            <div className="text-center py-4 space-y-4">
              <div className="w-16 h-16 rounded-full mx-auto flex items-center justify-center" style={{ background: "rgba(16,185,129,0.15)" }}>
                <PartyPopper size={30} style={{ color: "#10b981" }} />
              </div>
              <div>
                <p className="text-white font-black text-lg mb-2">Application Received!</p>
                <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.5)" }}>
                  Welcome aboard, <strong className="text-white">{form.name}</strong>! Your affiliate account is under review. You'll hear from us within <strong className="text-cyan-400">48 hours</strong>.
                </p>
              </div>
              <div className="rounded-xl p-4 text-sm" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                <p className="text-xs font-bold mb-2" style={{ color: "rgba(255,255,255,0.35)" }}>NEXT STEPS</p>
                <ul className="space-y-1.5 text-left">
                  {["Check your email for a confirmation", "We'll review & approve within 48 hours", "Get your unique referral link", "Start earning 10% monthly commission"].map((s, i) => (
                    <li key={i} className="flex items-center gap-2 text-xs" style={{ color: "rgba(255,255,255,0.55)" }}>
                      <CheckCircle size={13} style={{ color: "#10b981" }} /> {s}
                    </li>
                  ))}
                </ul>
              </div>
              <a href="/affiliate-portal/login"
                className="flex items-center justify-center gap-2 w-full py-3 rounded-xl text-sm font-black text-white transition-all hover:brightness-110"
                style={{ background: CYAN }}>
                Go to Affiliate Portal <ArrowRight size={15} />
              </a>
            </div>
          ) : step === 1 ? (
            <form onSubmit={e => { e.preventDefault(); if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) { setError("Please fill in all fields."); return; } setStep(2); }} className="space-y-4">
              <div>
                <label className={labelCls} style={labelStyle}>Full Name</label>
                <input required value={form.name} onChange={e => set("name", e.target.value)}
                  placeholder="Muhammad Ali Khan" className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label className={labelCls} style={labelStyle}>Email Address</label>
                <input required type="email" value={form.email} onChange={e => set("email", e.target.value)}
                  placeholder="you@example.com" className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label className={labelCls} style={labelStyle}>Phone Number</label>
                <input required value={form.phone} onChange={e => set("phone", e.target.value)}
                  placeholder="03XX XXXXXXX" className={inputCls} style={inputStyle} />
              </div>
              {error && <p className="text-xs text-red-400">{error}</p>}
              <button type="submit"
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-black text-white transition-all hover:brightness-110"
                style={{ background: CYAN }}>
                Continue <ArrowRight size={15} />
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className={labelCls} style={labelStyle}>CNIC Number</label>
                <input required value={form.cnic} onChange={e => set("cnic", e.target.value)}
                  placeholder="XXXXX-XXXXXXX-X" className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label className={labelCls} style={labelStyle}>Payment Method</label>
                <select required value={form.paymentMethod} onChange={e => set("paymentMethod", e.target.value)}
                  className={inputCls} style={{ ...inputStyle, appearance: "none" as const }}>
                  <option value="" style={{ background: "#1e0a3c" }}>Select method</option>
                  {PAYMENT_METHODS.map(m => <option key={m} value={m} style={{ background: "#1e0a3c" }}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls} style={labelStyle}>Account Title</label>
                <input required value={form.accountTitle} onChange={e => set("accountTitle", e.target.value)}
                  placeholder="Account holder name" className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label className={labelCls} style={labelStyle}>Account / Phone Number</label>
                <input required value={form.accountNumber} onChange={e => set("accountNumber", e.target.value)}
                  placeholder="Account or mobile number" className={inputCls} style={inputStyle} />
              </div>
              {error && <p className="text-xs text-red-400">{error}</p>}
              <div className="flex gap-3">
                <button type="button" onClick={() => setStep(1)}
                  className="flex-1 py-3 rounded-xl text-sm font-bold text-white/60 transition-colors hover:text-white"
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}>
                  Back
                </button>
                <button type="submit" disabled={loading}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-black text-white transition-all hover:brightness-110 disabled:opacity-60"
                  style={{ background: `linear-gradient(135deg, ${PURPLE_DARK}, ${CYAN})` }}>
                  {loading ? <Loader2 size={15} className="animate-spin" /> : <><CheckCircle size={15} /> Submit</>}
                </button>
              </div>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}

/* ── Hero ── */
function Hero({ onRegister }: { onRegister: () => void }) {
  return (
    <section className="pt-28 pb-24 relative overflow-hidden"
      style={{ background: `linear-gradient(145deg, #0d0320 0%, ${PURPLE_DARK} 30%, ${PURPLE} 70%, #1a0533 100%)` }}>
      {/* Layered blobs */}
      <FloatBlob size={600} color="#7c3aed" style={{ top: -160, left: -120, opacity: 0.3 }} delay={0} />
      <FloatBlob size={400} color={CYAN}    style={{ top: -80,  right: -100, opacity: 0.18 }} delay={2} />
      <FloatBlob size={350} color="#a855f7" style={{ bottom: -100, left: "35%", opacity: 0.22 }} delay={4} />
      <GreenBlob style={{ top: "12%", right: "7%", opacity: 0.9 }} />
      {/* Modern tech grid */}
      <TechGrid />
      {/* Floating stat decorations */}
      <FloatingStats />

      <div className="relative max-w-6xl mx-auto px-6">
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}
          className="text-center">
          <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-black mb-6 border"
            style={{ background: "rgba(6,182,212,0.15)", borderColor: "rgba(6,182,212,0.4)", color: CYAN }}>
            <Handshake size={13} /> EDVIXPRO AFFILIATE PROGRAM
          </div>
          <h1 className="text-5xl md:text-7xl font-black text-white mb-6 leading-[1.05]">
            Partner With EdvixPro<br />
            <span style={{ color: CYAN }}>&amp; Earn Every Month</span>
          </h1>
          <p className="text-xl text-white/65 max-w-2xl mx-auto mb-10 leading-relaxed">
            Join Pakistan's fastest-growing School ERP affiliate program. Earn a <strong className="text-white font-black">10% recurring monthly commission</strong> for every school you refer — for as long as they stay subscribed.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <button onClick={onRegister}
              className="flex items-center gap-2 px-8 py-4 rounded-xl text-sm font-black text-white transition-all hover:shadow-xl hover:-translate-y-0.5 hover:brightness-110"
              style={{ background: CYAN }}>
              Create Your Affiliate Account <ArrowRight size={16} />
            </button>
            <a href="#how-it-works"
              className="flex items-center gap-2 px-8 py-4 rounded-xl text-sm font-semibold text-white border transition-all hover:bg-white/10"
              style={{ borderColor: "rgba(255,255,255,0.3)" }}>
              See How It Works <ChevronDown size={16} />
            </a>
          </div>

          {/* Stats */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.4 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">
            {[
              { val: "10%",   label: "Recurring Commission", icon: DollarSign },
              { val: "500+",  label: "Active Partners",       icon: Users },
              { val: "∞",     label: "Earning Potential",     icon: TrendingUp },
              { val: "48hrs", label: "Quick Approval",        icon: Zap },
            ].map(({ val, label, icon: Icon }) => (
              <div key={label} className="rounded-2xl p-4 text-center border"
                style={{ background: "rgba(255,255,255,0.07)", borderColor: "rgba(255,255,255,0.14)" }}>
                <Icon size={18} className="mx-auto mb-2" style={{ color: CYAN }} />
                <div className="text-2xl font-black text-white">{val}</div>
                <div className="text-xs text-white/50 mt-1 font-semibold">{label}</div>
              </div>
            ))}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

/* ── Why Join ── */
const whyJoin = [
  {
    icon: DollarSign,
    color: "#10b981",
    title: "Earn 10% Monthly Recurring Commission",
    desc: "Receive a 10% commission every month for as long as your referred school remains an active EdvixPro subscriber. This is passive, recurring income that compounds over time.",
  },
  {
    icon: TrendingUp,
    color: PURPLE_MID,
    title: "Unlimited Earning Potential",
    desc: "There is no cap on how many schools you can refer. The more schools you onboard, the more you earn — with no upper limit on your monthly income.",
  },
  {
    icon: BarChart2,
    color: "#3b82f6",
    title: "Dedicated Affiliate Dashboard",
    desc: "Track your referrals, subscriptions, commissions, payouts, and performance analytics in real-time through your personal affiliate portal — always transparent.",
  },
  {
    icon: Megaphone,
    color: "#f97316",
    title: "Marketing & Sales Resources",
    desc: "Get access to professional brochures, pitch decks, demo videos, product sheets, and promotional materials to help you close deals faster and easier.",
  },
  {
    icon: Shield,
    color: CYAN,
    title: "Reliable Monthly Payouts",
    desc: "Commissions are calculated automatically every month with zero hidden deductions. Payments are processed on a regular schedule with complete transparency.",
  },
];

function WhyJoin() {
  return (
    <section id="why-join" className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <FadeUp className="text-center mb-16">
          <span className="inline-block text-xs font-black uppercase tracking-widest px-4 py-1.5 rounded-full mb-4"
            style={{ background: `${PURPLE}15`, color: PURPLE }}>
            Why Join Us
          </span>
          <h2 className="text-4xl md:text-5xl font-black text-slate-900 mb-4">Why Join the EdvixPro<br />Affiliate Program?</h2>
          <p className="text-slate-500 max-w-xl mx-auto text-lg">Five reasons thousands of professionals choose EdvixPro's affiliate program to build recurring income.</p>
        </FadeUp>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {whyJoin.map(({ icon: Icon, color, title, desc }, i) => (
            <FadeUp key={title} delay={i * 0.08}>
              <div className={`rounded-2xl p-7 border border-slate-100 hover:shadow-xl hover:-translate-y-1.5 transition-all h-full ${i === 4 ? "md:col-span-2 lg:col-span-1" : ""}`}>
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5" style={{ background: `${color}18` }}>
                  <Icon size={26} style={{ color }} />
                </div>
                <h3 className="font-black text-slate-900 text-lg mb-3 leading-snug">{title}</h3>
                <p className="text-slate-500 leading-relaxed">{desc}</p>
              </div>
            </FadeUp>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── How It Works ── */
const steps = [
  { n: "01", icon: UserCheck, color: "#10b981", label: "Register",              desc: "Create your free affiliate account and get approved within 48 hours. No cost, no commitments.", },
  { n: "02", icon: Share2,    color: "#6366f1", label: "Refer Schools",          desc: "Share your unique referral link with schools, academies, colleges, and any educational institution.", },
  { n: "03", icon: Building2, color: "#f59e0b", label: "School Subscribes",      desc: "When your referral becomes a paying EdvixPro customer, the school is automatically linked to your account.", },
  { n: "04", icon: DollarSign,color: "#10b981", label: "Earn Monthly Commission",desc: "Receive your 10% recurring commission automatically every month as long as the school stays subscribed.", },
];

function HowItWorks() {
  return (
    <section id="how-it-works" className="py-24 relative overflow-hidden"
      style={{ background: `linear-gradient(135deg, ${PURPLE_DARK} 0%, ${PURPLE} 60%, #4c1d95 100%)` }}>
      <FloatBlob size={400} color="#a855f7" style={{ top: -80, left: -60, opacity: 0.25 }} delay={1} />
      <FloatBlob size={350} color={CYAN}    style={{ bottom: -60, right: -40, opacity: 0.2 }} delay={3} />
      <TechGrid />
      <div className="relative max-w-7xl mx-auto px-6">
        <FadeUp className="text-center mb-16">
          <span className="inline-block text-xs font-black uppercase tracking-widest px-4 py-1.5 rounded-full mb-4 border"
            style={{ background: "rgba(255,255,255,0.1)", borderColor: "rgba(255,255,255,0.2)", color: "white" }}>
            Simple 4-Step Process
          </span>
          <h2 className="text-4xl md:text-5xl font-black text-white mb-4">How It Works</h2>
          <p className="text-white/55 max-w-lg mx-auto text-lg">Get started in under 48 hours and start earning within days.</p>
        </FadeUp>
        <div className="grid md:grid-cols-4 gap-6 relative">
          {/* Connecting line */}
          <div className="hidden md:block absolute top-14 left-[12.5%] right-[12.5%] h-px"
            style={{ background: "linear-gradient(90deg, transparent, rgba(6,182,212,0.5) 20%, rgba(6,182,212,0.5) 80%, transparent)" }} />
          {steps.map(({ n, icon: Icon, color, label, desc }, i) => (
            <FadeUp key={n} delay={i * 0.12}>
              <div className="flex flex-col items-center text-center">
                <div className="relative mb-6">
                  <div className="w-20 h-20 rounded-2xl flex items-center justify-center border-2 shadow-xl"
                    style={{ background: `linear-gradient(135deg, ${PURPLE_DARK}, ${PURPLE_MID})`, borderColor: "rgba(255,255,255,0.15)" }}>
                    <Icon size={28} style={{ color }} />
                  </div>
                  <div className="absolute -top-2 -right-2 w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-black text-white"
                    style={{ background: color }}>
                    {n}
                  </div>
                </div>
                <div className="rounded-2xl p-5 border w-full h-full"
                  style={{ background: "rgba(255,255,255,0.06)", borderColor: "rgba(255,255,255,0.12)" }}>
                  <h3 className="font-black text-white mb-2">{label}</h3>
                  <p className="text-sm text-white/50 leading-relaxed">{desc}</p>
                </div>
              </div>
            </FadeUp>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Who Can Join ── */
const personas = [
  { icon: Briefcase,    label: "Educational Consultants",       color: "#6366f1" },
  { icon: Megaphone,    label: "School Marketing Agencies",     color: "#f97316" },
  { icon: Cpu,          label: "IT Service Providers",          color: "#06b6d4" },
  { icon: Users,        label: "Freelancers",                   color: "#8b5cf6" },
  { icon: Globe,        label: "Digital Marketers",             color: "#10b981" },
  { icon: School,       label: "School Administrators",         color: "#3b82f6" },
  { icon: GraduationCap,label: "Training Institutes",           color: "#ec4899" },
  { icon: Building2,    label: "Business Development Pros",     color: "#f59e0b" },
  { icon: Settings,     label: "Software Resellers",            color: "#64748b" },
  { icon: Handshake,    label: "Anyone in Education Sector",    color: PURPLE_MID },
];

function WhoCanJoin() {
  return (
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <FadeUp className="text-center mb-16">
          <span className="inline-block text-xs font-black uppercase tracking-widest px-4 py-1.5 rounded-full mb-4"
            style={{ background: `${CYAN}18`, color: CYAN }}>
            Who Can Become an Affiliate?
          </span>
          <h2 className="text-4xl md:text-5xl font-black text-slate-900 mb-4">The program is open to everyone</h2>
          <p className="text-slate-500 max-w-xl mx-auto text-lg">If you have connections in the education sector, you can become an EdvixPro affiliate and start earning today.</p>
        </FadeUp>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {personas.map(({ icon: Icon, label, color }, i) => (
            <FadeUp key={label} delay={i * 0.06}>
              <div className="rounded-2xl p-5 border border-slate-100 hover:shadow-lg hover:-translate-y-1 transition-all text-center h-full group">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform"
                  style={{ background: `${color}18` }}>
                  <Icon size={22} style={{ color }} />
                </div>
                <p className="text-sm font-black text-slate-800 leading-snug">{label}</p>
              </div>
            </FadeUp>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Affiliate Benefits ── */
const benefits = [
  "10% Recurring Monthly Commission",
  "Real-Time Tracking Dashboard",
  "Referral Management",
  "Commission Reports",
  "Performance Analytics",
  "Marketing Resources",
  "Dedicated Support Team",
  "Fast & Secure Payouts",
];

function AffiliateBenefits({ onRegister }: { onRegister: () => void }) {
  return (
    <section id="benefits" className="py-24 relative overflow-hidden"
      style={{ background: "#f8f7ff" }}>
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          {/* Left: Content */}
          <FadeUp>
            <span className="inline-block text-xs font-black uppercase tracking-widest px-4 py-1.5 rounded-full mb-4"
              style={{ background: `${PURPLE}15`, color: PURPLE }}>
              Affiliate Benefits
            </span>
            <h2 className="text-4xl md:text-5xl font-black text-slate-900 mb-4 leading-tight">
              Everything you need<br />to succeed as a partner
            </h2>
            <p className="text-slate-500 text-lg mb-10 leading-relaxed">
              We give every affiliate the tools, visibility, and support they need to grow a meaningful monthly income from EdvixPro referrals.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {benefits.map((b, i) => (
                <motion.div key={b}
                  initial={{ opacity: 0, x: -16 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.06, duration: 0.4 }}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl border bg-white shadow-sm">
                  <CheckCircle size={18} className="shrink-0" style={{ color: "#10b981" }} />
                  <span className="text-sm font-semibold text-slate-800">{b}</span>
                </motion.div>
              ))}
            </div>
            <div className="mt-8">
              <button onClick={onRegister}
                className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl text-sm font-black text-white transition-all hover:shadow-xl hover:-translate-y-0.5 hover:brightness-110"
                style={{ background: `linear-gradient(135deg, ${PURPLE_DARK}, ${PURPLE_MID})` }}>
                Start Earning Now <ArrowRight size={15} />
              </button>
            </div>
          </FadeUp>

          {/* Right: Visual card */}
          <FadeIn delay={0.2}>
            <div className="relative">
              <div className="absolute inset-0 rounded-3xl opacity-30"
                style={{ background: `linear-gradient(135deg, ${PURPLE}, ${CYAN})`, filter: "blur(40px)", transform: "scale(0.9) translateY(20px)" }} />
              <div className="relative rounded-3xl overflow-hidden border border-slate-200 shadow-2xl bg-white">
                {/* Mock dashboard header */}
                <div className="px-6 py-4 flex items-center gap-3 border-b border-slate-100"
                  style={{ background: `linear-gradient(90deg, ${PURPLE_DARK}, ${PURPLE_MID})` }}>
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "rgba(255,255,255,0.15)" }}>
                    <BarChart2 size={15} className="text-white" />
                  </div>
                  <div>
                    <p className="text-white font-black text-sm">Affiliate Dashboard</p>
                    <p className="text-white/50 text-xs">Your earnings in real-time</p>
                  </div>
                </div>
                {/* Mock stats */}
                <div className="p-6 space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { label: "Active Referrals", val: "12", color: "#10b981" },
                      { label: "This Month",       val: "₨ 7,200", color: PURPLE_MID },
                      { label: "Total Earned",     val: "₨ 54,000", color: "#f59e0b" },
                    ].map(({ label, val, color }) => (
                      <div key={label} className="rounded-xl p-3 text-center border border-slate-100">
                        <p className="text-lg font-black" style={{ color }}>{val}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{label}</p>
                      </div>
                    ))}
                  </div>
                  {/* Mock referral rows */}
                  {[
                    { school: "Beacon Grammar School", plan: "Professional", commission: "₨ 1,000/mo", status: "Active" },
                    { school: "Al-Huda Academy",       plan: "Enterprise",   commission: "₨ 1,500/mo", status: "Active" },
                    { school: "City Convent School",   plan: "Starter",      commission: "₨ 500/mo",  status: "Active" },
                    { school: "Future Stars Academy",  plan: "Professional", commission: "₨ 1,000/mo", status: "Pending" },
                  ].map(({ school, plan, commission, status }) => (
                    <div key={school} className="flex items-center justify-between py-2.5 border-b border-slate-50 last:border-0">
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{school}</p>
                        <p className="text-xs text-slate-400">{plan}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-black" style={{ color: "#10b981" }}>{commission}</p>
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${status === "Active" ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>
                          {status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </FadeIn>
        </div>
      </div>
    </section>
  );
}

/* ── Why Schools Choose EdvixPro ── */
const modules = [
  { icon: Users,         label: "Student Management",         color: "#3b82f6" },
  { icon: ClipboardList, label: "Front Desk Management",      color: "#8b5cf6" },
  { icon: CheckCircle,   label: "Attendance System",          color: "#10b981" },
  { icon: CreditCard,    label: "Fee Management",             color: "#f59e0b" },
  { icon: FileText,      label: "Examination Management",     color: "#ef4444" },
  { icon: BookOpen,      label: "Curriculum Planning",        color: "#06b6d4" },
  { icon: Calendar,      label: "Timetable & Date Sheet",     color: "#ec4899" },
  { icon: Briefcase,     label: "HR & Payroll",               color: "#14b8a6" },
  { icon: BarChart2,     label: "Accounting",                 color: "#f97316" },
  { icon: MessageSquare, label: "Parent-Teacher Communication",color: "#6366f1" },
  { icon: TrendingUp,    label: "Performance Analytics",      color: "#84cc16" },
  { icon: Calendar,      label: "Activity Calendar",          color: "#a855f7" },
  { icon: Megaphone,     label: "Circulars & Announcements",  color: "#64748b" },
  { icon: Cpu,           label: "AI-Powered Features",        color: PURPLE_MID },
  { icon: Phone,         label: "Mobile Applications",        color: "#0ea5e9" },
  { icon: Building2,     label: "Multi-Campus Management",    color: "#d97706" },
];

function WhySchools() {
  return (
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <FadeUp className="text-center mb-16">
          <span className="inline-block text-xs font-black uppercase tracking-widest px-4 py-1.5 rounded-full mb-4"
            style={{ background: `${PURPLE}15`, color: PURPLE }}>
            Why Schools Choose EdvixPro
          </span>
          <h2 className="text-4xl md:text-5xl font-black text-slate-900 mb-4">A complete platform — easy to sell</h2>
          <p className="text-slate-500 max-w-xl mx-auto text-lg">
            EdvixPro covers every aspect of school management in one platform. By referring it, you're offering schools a modern solution that saves time, improves efficiency, and enhances communication.
          </p>
        </FadeUp>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {modules.map(({ icon: Icon, label, color }, i) => (
            <FadeUp key={label} delay={i * 0.04}>
              <div className="flex items-center gap-3 px-4 py-3.5 rounded-xl border border-slate-100 hover:shadow-md hover:-translate-y-0.5 transition-all group bg-white">
                <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform"
                  style={{ background: `${color}18` }}>
                  <Icon size={17} style={{ color }} />
                </div>
                <span className="text-sm font-semibold text-slate-700">{label}</span>
              </div>
            </FadeUp>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Testimonial / Social Proof ── */
function SocialProof() {
  return (
    <section className="py-20 relative overflow-hidden"
      style={{ background: "#f8f7ff" }}>
      <div className="max-w-5xl mx-auto px-6">
        <FadeUp className="text-center mb-12">
          <h2 className="text-3xl font-black text-slate-900 mb-3">Trusted by affiliate partners across Pakistan</h2>
          <p className="text-slate-500">Join hundreds of professionals already earning recurring income with EdvixPro.</p>
        </FadeUp>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { name: "Zain Akhtar",     role: "IT Consultant, Lahore",   quote: "I referred 8 schools in 3 months. The affiliate dashboard makes it so easy to track everything. I now earn over ₨45,000 per month passively.", rating: 5, color: "#3b82f6" },
            { name: "Sana Rehman",     role: "Education Consultant, Karachi", quote: "The 10% recurring model is incredibly fair. EdvixPro is easy to sell because schools genuinely love the product after seeing the demo.", rating: 5, color: PURPLE_MID },
            { name: "Faisal Mehmood",  role: "Digital Marketer, Islamabad",  quote: "Best affiliate program I've joined. Reliable payouts, excellent support, and a product that practically sells itself in the education space.", rating: 5, color: "#10b981" },
          ].map(({ name, role, quote, rating, color }, i) => (
            <FadeUp key={name} delay={i * 0.1}>
              <div className="rounded-2xl p-6 bg-white border border-slate-100 hover:shadow-lg transition-all h-full">
                <div className="flex gap-0.5 mb-4">
                  {Array.from({ length: rating }).map((_, j) => (
                    <Star key={j} size={14} fill="#f59e0b" style={{ color: "#f59e0b" }} />
                  ))}
                </div>
                <p className="text-sm text-slate-600 leading-relaxed mb-5 italic">"{quote}"</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-black text-sm"
                    style={{ background: color }}>
                    {name.split(" ").map(n => n[0]).join("")}
                  </div>
                  <div>
                    <p className="font-black text-slate-900 text-sm">{name}</p>
                    <p className="text-xs text-slate-400">{role}</p>
                  </div>
                </div>
              </div>
            </FadeUp>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Final CTA ── */
function FinalCTA({ onRegister }: { onRegister: () => void }) {
  return (
    <section className="py-28 relative overflow-hidden"
      style={{ background: `linear-gradient(135deg, ${PURPLE_DARK} 0%, ${PURPLE} 60%, #4c1d95 100%)` }}>
      <FloatBlob size={400} color="#a855f7" style={{ top: -80, left: -60, opacity: 0.3 }} delay={0} />
      <FloatBlob size={350} color={CYAN}    style={{ bottom: -60, right: -40, opacity: 0.2 }} delay={2} />
      <GreenBlob style={{ top: "20%", right: "6%", opacity: 0.8 }} />
      <TechGrid />
      <div className="relative max-w-4xl mx-auto px-6 text-center">
        <FadeUp>
          <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-bold mb-8 border"
            style={{ background: "rgba(255,255,255,0.1)", borderColor: "rgba(255,255,255,0.2)", color: "white" }}>
            <Star size={12} /> Start Earning Today
          </div>
          <h2 className="text-5xl md:text-6xl font-black text-white mb-6 leading-tight">
            Ready to Build Your<br />
            <span style={{ color: CYAN }}>Recurring Income?</span>
          </h2>
          <p className="text-xl text-white/60 mb-12 max-w-2xl mx-auto leading-relaxed">
            Join hundreds of professionals helping schools digitize their operations with EdvixPro. Create your affiliate account today — it's completely free.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button onClick={onRegister}
              className="flex items-center gap-2 px-10 py-4 rounded-xl text-base font-black text-white transition-all hover:shadow-xl hover:-translate-y-0.5 hover:brightness-110"
              style={{ background: CYAN }}>
              Create Your Affiliate Account — It's Free <ArrowRight size={16} />
            </button>
          </div>
          <p className="text-white/35 text-xs mt-6">No cost to join · Approved within 48 hours · Start earning immediately</p>
        </FadeUp>
      </div>
    </section>
  );
}

/* ── Footer ── */
function Footer() {
  return (
    <footer className="py-10 border-t" style={{ background: "#0f0720" }}>
      <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${PURPLE}55` }}>
            <School size={14} className="text-white" />
          </div>
          <span className="font-black text-white uppercase tracking-wider text-sm">EdvixPro</span>
        </div>
        <p className="text-xs text-white/30">© {new Date().getFullYear()} EdvixPro. All rights reserved.</p>
        <div className="flex gap-3">
          {[Twitter, Facebook, Linkedin, Instagram].map((Icon, i) => (
            <a key={i} href="#" className="w-7 h-7 rounded-lg flex items-center justify-center hover:brightness-125"
              style={{ background: `${PURPLE}55` }}>
              <Icon size={13} className="text-white/70" />
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}

/* ── Page ── */
export default function PartnerPage() {
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = "Partner With EdvixPro | Affiliate Program";
  }, []);

  return (
    <div className="min-h-screen">
      <RegisterModal open={showModal} onClose={() => setShowModal(false)} />
      <Navbar />
      <Hero onRegister={() => setShowModal(true)} />
      <WhyJoin />
      <HowItWorks />
      <WhoCanJoin />
      <AffiliateBenefits onRegister={() => setShowModal(true)} />
      <WhySchools />
      <SocialProof />
      <FinalCTA onRegister={() => setShowModal(true)} />
      <Footer />
    </div>
  );
}
