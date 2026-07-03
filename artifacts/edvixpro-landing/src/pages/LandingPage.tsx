import { useState, useEffect, useRef, createContext, useContext } from "react";
import { Link } from "wouter";
import { listPublishedContent, type CmsItem, getCmsPageSettings } from "@/lib/cms";
const edvixproLogo = `${import.meta.env.BASE_URL}edvixpro-logo.png`;
import { motion, useInView, AnimatePresence } from "framer-motion";
import {
  Users, BookOpen, CheckSquare, Calendar, GraduationCap, DollarSign,
  Briefcase, MessageSquare, Megaphone, Cpu, Share2, Settings,
  Star, ChevronRight, Menu, X, ArrowRight, Play,
  BarChart2, TrendingUp, Shield, Zap, Globe, Award,
  CheckCircle, School, Phone, Mail, MapPin, Twitter,
  Facebook, Linkedin, Instagram, BrainCircuit, Languages,
  Bot, FileText, LineChart, ChevronDown, Sparkles, Clock,
  UserCheck, Building2, PieChart as PieChartIcon, Handshake
} from "lucide-react";

const PURPLE      = "#5b21b6";
const PURPLE_DARK = "#3b0764";
const PURPLE_MID  = "#7c3aed";
const CYAN        = "#06b6d4";
const PINK        = "#db2777";

/* ─── Framer helpers ─── */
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
      initial={{ opacity: 0 }}
      animate={inView ? { opacity: 1 } : {}}
      transition={{ duration: 0.7, delay }}>
      {children}
    </motion.div>
  );
}

/* ─── Animated Blob ─── */
function FloatBlob({ size, color, style, delay = 0 }: { size: number; color: string; style?: React.CSSProperties; delay?: number }) {
  return (
    <motion.div
      className="absolute pointer-events-none rounded-full"
      style={{ width: size, height: size, background: color, filter: "blur(70px)", opacity: 0.55, ...style }}
      animate={{ y: [0, -22, 0], scale: [1, 1.06, 1] }}
      transition={{ duration: 7 + delay, repeat: Infinity, ease: "easeInOut", delay }}
    />
  );
}
function GreenBlob({ style }: { style?: React.CSSProperties }) {
  return (
    <motion.div
      className="absolute pointer-events-none"
      style={{
        width: 180, height: 180,
        background: "radial-gradient(circle at 35% 30%, #a3e635 0%, #4d7c0f 60%, #166534 100%)",
        borderRadius: "62% 38% 46% 54% / 60% 44% 56% 40%",
        boxShadow: "inset -12px -12px 30px rgba(0,0,0,0.4), 6px 6px 24px rgba(163,230,53,0.4)",
        ...style,
      }}
      animate={{ rotate: [0, 8, -5, 0], y: [0, -14, 0] }}
      transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}
function PurpleBlob({ style }: { style?: React.CSSProperties }) {
  return (
    <motion.div
      className="absolute pointer-events-none"
      style={{
        width: 260, height: 220,
        background: "radial-gradient(circle at 40% 40%, #a855f7 0%, #6d28d9 55%, #4c1d95 100%)",
        borderRadius: "68% 32% 55% 45% / 55% 65% 35% 45%",
        filter: "blur(2px)",
        opacity: 0.85,
        ...style,
      }}
      animate={{ rotate: [0, -6, 4, 0], x: [0, 12, 0] }}
      transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}

/* ─── Neural Network Background ─── */
const NN_NODES = [
  { x:  7, y: 18 }, { x: 18, y: 52 }, { x: 10, y: 80 },
  { x: 30, y: 22 }, { x: 25, y: 65 }, { x: 42, y: 38 },
  { x: 38, y: 72 }, { x: 65, y: 12 }, { x: 70, y: 55 },
  { x: 82, y: 28 }, { x: 87, y: 68 }, { x: 93, y: 42 },
  { x: 55, y: 85 }, { x: 50, y: 25 },
];
const NN_EDGES = [
  [0,1],[1,2],[0,3],[3,4],[1,4],[3,5],[4,5],
  [5,6],[5,13],[13,7],[7,8],[8,9],[9,10],[8,11],
  [6,12],[4,6],[2,4],[11,9],[12,10],[13,5],
];
function NeuralNetworkBg() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 1 }}>
      <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg" style={{ opacity: 0.38 }}>
        <defs>
          <linearGradient id="nnlg0" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#a855f7" /><stop offset="1" stopColor="#7c3aed" /></linearGradient>
          <linearGradient id="nnlg1" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#c084fc" /><stop offset="1" stopColor="#06b6d4" /></linearGradient>
        </defs>
        {NN_EDGES.map(([a, b], i) => (
          <motion.line key={i}
            x1={`${NN_NODES[a].x}%`} y1={`${NN_NODES[a].y}%`}
            x2={`${NN_NODES[b].x}%`} y2={`${NN_NODES[b].y}%`}
            stroke={i % 2 === 0 ? "#a855f7" : "#c084fc"}
            strokeWidth="0.75"
            animate={{ opacity: [0.04, 0.7, 0.04] }}
            transition={{ duration: 3 + (i % 4), repeat: Infinity, delay: (i * 0.22) % 3, ease: "easeInOut" }}
          />
        ))}
        {NN_NODES.map((n, i) => (
          <g key={i}>
            <motion.circle
              cx={`${n.x}%`} cy={`${n.y}%`} r="2.5"
              fill="#c084fc"
              animate={{ opacity: [0.35, 1, 0.35] }}
              transition={{ duration: 2.2 + (i % 3) * 0.7, repeat: Infinity, delay: (i * 0.17) % 2, ease: "easeInOut" }}
            />
            <motion.circle
              cx={`${n.x}%`} cy={`${n.y}%`} r="9"
              fill="none" stroke="#a855f7" strokeWidth="0.6"
              animate={{ opacity: [0.55, 0, 0.55] }}
              transition={{ duration: 2.2 + (i % 3) * 0.7, repeat: Infinity, delay: (i * 0.17) % 2 + 0.6, ease: "easeOut" }}
            />
          </g>
        ))}
      </svg>
    </div>
  );
}

/* ─── Ambient Orbs ─── */
function AmbientOrbs() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 0 }}>
      <motion.div className="absolute rounded-full"
        style={{ width: 640, height: 640, left: -120, top: "50%", marginTop: -320,
          background: "radial-gradient(circle, rgba(139,92,246,0.25) 0%, transparent 68%)" }}
        animate={{ scale: [1, 1.14, 1], opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }} />
      <motion.div className="absolute rounded-full"
        style={{ width: 520, height: 520, right: -90, top: "18%",
          background: "radial-gradient(circle, rgba(219,39,119,0.18) 0%, transparent 68%)" }}
        animate={{ scale: [1.08, 1, 1.08], opacity: [0.55, 0.9, 0.55] }}
        transition={{ duration: 11, repeat: Infinity, ease: "easeInOut", delay: 2 }} />
      <motion.div className="absolute rounded-full"
        style={{ width: 420, height: 420, left: "38%", bottom: -70,
          background: "radial-gradient(circle, rgba(6,182,212,0.14) 0%, transparent 70%)" }}
        animate={{ scale: [1, 1.22, 1], opacity: [0.45, 0.85, 0.45] }}
        transition={{ duration: 13, repeat: Infinity, ease: "easeInOut", delay: 4 }} />
      <motion.div className="absolute rounded-full"
        style={{ width: 360, height: 360, left: "58%", top: "12%",
          background: "radial-gradient(circle, rgba(168,85,247,0.2) 0%, transparent 68%)" }}
        animate={{ scale: [1.06, 0.94, 1.06], opacity: [0.6, 1, 0.6] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 1.5 }} />
    </div>
  );
}

/* ─── Scrolling Dot Grid ─── */
function ScrollingDotGrid() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden" style={{ opacity: 0.07, zIndex: 0 }}>
      <motion.div
        className="absolute"
        style={{ inset: "-56px" }}
        animate={{ x: [0, -28], y: [0, -28] }}
        transition={{ duration: 5, repeat: Infinity, ease: "linear" }}>
        <svg style={{ width: "calc(100% + 112px)", height: "calc(100% + 112px)" }}>
          <defs>
            <pattern id="scrolldots" width="28" height="28" patternUnits="userSpaceOnUse">
              <circle cx="14" cy="14" r="1.3" fill="white" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#scrolldots)" />
        </svg>
      </motion.div>
    </div>
  );
}

/* ─── CMS Page Settings Context ─── */
type CmsSettings = Record<string, any>;
const CmsCtx = createContext<CmsSettings>({});
function useCmsSection<T>(key: string): Partial<T> {
  return (useContext(CmsCtx)[key] as Partial<T>) || {};
}

/* ─── Navbar ─── */
function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [navItems, setNavItems] = useState<CmsItem[]>([]);
  const cmsNav = useCmsSection<any>('navbar');
  const navLoginText = (cmsNav as any).loginText || "Log in";
  const navLoginUrl  = "/login";
  const navCtaText   = (cmsNav as any).ctaPrimaryText || "Get Started Free";
  const navCtaUrl    = (cmsNav as any).ctaPrimaryUrl || "#pricing";
  const handleNavCta = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const target = (navCtaUrl === "#" || !navCtaUrl || navCtaUrl === "#pricing") ? "#pricing" : navCtaUrl;
    if (target.startsWith("#")) { e.preventDefault(); document.querySelector(target)?.scrollIntoView({ behavior: "smooth" }); }
  };

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);
  useEffect(() => {
    listPublishedContent("nav").then(items => setNavItems(items.sort((a, b) => a.sortOrder - b.sortOrder)));
  }, []);

  const staticLinks = ["Features", "Portals", "Pricing"];
  const linkCls = `text-sm font-semibold transition-colors ${scrolled ? "text-white/80 hover:text-white" : "text-white/80 hover:text-white"}`;

  return (
    <motion.nav
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={{ background: scrolled ? "rgba(59,7,100,0.95)" : "rgba(59,7,100,0.55)", backdropFilter: "blur(12px)" }}
      initial={{ y: -80 }} animate={{ y: 0 }} transition={{ duration: 0.5 }}>
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <a href="#" className="flex items-center">
          <img src={edvixproLogo} alt="EdvixPro" style={{ width: 160, height: "auto", filter: "brightness(0) invert(1)" }} />
        </a>
        <div className="hidden md:flex items-center gap-8">
          <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className={linkCls}>Home</button>
          {staticLinks.map(l => (
            <a key={l} href={`#${l.toLowerCase().replace(" ", "-")}`} className={linkCls}>{l}</a>
          ))}
          {navItems.map(item => (
            <a key={item.id}
              href={item.canonicalUrl || item.slug ? (item.canonicalUrl || `#${item.slug}`) : "#"}
              className={linkCls}
              target={item.canonicalUrl?.startsWith("http") ? "_blank" : undefined}
              rel={item.canonicalUrl?.startsWith("http") ? "noopener noreferrer" : undefined}>
              {item.title}
            </a>
          ))}
          <Link href="/contact" className={linkCls}>Contact Us</Link>
          <Link href="/partner" className={linkCls}>Partner</Link>
        </div>
        <div className="hidden md:flex items-center gap-3">
          <Link href="/owner-login" className="text-xs font-semibold text-white/40 hover:text-white/70 transition-colors px-2 py-2">Owner</Link>
          <Link href={navLoginUrl} className="text-sm font-semibold text-white/80 hover:text-white transition-colors px-4 py-2">{navLoginText}</Link>
          <a href={navCtaUrl} onClick={handleNavCta}
            className="text-sm font-black text-white px-5 py-2.5 rounded-xl transition-all hover:shadow-lg hover:-translate-y-0.5 hover:brightness-110"
            style={{ background: CYAN }}>
            {navCtaText}
          </a>
        </div>
        <button className="md:hidden p-2 text-white" onClick={() => setOpen(!open)}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div className="md:hidden px-6 py-4 space-y-3" style={{ background: "rgba(59,7,100,0.98)" }}
            initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
            <button onClick={() => { window.scrollTo({ top: 0, behavior: "smooth" }); setOpen(false); }} className="block text-sm font-semibold text-white/80 py-1 text-left w-full">Home</button>
            {staticLinks.map(l => (
              <a key={l} href={`#${l.toLowerCase().replace(" ", "-")}`} className="block text-sm font-semibold text-white/80 py-1" onClick={() => setOpen(false)}>{l}</a>
            ))}
            {navItems.map(item => (
              <a key={item.id}
                href={item.canonicalUrl || item.slug ? (item.canonicalUrl || `#${item.slug}`) : "#"}
                className="block text-sm font-semibold text-white/80 py-1"
                onClick={() => setOpen(false)}>
                {item.title}
              </a>
            ))}
            <Link href="/contact" className="block text-sm font-semibold text-white/80 py-1" onClick={() => setOpen(false)}>Contact Us</Link>
            <Link href="/partner" className="block text-sm font-semibold text-white/80 py-1" onClick={() => setOpen(false)}>Partner</Link>
            <Link href="/owner-login" className="block text-sm font-semibold text-white/40 py-1" onClick={() => setOpen(false)}>Owner Login</Link>
            <div className="pt-2 flex flex-col gap-2">
              <Link href={navLoginUrl} className="text-sm font-semibold text-center py-2 border border-white/30 rounded-xl text-white">{navLoginText}</Link>
              <a href={navCtaUrl} onClick={handleNavCta} className="text-sm font-black text-white text-center py-2.5 rounded-xl" style={{ background: CYAN }}>{navCtaText}</a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
}

/* ─── Hero Dashboard Mockup ─── */
const heroStats = [
  { value: "5,000+", label: "Schools" },
  { value: "2M+",    label: "Students" },
  { value: "99.9%",  label: "Uptime" },
];

const DASH_SLIDES = [
  { label: "School Dashboard",    accent: "#06b6d4", icon: BarChart2,    bg: "linear-gradient(135deg,#0f172a 0%,#0e4a5a 100%)" },
  { label: "Attendance Overview", accent: "#a855f7", icon: CheckSquare,  bg: "linear-gradient(135deg,#1e1b4b 0%,#4c1d95 100%)" },
  { label: "Financial Overview",  accent: "#ec4899", icon: DollarSign,   bg: "linear-gradient(135deg,#1a1a2e 0%,#7c1059 100%)" },
  { label: "Curriculum Overview", accent: "#f59e0b", icon: BookOpen,     bg: "linear-gradient(135deg,#1c1917 0%,#78350f 100%)" },
  { label: "Payroll & Security",  accent: "#10b981", icon: Shield,       bg: "linear-gradient(135deg,#052e16 0%,#065f46 100%)" },
];

const FLOAT_WIDGETS = [
  { label: "Active Students", value: "2,847",     icon: Users,       color: "#06b6d4", pos: "top-4 -left-10" },
  { label: "Fee Collected",   value: "PKR 48.6K", icon: DollarSign,  color: "#a855f7", pos: "top-20 -right-10" },
  { label: "Attendance",      value: "94%",        icon: CheckSquare, color: "#10b981", pos: "bottom-28 -left-10" },
];

/* shared sidebar for SVG slides */
function SvgSidebar({ accent, active }: { accent: string; active: number }) {
  const items = ["Dashboard","Students","Attendance","Fee Mgmt","Examinations","HR & Staff","Payroll","Accounting"];
  return (
    <g>
      <rect width="155" height="500" fill="#070c18"/>
      <text x="20" y="28" fill={accent} fontSize="10" fontWeight="bold" fontFamily="system-ui,sans-serif">EdvixPro</text>
      {items.map((lbl,i)=>(
        <g key={lbl}>
          <rect x="10" y={44+i*34} width="135" height="28" rx="6" fill={i===active?accent:"transparent"} fillOpacity={i===active?0.15:0}/>
          <rect x="18" y={52+i*34} width="3" height="12" rx="1.5" fill={i===active?accent:"white"} fillOpacity={i===active?1:0.1}/>
          <text x="27" y={63+i*34} fill={i===active?accent:"white"} fillOpacity={i===active?1:0.35} fontSize="8" fontFamily="system-ui,sans-serif">{lbl}</text>
        </g>
      ))}
    </g>
  );
}

function SlideDashboard({ accent }: { accent: string }) {
  const a = accent;
  return (
    <svg viewBox="0 0 800 500" style={{width:"100%",height:"100%",display:"block"}}>
      <SvgSidebar accent={a} active={0}/>
      <rect x="155" width="645" height="500" fill="#0c1323"/>
      <rect x="155" width="645" height="34" fill="#07080f"/>
      <text x="170" y="21" fill="white" fillOpacity="0.4" fontSize="7.5" fontFamily="system-ui,sans-serif">School Dashboard — Session 2025-26</text>
      <rect x="690" y="9" width="86" height="16" rx="8" fill={a} fillOpacity="0.15"/>
      <circle cx="700" cy="17" r="3" fill={a}/>
      <text x="708" y="21" fill={a} fontSize="6.5" fontFamily="system-ui,sans-serif">Admin Panel</text>
      {/* stat cards */}
      {[
        {x:165,lbl:"Total Students",val:"5,284",sub:"+124 this month",c:"#06b6d4"},
        {x:318,lbl:"Attendance Rate",val:"94.2%",sub:"+1.2% vs last week",c:"#a855f7"},
        {x:471,lbl:"Fee Collected",val:"PKR 2.4M",sub:"+8.4% this month",c:"#ec4899"},
        {x:624,lbl:"Active Staff",val:"124",sub:"+3 this month",c:"#10b981"},
      ].map(card=>(
        <g key={card.x}>
          <rect x={card.x} y="42" width="143" height="60" rx="7" fill="#111827" stroke={card.c} strokeWidth="0.5" strokeOpacity="0.35"/>
          <text x={card.x+10} y="70" fill="white" fontSize="15" fontWeight="bold" fontFamily="system-ui,sans-serif">{card.val}</text>
          <text x={card.x+10} y="84" fill="white" fillOpacity="0.38" fontSize="6" fontFamily="system-ui,sans-serif">{card.lbl}</text>
          <text x={card.x+10} y="96" fill={card.c} fontSize="5.8" fontFamily="system-ui,sans-serif">{card.sub}</text>
        </g>
      ))}
      {/* area chart */}
      <rect x="165" y="114" width="368" height="166" rx="7" fill="#111827"/>
      <text x="178" y="131" fill="white" fillOpacity="0.6" fontSize="7.5" fontWeight="bold" fontFamily="system-ui,sans-serif">Enrollment Trend</text>
      <defs>
        <linearGradient id="ag0" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={a} stopOpacity="0.32"/>
          <stop offset="100%" stopColor={a} stopOpacity="0"/>
        </linearGradient>
        <clipPath id="cc0"><rect x="175" y="140" width="348" height="128"/></clipPath>
      </defs>
      <g clipPath="url(#cc0)">
        <path d="M175 260 L210 240 L247 244 L284 220 L321 226 L358 202 L395 210 L432 189 L469 195 L506 175 L520 168 L520 278 L175 278Z" fill="url(#ag0)"/>
        <path d="M175 260 L210 240 L247 244 L284 220 L321 226 L358 202 L395 210 L432 189 L469 195 L506 175 L520 168" fill="none" stroke={a} strokeWidth="2"/>
        {[175,210,247,284,321,358,395,432,469,506,520].map((x,i)=>{
          const ys=[260,240,244,220,226,202,210,189,195,175,168];
          return <circle key={x} cx={x} cy={ys[i]} r="2.8" fill={a}/>;
        })}
      </g>
      {["Jan","Mar","May","Jul","Sep","Oct"].map((m,i)=>(<text key={m} x={175+i*68} y="282" fill="white" fillOpacity="0.22" fontSize="5.5" fontFamily="system-ui,sans-serif">{m}</text>))}
      {/* bar chart right */}
      <rect x="543" y="114" width="198" height="166" rx="7" fill="#111827"/>
      <text x="556" y="131" fill="white" fillOpacity="0.6" fontSize="7.5" fontWeight="bold" fontFamily="system-ui,sans-serif">Weekly Attendance</text>
      {[68,82,74,91,85,79,94].map((v,i)=>{
        const h=v*0.96;
        return(
          <g key={i}>
            <rect x={558+i*24} y={272-h} width="18" height={h} rx="4" fill={a} fillOpacity={i===4?1:0.5}/>
            <text x={562+i*24} y="282" fill="white" fillOpacity="0.3" fontSize="5.5" fontFamily="system-ui,sans-serif">{["M","T","W","T","F","S","S"][i]}</text>
          </g>
        );
      })}
      {/* activity feed */}
      <rect x="165" y="292" width="576" height="196" rx="7" fill="#111827"/>
      <text x="178" y="309" fill="white" fillOpacity="0.6" fontSize="7.5" fontWeight="bold" fontFamily="system-ui,sans-serif">Recent Activity</text>
      {[
        ["New Admission","Ahmad Raza enrolled — Class 7A","2m ago","#06b6d4"],
        ["Fee Received","Fatima Khan — PKR 8,500 collected","15m ago","#10b981"],
        ["Attendance Marked","Class 8B — 29/31 present today","1h ago","#a855f7"],
        ["Exam Scheduled","Mid-Term Exams: Oct 15–20, 2025","3h ago","#f59e0b"],
        ["Payroll Generated","October 2025 — PKR 1.24M processed","1d ago","#ec4899"],
      ].map(([action,detail,time,c],i)=>(
        <g key={i}>
          <circle cx="181" cy={328+i*30} r="4" fill={c as string} fillOpacity="0.85"/>
          <text x="192" y={325+i*30} fill="white" fontSize="7.5" fontWeight="600" fontFamily="system-ui,sans-serif">{action as string}</text>
          <text x="192" y={335+i*30} fill="white" fillOpacity="0.38" fontSize="6.5" fontFamily="system-ui,sans-serif">{detail as string}</text>
          <text x="730" y={328+i*30} fill="white" fillOpacity="0.25" fontSize="6" fontFamily="system-ui,sans-serif" textAnchor="end">{time as string}</text>
        </g>
      ))}
    </svg>
  );
}

const ATT_DAYS = ["present","present","absent","present","present","present","late","present","present","present","late","absent","present","present","present","present","present","present","present","late","present","absent","present","present","present","present","present","late","present","present"];

function SlideAttendance({ accent }: { accent: string }) {
  const a = accent;
  const dc: Record<string,string> = {present:"#10b981",absent:"#ef4444",late:"#f59e0b"};
  return (
    <svg viewBox="0 0 800 500" style={{width:"100%",height:"100%",display:"block"}}>
      <SvgSidebar accent={a} active={2}/>
      <rect x="155" width="645" height="500" fill="#0c1323"/>
      <rect x="155" width="645" height="34" fill="#07080f"/>
      <text x="170" y="21" fill="white" fillOpacity="0.4" fontSize="7.5" fontFamily="system-ui,sans-serif">Attendance — October 2025</text>
      {[
        {x:165,lbl:"Present Today",val:"4,230",c:"#10b981"},
        {x:375,lbl:"Absent Today",val:"412",c:"#ef4444"},
        {x:585,lbl:"Late Arrivals",val:"88",c:"#f59e0b"},
      ].map(card=>(
        <g key={card.x}>
          <rect x={card.x} y="42" width="196" height="58" rx="7" fill="#111827" stroke={card.c} strokeWidth="0.5" strokeOpacity="0.3"/>
          <text x={card.x+12} y="72" fill="white" fontSize="16" fontWeight="bold" fontFamily="system-ui,sans-serif">{card.val}</text>
          <text x={card.x+12} y="87" fill={card.c} fontSize="6.5" fontFamily="system-ui,sans-serif">{card.lbl}</text>
        </g>
      ))}
      {/* calendar */}
      <rect x="165" y="112" width="376" height="248" rx="7" fill="#111827"/>
      <text x="178" y="130" fill="white" fillOpacity="0.6" fontSize="7.5" fontWeight="bold" fontFamily="system-ui,sans-serif">Monthly Calendar — October 2025</text>
      {["Su","Mo","Tu","We","Th","Fr","Sa"].map((d,i)=>(
        <text key={d} x={186+i*50} y="148" fill="white" fillOpacity="0.28" fontSize="6.5" fontFamily="system-ui,sans-serif" textAnchor="middle">{d}</text>
      ))}
      {Array.from({length:35},(_,i)=>{
        const offset=2; const d=i-offset;
        if(d<0||d>=30) return null;
        const col=i%7; const row=Math.floor(i/7);
        const status=ATT_DAYS[d];
        return(
          <g key={i}>
            <circle cx={186+col*50} cy={166+row*36} r="13" fill={dc[status]} fillOpacity="0.16"/>
            <text x={186+col*50} y={170+row*36} fill={dc[status]} fontSize="8" fontFamily="system-ui,sans-serif" textAnchor="middle" fontWeight="600">{d+1}</text>
          </g>
        );
      })}
      {[["Present","#10b981"],[" Absent","#ef4444"],["Late","#f59e0b"]].map(([l,c],i)=>(
        <g key={String(l)}>
          <circle cx={181+i*82} cy="347" r="5" fill={c as string}/>
          <text x={191+i*82} y="351" fill="white" fillOpacity="0.45" fontSize="6.5" fontFamily="system-ui,sans-serif">{String(l)}</text>
        </g>
      ))}
      {/* right panel */}
      <rect x="551" y="112" width="192" height="248" rx="7" fill="#111827"/>
      <text x="565" y="130" fill="white" fillOpacity="0.6" fontSize="7.5" fontWeight="bold" fontFamily="system-ui,sans-serif">By Class</text>
      {[["Class 6",92],["Class 7",87],["Class 8",94],["Class 9",78],["Class 10",89],["Class 11",96]].map(([cls,pct],i)=>(
        <g key={String(cls)}>
          <text x="565" y={152+i*30} fill="white" fillOpacity="0.4" fontSize="7" fontFamily="system-ui,sans-serif">{String(cls)}</text>
          <rect x="610" y={143+i*30} width="120" height="10" rx="5" fill="white" fillOpacity="0.06"/>
          <rect x="610" y={143+i*30} width={(pct as number)*1.2} height="10" rx="5" fill={a} fillOpacity="0.75"/>
          <text x={613+(pct as number)*1.2} y={152+i*30} fill={a} fontSize="6" fontFamily="system-ui,sans-serif">{pct}%</text>
        </g>
      ))}
      {/* bottom progress */}
      <rect x="165" y="372" width="578" height="112" rx="7" fill="#111827"/>
      <text x="178" y="390" fill="white" fillOpacity="0.6" fontSize="7.5" fontWeight="bold" fontFamily="system-ui,sans-serif">Overall Attendance Rate — 94.2%</text>
      <rect x="178" y="398" width="552" height="12" rx="6" fill="white" fillOpacity="0.07"/>
      <rect x="178" y="398" width="519" height="12" rx="6" fill={a} fillOpacity="0.65"/>
      {["Week 1","Week 2","Week 3","Week 4"].map((w,i)=>(
        <g key={w}>
          <rect x={178+i*140} y="422" width="128" height="8" rx="4" fill="white" fillOpacity="0.06"/>
          <rect x={178+i*140} y="422" width={[118,124,108,128][i]} height="8" rx="4" fill={a} fillOpacity="0.5"/>
          <text x={178+i*140} y="443" fill="white" fillOpacity="0.28" fontSize="6" fontFamily="system-ui,sans-serif">{w}</text>
          <text x={178+i*140} y="454" fill={a} fontSize="6.5" fontFamily="system-ui,sans-serif">{[91,96,84,99][i]}%</text>
        </g>
      ))}
    </svg>
  );
}

function SlideFinance({ accent }: { accent: string }) {
  const a = accent;
  return (
    <svg viewBox="0 0 800 500" style={{width:"100%",height:"100%",display:"block"}}>
      <SvgSidebar accent={a} active={3}/>
      <rect x="155" width="645" height="500" fill="#0c1323"/>
      <rect x="155" width="645" height="34" fill="#07080f"/>
      <text x="170" y="21" fill="white" fillOpacity="0.4" fontSize="7.5" fontFamily="system-ui,sans-serif">Fee Management — Session 2025-26</text>
      {[
        {x:165,lbl:"Total Fee Due",val:"PKR 6.8M",c:"#06b6d4"},
        {x:375,lbl:"Amount Collected",val:"PKR 5.2M",c:"#10b981"},
        {x:585,lbl:"Pending Amount",val:"PKR 1.6M",c:"#ef4444"},
      ].map(card=>(
        <g key={card.x}>
          <rect x={card.x} y="42" width="196" height="62" rx="7" fill="#111827" stroke={card.c} strokeWidth="0.5" strokeOpacity="0.32"/>
          <text x={card.x+12} y="72" fill="white" fontSize="14" fontWeight="bold" fontFamily="system-ui,sans-serif">{card.val}</text>
          <text x={card.x+12} y="87" fill={card.c} fontSize="6.5" fontFamily="system-ui,sans-serif">{card.lbl}</text>
          <rect x={card.x+12} y="93" width="168" height="4" rx="2" fill="white" fillOpacity="0.07"/>
          <rect x={card.x+12} y="93" width={card.lbl==="Amount Collected"?143:card.lbl==="Pending Amount"?45:168} height="4" rx="2" fill={card.c} fillOpacity="0.65"/>
        </g>
      ))}
      {/* donut */}
      <rect x="165" y="116" width="230" height="248" rx="7" fill="#111827"/>
      <text x="178" y="134" fill="white" fillOpacity="0.6" fontSize="7.5" fontWeight="bold" fontFamily="system-ui,sans-serif">Collection by Class</text>
      <circle cx="280" cy="230" r="68" fill="none" stroke="#10b981" strokeWidth="20" strokeDasharray="215 426" strokeDashoffset="-10"/>
      <circle cx="280" cy="230" r="68" fill="none" stroke={a} strokeWidth="20" strokeDasharray="115 426" strokeDashoffset="-225"/>
      <circle cx="280" cy="230" r="68" fill="none" stroke="#f59e0b" strokeWidth="20" strokeDasharray="58 426" strokeDashoffset="-340"/>
      <circle cx="280" cy="230" r="68" fill="none" stroke="#06b6d4" strokeWidth="20" strokeDasharray="38 426" strokeDashoffset="-398"/>
      <text x="280" y="225" fill="white" fontSize="18" fontWeight="bold" fontFamily="system-ui,sans-serif" textAnchor="middle">76%</text>
      <text x="280" y="239" fill="white" fillOpacity="0.35" fontSize="6.5" fontFamily="system-ui,sans-serif" textAnchor="middle">Collected</text>
      {[["Class 9-10","#10b981","44%"],["Class 6-8",a,"24%"],["Class 1-5","#f59e0b","12%"],["Other","#06b6d4","8%"]].map(([lbl,c,pct],i)=>(
        <g key={String(lbl)}>
          <rect x="178" y={314+i*22} width="7" height="7" rx="2" fill={c as string}/>
          <text x="190" y={323+i*22} fill="white" fillOpacity="0.5" fontSize="6.5" fontFamily="system-ui,sans-serif">{String(lbl)}</text>
          <text x="355" y={323+i*22} fill={c as string} fontSize="6.5" fontFamily="system-ui,sans-serif" textAnchor="end">{String(pct)}</text>
        </g>
      ))}
      {/* transactions */}
      <rect x="405" y="116" width="342" height="248" rx="7" fill="#111827"/>
      <text x="418" y="134" fill="white" fillOpacity="0.6" fontSize="7.5" fontWeight="bold" fontFamily="system-ui,sans-serif">Recent Transactions</text>
      <rect x="413" y="140" width="328" height="14" rx="3" fill="white" fillOpacity="0.05"/>
      {["STUDENT","AMOUNT","STATUS"].map((h,i)=>(
        <text key={h} x={[420,586,674][i]} y="151" fill="white" fillOpacity="0.28" fontSize="5.5" fontFamily="system-ui,sans-serif">{h}</text>
      ))}
      {[
        ["Ahmad Raza — 7A","PKR 8,500","Paid","#10b981"],
        ["Sara Ahmed — 9B","PKR 12,000","Paid","#10b981"],
        ["Bilal Khan — 5C","PKR 6,000","Pending","#f59e0b"],
        ["Zara Malik — 11A","PKR 15,500","Paid","#10b981"],
        ["Usman Ali — 8D","PKR 9,200","Overdue","#ef4444"],
        ["Hina Baig — 6A","PKR 7,800","Paid","#10b981"],
        ["Kamran Iqbal — 10B","PKR 11,000","Partial","#f59e0b"],
      ].map(([name,amt,status,c],i)=>(
        <g key={i}>
          <rect x="413" y={157+i*27} width="328" height="23" rx="3" fill={i%2===0?"white":"transparent"} fillOpacity={i%2===0?0.025:0}/>
          <text x="420" y={172+i*27} fill="white" fillOpacity="0.65" fontSize="6.5" fontFamily="system-ui,sans-serif">{String(name)}</text>
          <text x="586" y={172+i*27} fill="white" fillOpacity="0.65" fontSize="6.5" fontFamily="system-ui,sans-serif">{String(amt)}</text>
          <rect x="668" y={163+i*27} width="52" height="13" rx="6" fill={c as string} fillOpacity="0.17"/>
          <text x="694" y={173+i*27} fill={c as string} fontSize="6" fontFamily="system-ui,sans-serif" textAnchor="middle">{String(status)}</text>
        </g>
      ))}
      {/* bottom monthly chart */}
      <rect x="165" y="376" width="580" height="108" rx="7" fill="#111827"/>
      <text x="178" y="393" fill="white" fillOpacity="0.6" fontSize="7.5" fontWeight="bold" fontFamily="system-ui,sans-serif">Monthly Collection Trend</text>
      {[820,950,780,1100,980,860,1240,1050,920,1180,1040,1320].map((v,i)=>{
        const h=v/14.5;
        return(
          <g key={i}>
            <rect x={178+i*46} y={478-h} width="36" height={h} rx="3" fill={a} fillOpacity={i===9?1:0.42}/>
            <text x={196+i*46} y="486" fill="white" fillOpacity="0.22" fontSize="5.5" fontFamily="system-ui,sans-serif" textAnchor="middle">{["J","F","M","A","M","J","J","A","S","O","N","D"][i]}</text>
          </g>
        );
      })}
    </svg>
  );
}

function SlideCurriculum({ accent }: { accent: string }) {
  const a = accent;
  return (
    <svg viewBox="0 0 800 500" style={{width:"100%",height:"100%",display:"block"}}>
      <SvgSidebar accent={a} active={0}/>
      <rect x="155" width="645" height="500" fill="#0c1323"/>
      <rect x="155" width="645" height="34" fill="#07080f"/>
      <text x="170" y="21" fill="white" fillOpacity="0.4" fontSize="7.5" fontFamily="system-ui,sans-serif">Curriculum — Class 9 / Session 2025-26</text>
      {[
        {x:165,lbl:"Subjects",val:"8",c:"#06b6d4"},
        {x:309,lbl:"Topics Covered",val:"142/210",c:"#10b981"},
        {x:453,lbl:"Avg Completion",val:"71%",c:a},
        {x:597,lbl:"Pending Topics",val:"68",c:"#ef4444"},
      ].map(card=>(
        <g key={card.x}>
          <rect x={card.x} y="42" width="130" height="58" rx="7" fill="#111827" stroke={card.c} strokeWidth="0.5" strokeOpacity="0.3"/>
          <text x={card.x+10} y="72" fill="white" fontSize="15" fontWeight="bold" fontFamily="system-ui,sans-serif">{card.val}</text>
          <text x={card.x+10} y="87" fill={card.c} fontSize="6.5" fontFamily="system-ui,sans-serif">{card.lbl}</text>
        </g>
      ))}
      {[
        {name:"Mathematics",teacher:"Mr. Bilal Khan",pct:78,topics:"45/58",c:"#06b6d4"},
        {name:"Physics",teacher:"Ms. Ayesha Raza",pct:65,topics:"28/43",c:"#a855f7"},
        {name:"English",teacher:"Mr. Tariq Ahmed",pct:92,topics:"33/36",c:"#10b981"},
        {name:"Chemistry",teacher:"Ms. Sara Malik",pct:55,topics:"22/40",c:"#f59e0b"},
        {name:"Biology",teacher:"Mr. Usman Ali",pct:70,topics:"21/30",c:"#ec4899"},
        {name:"Urdu",teacher:"Ms. Fatima Shah",pct:88,topics:"22/25",c:"#06b6d4"},
      ].map((subj,i)=>{
        const col=i%2; const row=Math.floor(i/2);
        const x=165+col*308; const y=114+row*120;
        return(
          <g key={subj.name}>
            <rect x={x} y={y} width="294" height="108" rx="7" fill="#111827" stroke={subj.c} strokeWidth="0.5" strokeOpacity="0.22"/>
            <rect x={x+10} y={y+12} width="5" height="28" rx="2.5" fill={subj.c}/>
            <text x={x+21} y={y+24} fill="white" fontSize="8.5" fontWeight="bold" fontFamily="system-ui,sans-serif">{subj.name}</text>
            <text x={x+21} y={y+35} fill="white" fillOpacity="0.38" fontSize="6.5" fontFamily="system-ui,sans-serif">{subj.teacher}</text>
            <text x={x+10} y={y+57} fill="white" fillOpacity="0.42" fontSize="6.5" fontFamily="system-ui,sans-serif">Topics: {subj.topics}</text>
            <text x={x+279} y={y+57} fill={subj.c} fontSize="7.5" fontWeight="bold" fontFamily="system-ui,sans-serif" textAnchor="end">{subj.pct}%</text>
            <rect x={x+10} y={y+62} width="274" height="9" rx="4.5" fill="white" fillOpacity="0.07"/>
            <rect x={x+10} y={y+62} width={274*subj.pct/100} height="9" rx="4.5" fill={subj.c} fillOpacity="0.78"/>
            <rect x={x+200} y={y+82} width="82" height="14" rx="7" fill={subj.c} fillOpacity="0.14"/>
            <text x={x+241} y={y+92} fill={subj.c} fontSize="6" fontFamily="system-ui,sans-serif" textAnchor="middle">View Chapters</text>
          </g>
        );
      })}
    </svg>
  );
}

function SlidePayroll({ accent }: { accent: string }) {
  const a = accent;
  const staff = [
    ["Bilal Khan","Head Teacher","45,000","12,500","57,500","Paid","#10b981"],
    ["Ayesha Raza","Science Teacher","38,000","9,200","47,200","Paid","#10b981"],
    ["Tariq Ahmed","English Teacher","36,000","8,500","44,500","Paid","#10b981"],
    ["Sara Malik","Chemistry Teacher","34,000","8,000","42,000","Pending","#f59e0b"],
    ["Usman Ali","Biology Teacher","36,000","8,800","44,800","Paid","#10b981"],
    ["Fatima Shah","Urdu Teacher","32,000","7,500","39,500","Pending","#f59e0b"],
    ["Ahmed Nawaz","Accountant","28,000","6,500","34,500","Paid","#10b981"],
    ["Zainab Iqbal","Librarian","25,000","5,500","30,500","Paid","#10b981"],
  ];
  return (
    <svg viewBox="0 0 800 500" style={{width:"100%",height:"100%",display:"block"}}>
      <SvgSidebar accent={a} active={6}/>
      <rect x="155" width="645" height="500" fill="#0c1323"/>
      <rect x="155" width="645" height="34" fill="#07080f"/>
      <text x="170" y="21" fill="white" fillOpacity="0.4" fontSize="7.5" fontFamily="system-ui,sans-serif">Payroll — October 2025</text>
      <rect x="686" y="9" width="102" height="16" rx="8" fill={a} fillOpacity="0.18"/>
      <text x="737" y="21" fill={a} fontSize="6.5" fontFamily="system-ui,sans-serif" textAnchor="middle">Generate Payroll</text>
      {[
        {x:165,lbl:"Total Payroll",val:"PKR 1.24M",c:a},
        {x:379,lbl:"Staff Paid",val:"112 / 124",c:"#10b981"},
        {x:593,lbl:"Pending",val:"PKR 84K",c:"#f59e0b"},
      ].map(card=>(
        <g key={card.x}>
          <rect x={card.x} y="42" width="200" height="60" rx="7" fill="#111827" stroke={card.c} strokeWidth="0.5" strokeOpacity="0.3"/>
          <text x={card.x+12} y="73" fill="white" fontSize="14" fontWeight="bold" fontFamily="system-ui,sans-serif">{card.val}</text>
          <text x={card.x+12} y="88" fill={card.c} fontSize="6.5" fontFamily="system-ui,sans-serif">{card.lbl}</text>
        </g>
      ))}
      <rect x="165" y="114" width="614" height="372" rx="7" fill="#111827"/>
      <text x="178" y="132" fill="white" fillOpacity="0.6" fontSize="7.5" fontWeight="bold" fontFamily="system-ui,sans-serif">Staff Payroll Records</text>
      <rect x="173" y="138" width="600" height="16" rx="3" fill="white" fillOpacity="0.05"/>
      {["STAFF NAME","DESIGNATION","BASIC","ALLOWANCES","NET SALARY","STATUS"].map((h,i)=>(
        <text key={h} x={[180,278,366,438,520,614][i]} y="150" fill="white" fillOpacity="0.26" fontSize="5.5" fontFamily="system-ui,sans-serif">{h}</text>
      ))}
      {staff.map(([name,desig,basic,allow,net,status,c],i)=>(
        <g key={i}>
          <rect x="173" y={157+i*38} width="600" height="34" rx="3" fill={i%2===0?"white":"transparent"} fillOpacity={i%2===0?0.025:0}/>
          <circle cx="184" cy={174+i*38} r="9" fill={c as string} fillOpacity="0.18"/>
          <text x="184" y={178+i*38} fill={c as string} fontSize="7" fontFamily="system-ui,sans-serif" textAnchor="middle">{(name as string)[0]}</text>
          <text x="198" y={176+i*38} fill="white" fillOpacity="0.78" fontSize="7" fontFamily="system-ui,sans-serif">{String(name)}</text>
          <text x="278" y={176+i*38} fill="white" fillOpacity="0.42" fontSize="6.5" fontFamily="system-ui,sans-serif">{String(desig)}</text>
          <text x="366" y={176+i*38} fill="white" fillOpacity="0.58" fontSize="7" fontFamily="system-ui,sans-serif">{String(basic)}</text>
          <text x="438" y={176+i*38} fill="white" fillOpacity="0.58" fontSize="7" fontFamily="system-ui,sans-serif">{String(allow)}</text>
          <text x="520" y={176+i*38} fill="white" fontWeight="600" fontSize="7" fontFamily="system-ui,sans-serif">{String(net)}</text>
          <rect x="608" y={166+i*38} width="54" height="14" rx="7" fill={c as string} fillOpacity="0.17"/>
          <text x="635" y={177+i*38} fill={c as string} fontSize="6" fontFamily="system-ui,sans-serif" textAnchor="middle">{String(status)}</text>
        </g>
      ))}
    </svg>
  );
}

function DashMockup() {
  const [current, setCurrent] = useState(0);
  const [dir, setDir] = useState(1);
  useEffect(() => {
    const t = setInterval(() => { setDir(1); setCurrent(p => (p + 1) % DASH_SLIDES.length); }, 6000);
    return () => clearInterval(t);
  }, []);
  const goTo = (i: number) => { setDir(i > current ? 1 : -1); setCurrent(i); };
  const accent = DASH_SLIDES[current].accent;

  return (
    <div className="relative w-full max-w-2xl mx-auto select-none">
      {/* floating widgets */}
      {FLOAT_WIDGETS.map((w, i) => {
        const Icon = w.icon;
        return (
          <motion.div key={w.label}
            className={`absolute z-20 hidden lg:flex items-center gap-2 bg-white rounded-2xl shadow-2xl px-3 py-2 border border-white/40 ${w.pos}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: [0, -6, 0] }}
            transition={{ opacity: { delay: 0.6 + i * 0.15, duration: 0.4 }, y: { delay: 0.6 + i * 0.15, duration: 3.5 + i * 0.4, repeat: Infinity, ease: "easeInOut" } }}>
            <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${w.color}22` }}>
              <Icon size={14} style={{ color: w.color }} />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 font-medium leading-none mb-0.5">{w.label}</p>
              <motion.p className="text-sm font-black text-slate-800 leading-none"
                animate={{ scale: [1, 1.08, 1] }}
                transition={{ duration: 2.2, repeat: Infinity, delay: i * 0.6, ease: "easeInOut" }}>
                {w.value}
              </motion.p>
            </div>
          </motion.div>
        );
      })}

      {/* live pill */}
      <motion.div
        className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 bg-white rounded-full px-3 py-1 shadow-lg border border-white/60"
        initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
        <motion.div className="w-2 h-2 rounded-full bg-emerald-400"
          animate={{ scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }}
          transition={{ duration: 1.6, repeat: Infinity }} />
        <span className="text-[11px] font-semibold text-slate-600">Live Dashboard</span>
      </motion.div>

      {/* screen */}
      <div className="relative mt-4">
        {/* browser chrome */}
        <div className="rounded-t-2xl overflow-hidden shadow-[0_32px_80px_rgba(0,0,0,0.65)] border-2 border-white/10" style={{ background: "#0e0e1a" }}>
          <div className="flex items-center gap-2 px-4 py-2.5" style={{ background: "#09090f" }}>
            <div className="flex gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full" style={{ background: "#ff5f57" }} />
              <div className="w-2.5 h-2.5 rounded-full" style={{ background: "#febc2e" }} />
              <div className="w-2.5 h-2.5 rounded-full" style={{ background: "#28c840" }} />
            </div>
            <motion.div className="flex-1 mx-2 rounded-md py-1 px-3 text-center"
              style={{ background: "#1a1a2a", fontSize: 9, color: "rgba(255,255,255,0.3)" }}
              animate={{ opacity: [0.7, 1, 0.7] }} transition={{ duration: 3, repeat: Infinity }}>
              app.edvixpro.com — {DASH_SLIDES[current].label}
            </motion.div>
            <div className="flex gap-1">
              <div className="w-3.5 h-3.5 rounded bg-white/8" />
              <div className="w-3.5 h-3.5 rounded bg-white/8" />
            </div>
          </div>
          {/* screen content */}
          <div style={{ aspectRatio: "16/10", position: "relative", background: "#0c1323", overflow: "hidden" }}>
            <AnimatePresence mode="wait">
              <motion.div key={current} className="absolute inset-0"
                initial={{ opacity: 0, x: dir * 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: dir * -24 }}
                transition={{ duration: 0.4, ease: "easeInOut" }}>
                {current === 0 && <SlideDashboard accent={accent} />}
                {current === 1 && <SlideAttendance accent={accent} />}
                {current === 2 && <SlideFinance accent={accent} />}
                {current === 3 && <SlideCurriculum accent={accent} />}
                {current === 4 && <SlidePayroll accent={accent} />}
              </motion.div>
            </AnimatePresence>
            {/* nav dots */}
            <div className="absolute bottom-2 right-3 flex gap-1 z-10">
              {DASH_SLIDES.map((_, i) => (
                <button key={i} onClick={() => goTo(i)}
                  className="transition-all duration-300 rounded-full"
                  style={{ width: i === current ? 18 : 6, height: 6, background: i === current ? accent : "rgba(255,255,255,0.22)" }} />
              ))}
            </div>
          </div>
        </div>

        {/* laptop chin */}
        <div style={{ background: "linear-gradient(to bottom,#1c1c2a,#14141f)", height: 10, borderRadius: "0 0 4px 4px", margin: "0 2%" }} />
        {/* hinge */}
        <div style={{ background: "linear-gradient(to bottom,#14141f,#0e0e18)", height: 5, width: "55%", margin: "0 auto", borderRadius: "0 0 6px 6px" }} />
        {/* base */}
        <div style={{ background: "rgba(255,255,255,0.04)", height: 3, width: "40%", margin: "0 auto", borderRadius: "0 0 18px 18px" }} />

        {/* blend gradient — fades into hero purple */}
        <div className="absolute inset-x-0 bottom-0 h-28 pointer-events-none"
          style={{ background: `linear-gradient(to top, ${PURPLE_DARK} 0%, rgba(59,7,100,0.6) 50%, transparent 100%)` }} />
      </div>

      {/* ambient glow */}
      <div className="absolute -inset-8 -z-10 rounded-3xl opacity-25 blur-3xl transition-all duration-700"
        style={{ background: `radial-gradient(ellipse, ${accent}, transparent 70%)` }} />
    </div>
  );
}

/* ─── Hero ─── */
function Hero() {
  const cmsHero = useCmsSection<any>('hero');
  const heroBadge      = (cmsHero as any).badge         || "AI-Powered School ERP Platform";
  const heroHeadline   = (cmsHero as any).headline      || "Run Your Entire School from One Smart Platform";
  const heroSubheadline= (cmsHero as any).subheadline   || "AI-powered School ERP for Admissions, Attendance, Exams, Fees, HR, Payroll, PTM, and Communication — all in one place.";
  const ctaPrimary     = (cmsHero as any).ctaPrimaryText    || "Get Started Free";
  const ctaPrimaryUrl  = (cmsHero as any).ctaPrimaryUrl     || "#pricing";
  const ctaSecondary   = (cmsHero as any).ctaSecondaryText  || "Watch Demo";
  const ctaSecondaryUrl= (cmsHero as any).ctaSecondaryUrl   || "#";
  const hStats: any[]  = (Array.isArray((cmsHero as any).stats) && (cmsHero as any).stats.length > 0) ? (cmsHero as any).stats : heroStats;

  return (
    <section className="relative min-h-screen flex items-center overflow-hidden pt-16"
      style={{ background: `linear-gradient(135deg, ${PURPLE_DARK} 0%, ${PURPLE} 55%, ${PURPLE_MID} 100%)` }}>
      {/* Layer 0: Ambient orbs (breathing glowing blobs) */}
      <AmbientOrbs />

      {/* Layer 1: Scrolling dot grid */}
      <ScrollingDotGrid />

      {/* Layer 2: Neural network */}
      <NeuralNetworkBg />

      {/* Layer 3: Existing floating blobs & 3-D shape decorations */}
      <FloatBlob size={420} color="#a855f7" style={{ top: "-100px", left: "-100px", opacity: 0.35, zIndex: 2 }} delay={0} />
      <FloatBlob size={380} color="#db2777" style={{ top: "-60px", right: "-80px", opacity: 0.3, zIndex: 2 }} delay={2} />
      <FloatBlob size={300} color="#06b6d4" style={{ bottom: "0px", left: "30%", opacity: 0.15, zIndex: 2 }} delay={3.5} />
      <PurpleBlob style={{ top: "80px", left: "60px", zIndex: 2 }} />

      <div className="relative max-w-7xl mx-auto px-6 py-24 grid lg:grid-cols-2 gap-12 items-center" style={{ zIndex: 3 }}>
        {/* Left */}
        <div>
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold mb-6 border"
            style={{ background: "rgba(255,255,255,0.12)", borderColor: "rgba(255,255,255,0.25)", color: "white" }}>
            <Sparkles size={12} /> {heroBadge}
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.1 }}
            className="text-4xl sm:text-5xl lg:text-[3.6rem] font-black leading-[1.08] text-white mb-6">
            {heroHeadline.split(" ").slice(0, 3).join(" ")}{" "}
            <span style={{ color: CYAN }}>{heroHeadline.split(" ").slice(3).join(" ")}</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2 }}
            className="text-lg text-white/70 mb-8 leading-relaxed max-w-lg">
            {heroSubheadline}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-wrap gap-3 mb-10">
            <a href="#pricing"
              onClick={e => { e.preventDefault(); document.querySelector("#pricing")?.scrollIntoView({ behavior: "smooth" }); }}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl text-white font-black shadow-lg hover:shadow-xl hover:-translate-y-0.5 hover:brightness-110 transition-all text-sm"
              style={{ background: CYAN }}>
              {ctaPrimary} <ArrowRight size={16} />
            </a>
            <a href={ctaSecondaryUrl}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl font-bold border-2 border-white/30 text-white hover:bg-white/10 hover:border-white/60 transition-all text-sm">
              <Play size={14} className="fill-white" /> {ctaSecondary}
            </a>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.5 }}
            className="flex gap-8">
            {hStats.map((s: any, i: number) => (
              <div key={s.label || i}>
                <p className="text-2xl font-black text-white">{s.value}</p>
                <p className="text-sm text-white/50">{s.label}</p>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Right */}
        <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}>
          <DashMockup />
        </motion.div>
      </div>

      {/* Scroll indicator */}
      <motion.div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 text-white/40"
        animate={{ y: [0, 6, 0] }} transition={{ repeat: Infinity, duration: 1.8 }}>
        <span className="text-xs">Scroll</span>
        <ChevronDown size={16} />
      </motion.div>
    </section>
  );
}

/* ─── Trust Strip ─── */
const trustItems = [
  { icon: Shield, label: "256-bit SSL Encryption",   sub: "Bank-grade data security" },
  { icon: Globe,  label: "AWS Cloud Hosted",          sub: "World's most trusted cloud" },
  { icon: Zap,    label: "Auto Backup Every 30 Min",  sub: "Your data is never lost" },
  { icon: TrendingUp, label: "99.9% Uptime Guarantee", sub: "Always online, always reliable" },
  { icon: Shield, label: "Isolated Private Database", sub: "Nobody else can see your data" },
];
function TrustStrip() {
  return (
    <section className="py-8 border-b" style={{ background: "#f5f3ff", borderColor: "#ede9fe" }}>
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-wrap justify-center gap-6 md:gap-10">
          {trustItems.map(({ icon: Icon, label, sub }) => (
            <div key={label} className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${PURPLE}18` }}>
                <Icon size={16} style={{ color: PURPLE }} />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">{label}</p>
                <p className="text-[11px] text-slate-400">{sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── Stats Banner ─── */
const defaultStatsBannerStats = [
  { label: "Schools Using EdvixPro", value: "5,000+", color: CYAN },
  { label: "Active Students",        value: "2M+",    color: "#a855f7" },
  { label: "Avg Revenue Increase",   value: "38%",    color: PINK },
  { label: "Admin Time Saved/Week",  value: "12 hrs", color: "#f59e0b" },
  { label: "Data Security",          value: "ISO 27001", color: "#10b981" },
  { label: "Countries Active",       value: "8+",     color: "#ef4444" },
];
function StatsBanner() {
  const cmsSB = useCmsSection<any>('stats_banner');
  const sbStats: any[] = (Array.isArray((cmsSB as any).items) && (cmsSB as any).items.length > 0)
    ? (cmsSB as any).items : defaultStatsBannerStats;
  return (
    <section className="py-16 overflow-hidden" style={{ background: "white" }}>
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-wrap justify-center gap-6 text-center">
          {sbStats.map((s: any, i: number) => (
            <FadeIn key={s.label || i} delay={i * 0.06}>
              <div className="rounded-2xl p-4 border transition-all hover:shadow-md hover:-translate-y-1 cursor-default w-40"
                style={{ borderColor: `${s.color || PURPLE}22`, background: `${s.color || PURPLE}08` }}>
                <p className="text-2xl font-black mb-1" style={{ color: s.color || PURPLE }}>{s.value}</p>
                <p className="text-[11px] text-slate-500 font-medium">{s.label}</p>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── Pain Section ─── */
const pains = [
  { icon: FileText,    label: "Manual attendance sheets",   color: "#ef4444" },
  { icon: DollarSign,  label: "Fee collection errors",      color: "#f59e0b" },
  { icon: GraduationCap, label: "Paper-based exams",        color: "#ef4444" },
  { icon: MessageSquare, label: "Communication gaps",       color: "#f59e0b" },
  { icon: Briefcase,   label: "Payroll mistakes",           color: "#ef4444" },
];

function PainSection() {
  const cmsProb = useCmsSection<any>('problem');
  const probBadge      = cmsProb.badge         || "The Problem";
  const probHeadline   = cmsProb.headline      || "Schools are drowning in manual work";
  const probSubheadline= cmsProb.subheadline   || "Every day, school administrators spend hours on tasks that should take minutes. The result? Errors, stress, and frustrated parents.";
  const probPains: string[] = (cmsProb.pains as string[]) || pains.map(p => p.label);
  const solTitle   = cmsProb.solutionTitle    || "Meet EdvixPro";
  const solSubtitle= cmsProb.solutionSubtitle || "One AI-powered platform that handles everything — from the first student admission to end-of-year reports.";
  const solBullets: string[] = (cmsProb.solutionBullets as string[]) || ["Automated Attendance","Digital Fee Collection","Online Exams","Instant Notifications","AI-Generated Reports","Smart Payroll"];
  const solFooter  = cmsProb.solutionFooter   || "Setup in under 24 hours";

  return (
    <section className="py-24 bg-white" id="problem">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <FadeUp>
            <div>
              <span className="inline-block text-xs font-black uppercase tracking-widest px-3 py-1 rounded-full mb-4"
                style={{ background: "#fef2f2", color: "#ef4444" }}>
                {probBadge}
              </span>
              <h2 className="text-3xl font-black text-slate-900 mb-4">{probHeadline}</h2>
              <p className="text-slate-500 mb-8">{probSubheadline}</p>
              <div className="space-y-3">
                {probPains.map((label, i) => (
                  <motion.div key={i}
                    initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                    className="flex items-center gap-3 p-3 rounded-xl border"
                    style={{ background: "#fef2f2", borderColor: "#fecaca" }}>
                    <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center shadow-sm">
                      <span className="w-2 h-2 rounded-full" style={{ background: i % 2 === 0 ? "#ef4444" : "#f59e0b" }} />
                    </div>
                    <span className="text-sm font-semibold text-slate-700">{label}</span>
                    <X size={14} className="ml-auto text-red-400" />
                  </motion.div>
                ))}
              </div>
            </div>
          </FadeUp>

          <FadeUp delay={0.2}>
            <div className="relative">
              <div className="absolute -inset-2 rounded-3xl opacity-20 blur-2xl" style={{ background: `linear-gradient(135deg, ${PURPLE}, ${CYAN})` }} />
              <div className="relative rounded-2xl p-8 text-white overflow-hidden"
                style={{ background: `linear-gradient(135deg, ${PURPLE_DARK}, ${PURPLE})` }}>
                <FloatBlob size={200} color={CYAN} style={{ top: -60, right: -60, opacity: 0.2 }} />
                <div className="relative">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                      <Sparkles size={20} className="text-white" />
                    </div>
                    <div>
                      <p className="text-xs text-white/50 font-semibold">The Solution</p>
                      <h3 className="text-xl font-black">{solTitle}</h3>
                    </div>
                  </div>
                  <p className="text-white/75 mb-6 text-sm leading-relaxed">{solSubtitle}</p>
                  <div className="grid grid-cols-2 gap-3">
                    {solBullets.map(item => (
                      <div key={item} className="flex items-center gap-2 text-sm">
                        <CheckCircle size={13} style={{ color: CYAN }} className="shrink-0" />
                        <span className="text-white/85">{item}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-6 pt-6 border-t border-white/15 flex items-center justify-between">
                    <span className="text-sm text-white/60">{solFooter}</span>
                    <a href="#" className="text-sm font-bold flex items-center gap-1 hover:gap-2 transition-all" style={{ color: CYAN }}>
                      Learn more <ArrowRight size={14} />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </FadeUp>
        </div>
      </div>
    </section>
  );
}

/* ─── Features ─── */
const features = [
  { icon: Users,        label: "Student Management",      desc: "Complete student lifecycle from admission to graduation with profiles, documents, and history.",   color: "#3b82f6" },
  { icon: BookOpen,     label: "Admission System",         desc: "Online admission portal with application tracking, fee payment, and automated confirmations.",       color: "#8b5cf6" },
  { icon: CheckSquare,  label: "Attendance System",        desc: "Biometric, RFID, or manual attendance with real-time alerts to parents via SMS and email.",          color: "#10b981" },
  { icon: Calendar,     label: "Timetable Management",     desc: "Drag-and-drop timetable builder with conflict detection and teacher schedule management.",           color: "#f59e0b" },
  { icon: GraduationCap,label: "Examination System",       desc: "Online and offline exam management, result processing, and AI-powered report card generation.",     color: "#ef4444" },
  { icon: DollarSign,   label: "Fee & Accounting",         desc: "Flexible fee structures, online payment gateway, challan generation, and financial reports.",        color: "#06b6d4" },
  { icon: Briefcase,    label: "HR & Payroll",             desc: "Staff onboarding, attendance-linked payroll, salary slips, and tax calculations automatically.",   color: "#ec4899" },
  { icon: MessageSquare,label: "PTM Module",               desc: "Schedule parent-teacher meetings, send reminders, and track meeting outcomes digitally.",           color: "#14b8a6" },
  { icon: Megaphone,    label: "Circulars & Communication",desc: "Broadcast circulars, announcements, and urgent alerts to all parents, staff, or specific groups.", color: "#f97316" },
  { icon: Cpu,          label: "AI Integration Module",    desc: "AI-generated circulars, report cards, performance analysis, and intelligent chatbot assistant.",   color: PURPLE },
  { icon: Share2,       label: "Affiliate Marketing",      desc: "Built-in affiliate program to grow your platform adoption with referral tracking and payouts.",     color: "#84cc16" },
  { icon: Settings,     label: "Campus Settings",          desc: "Full customization of logo, colors, academic year, grading system, and module permissions.",        color: "#64748b" },
];

function Features() {
  const cmsFeat = useCmsSection<any>('features');
  const featBadge    = cmsFeat.badge    || "Full Feature Suite";
  const featTitle    = cmsFeat.title    || "Everything your school needs";
  const featSubtitle = cmsFeat.subtitle || "12 powerful modules that cover every aspect of school management — designed for the modern institution.";
  const featItems: { label: string; desc: string; color: string; icon?: any }[] =
    (cmsFeat.items as any[]) || features.map(({ label, desc, color, icon }) => ({ label, desc, color, icon }));

  return (
    <section className="py-24" id="features" style={{ background: "#f5f3ff" }}>
      <div className="max-w-7xl mx-auto px-6">
        <FadeUp className="text-center mb-16">
          <span className="inline-block text-xs font-black uppercase tracking-widest px-4 py-1.5 rounded-full mb-4"
            style={{ background: `${PURPLE}18`, color: PURPLE }}>
            {featBadge}
          </span>
          <h2 className="text-4xl font-black text-slate-900 mb-4">{featTitle}</h2>
          <p className="text-slate-500 max-w-xl mx-auto">{featSubtitle}</p>
        </FadeUp>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {featItems.map(({ label, desc, color, icon: Icon }, i) => (
            <FadeUp key={i} delay={i * 0.04}>
              <div id={`feature-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}`} className="bg-white rounded-2xl overflow-hidden border border-white shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all group cursor-pointer h-full">
                <div className="h-1.5 w-full" style={{ background: `linear-gradient(90deg, ${color}, ${color}88)` }} />
                <div className="p-5">
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform"
                    style={{ background: `${color}18` }}>
                    {Icon ? <Icon size={20} style={{ color }} /> : <span className="w-4 h-4 rounded-md" style={{ background: color }} />}
                  </div>
                  <h3 className="font-black text-slate-900 text-sm mb-2">{label}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{desc}</p>
                </div>
              </div>
            </FadeUp>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── Partner Teaser ─── */
const partnerBenefits = [
  { icon: DollarSign, label: "Earn 10% Commission",  desc: "Get a 10% recurring monthly commission for every school you refer that subscribes to EdvixPro.", color: "#10b981" },
  { icon: Users,      label: "Dedicated Support",    desc: "Access your own partner dashboard, marketing materials, and a dedicated partner success manager.", color: "#6366f1" },
  { icon: Share2,     label: "Referral Tools",       desc: "Use your unique referral link and QR code to track leads, clicks, and conversions in real time.", color: "#06b6d4" },
  { icon: Award,      label: "Tiered Rewards",       desc: "Top partners unlock higher tiers, bonus payouts, and early access to new EdvixPro features.", color: "#f59e0b" },
  { icon: Globe,      label: "National Network",     desc: "Join a growing network of consultants, educators, and tech entrepreneurs across Pakistan.", color: "#a855f7" },
];

function PartnerTeaser() {
  const cms = useCmsSection<any>('partner_section');
  const badge    = cms.badge    || "Join Our Partner Network";
  const title    = cms.title    || "Partner With EdvixPro";
  const subtitle = cms.subtitle || "Earn recurring commissions by referring schools to EdvixPro. Join hundreds of partners growing their income with Pakistan's #1 School ERP.";
  const ctaText  = cms.ctaText  || "Become a Partner →";
  const items: { label: string; desc: string; color: string; icon?: any }[] =
    (cms.items as any[]) || partnerBenefits.map(({ label, desc, color, icon }) => ({ label, desc, color, icon }));

  return (
    <section className="py-24 relative overflow-hidden" id="partner"
      style={{ background: `linear-gradient(135deg, ${PURPLE_DARK} 0%, ${PURPLE} 60%, #4c1d95 100%)` }}>
      <FloatBlob size={350} color="#a855f7" style={{ top: -80, left: -80, opacity: 0.3 }} delay={1} />
      <FloatBlob size={300} color={CYAN}    style={{ bottom: -60, right: -60, opacity: 0.2 }} delay={3} />
      <div className="absolute inset-0 opacity-[0.05]">
        <svg className="w-full h-full">
          <defs><pattern id="partnerdots" width="30" height="30" patternUnits="userSpaceOnUse"><circle cx="15" cy="15" r="1.5" fill="white" /></pattern></defs>
          <rect width="100%" height="100%" fill="url(#partnerdots)" />
        </svg>
      </div>
      <div className="relative max-w-7xl mx-auto px-6">
        <FadeUp className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold mb-4 border"
            style={{ background: "rgba(255,255,255,0.1)", borderColor: "rgba(255,255,255,0.2)", color: "white" }}>
            <Handshake size={12} /> {badge}
          </div>
          <h2 className="text-4xl font-black text-white mb-4">{title}</h2>
          <p className="text-white/55 max-w-xl mx-auto">{subtitle}</p>
        </FadeUp>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          {items.map(({ label, desc, color, icon: Icon }, i) => (
            <FadeUp key={i} delay={i * 0.08}>
              <div className="rounded-2xl p-5 border bg-white/5 backdrop-blur hover:bg-white/12 transition-all group h-full"
                style={{ borderColor: "rgba(255,255,255,0.12)" }}>
                <div className="w-11 h-11 rounded-xl flex items-center justify-center mb-4" style={{ background: `${color}30` }}>
                  {Icon ? <Icon size={20} style={{ color }} /> : <span className="w-4 h-4 rounded-md" style={{ background: color }} />}
                </div>
                <h3 className="font-black text-white text-sm mb-2">{label}</h3>
                <p className="text-xs text-white/45 leading-relaxed">{desc}</p>
              </div>
            </FadeUp>
          ))}
        </div>
        <FadeUp className="text-center mt-12">
          <Link href="/partner"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl text-sm font-black text-white transition-all hover:shadow-xl hover:-translate-y-0.5 hover:brightness-110"
            style={{ background: CYAN }}>
            {ctaText}
          </Link>
        </FadeUp>
      </div>
    </section>
  );
}

/* ─── Portals ─── */
const PORTAL_STYLES = [
  { icon: Users,         color: "#06b6d4", bg: "linear-gradient(135deg, #ecfeff, #cffafe)" },
  { icon: Briefcase,     color: PURPLE,    bg: `linear-gradient(135deg, #f5f3ff, #ede9fe)` },
  { icon: GraduationCap, color: PINK,      bg: "linear-gradient(135deg, #fdf2f8, #fce7f3)" },
];

const DEFAULT_PORTALS = [
  { title: "Parent Portal",  tagline: "Stay connected with your child's progress",  ctaText: "Explore Parent Portal",  features: ["Real-time attendance alerts","Fee payment & history","Exam results & grades","Direct teacher messaging","School circulars & events"] },
  { title: "Teacher Portal", tagline: "Teach more, administer less",                 ctaText: "Explore Teacher Portal", features: ["Digital attendance marking","Grade entry & report cards","Class timetable","AI-assisted lesson plans","Student performance analytics"] },
  { title: "Student Portal", tagline: "Everything a student needs, in one place",    ctaText: "Explore Student Portal", features: ["My timetable & schedule","View attendance records","Download results & reports","Fee payment history","School announcements"] },
];

function Portals() {
  const cms = useCmsSection<any>('role_portals');
  const badge      = (cms as any).badge      || "Role-Based Portals";
  const headline   = (cms as any).headline   || "A dedicated experience for every role";
  const subheadline = (cms as any).subheadline || "Parents, teachers, and students each get their own tailored portal — designed for their specific needs.";
  const portals: any[] = (cms as any).portals?.length ? (cms as any).portals : DEFAULT_PORTALS;

  return (
    <section className="py-24 bg-white" id="portals">
      <div className="max-w-7xl mx-auto px-6">
        <FadeUp className="text-center mb-16">
          <span className="inline-block text-xs font-black uppercase tracking-widest px-4 py-1.5 rounded-full mb-4"
            style={{ background: `${PURPLE}18`, color: PURPLE }}>
            {badge}
          </span>
          <h2 className="text-4xl font-black text-slate-900 mb-4">{headline}</h2>
          <p className="text-slate-500 max-w-xl mx-auto">{subheadline}</p>
        </FadeUp>
        <div className="grid md:grid-cols-3 gap-6">
          {portals.map((portal: any, i: number) => {
            const style = PORTAL_STYLES[i % PORTAL_STYLES.length];
            const Icon = style.icon;
            const { color, bg } = style;
            const feats: string[] = portal.features || [];
            return (
              <FadeUp key={portal.title || i} delay={i * 0.12}>
                <div className="rounded-2xl border overflow-hidden hover:shadow-2xl transition-all hover:-translate-y-1.5 h-full"
                  style={{ borderColor: `${color}30` }}>
                  <div className="p-6" style={{ background: bg }}>
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4 shadow-sm" style={{ background: `${color}22` }}>
                      <Icon size={22} style={{ color }} />
                    </div>
                    <h3 className="text-xl font-black text-slate-900 mb-1">{portal.title}</h3>
                    <p className="text-sm text-slate-500">{portal.tagline}</p>
                  </div>
                  <div className="p-6 bg-white">
                    <ul className="space-y-2.5">
                      {feats.map((f: string) => (
                        <li key={f} className="flex items-center gap-2.5 text-sm text-slate-600">
                          <CheckCircle size={14} style={{ color }} className="shrink-0" /> {f}
                        </li>
                      ))}
                    </ul>
                    <a href="#" className="mt-5 flex items-center gap-1.5 text-sm font-black hover:gap-2.5 transition-all" style={{ color }}>
                      {portal.ctaText || `Explore ${portal.title}`} <ArrowRight size={14} />
                    </a>
                  </div>
                </div>
              </FadeUp>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ─── Dashboard Preview ─── */
const attendanceData = [
  { day: "Mon", present: 94, absent: 6 },
  { day: "Tue", present: 91, absent: 9 },
  { day: "Wed", present: 97, absent: 3 },
  { day: "Thu", present: 89, absent: 11 },
  { day: "Fri", present: 93, absent: 7 },
];
const pieData = [
  { name: "Science",  value: 35, color: CYAN },
  { name: "Commerce", value: 28, color: PURPLE },
  { name: "Arts",     value: 22, color: PINK },
  { name: "Other",    value: 15, color: "#f59e0b" },
];

function DashboardSection() {
  return (
    <section className="py-24" id="dashboard" style={{ background: "#f5f3ff" }}>
      <div className="max-w-7xl mx-auto px-6">
        <FadeUp className="text-center mb-16">
          <span className="inline-block text-xs font-black uppercase tracking-widest px-4 py-1.5 rounded-full mb-4"
            style={{ background: `${PURPLE}18`, color: PURPLE }}>
            Powerful Dashboards
          </span>
          <h2 className="text-4xl font-black text-slate-900 mb-4">Data-driven school management</h2>
          <p className="text-slate-500 max-w-xl mx-auto">Real-time insights across every dimension of your school — at a glance.</p>
        </FadeUp>
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Admin */}
          <FadeUp delay={0}>
            <div className="bg-white rounded-2xl border shadow-sm overflow-hidden h-full" style={{ borderColor: "#ede9fe" }}>
              <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: "#f3f0ff" }}>
                <div>
                  <p className="text-xs text-slate-400 font-semibold">Admin Dashboard</p>
                  <p className="font-black text-slate-900">School Overview</p>
                </div>
                <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: `${PURPLE}18` }}>
                  <Building2 size={14} style={{ color: PURPLE }} />
                </div>
              </div>
              <div className="p-5 space-y-3">
                {[
                  { label: "Total Students", value: "2,847", icon: Users, color: CYAN },
                  { label: "Active Teachers", value: "142",  icon: UserCheck, color: PURPLE },
                  { label: "Fee Collected",   value: "₨4.8M", icon: DollarSign, color: "#10b981" },
                  { label: "Avg Attendance",  value: "93.2%", icon: CheckSquare, color: PINK },
                ].map(({ label, value, icon: Icon, color }) => (
                  <div key={label} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: `${color}08` }}>
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${color}18` }}>
                      <Icon size={14} style={{ color }} />
                    </div>
                    <p className="text-sm text-slate-500 flex-1">{label}</p>
                    <p className="text-sm font-black text-slate-800">{value}</p>
                  </div>
                ))}
              </div>
            </div>
          </FadeUp>
          {/* Attendance chart */}
          <FadeUp delay={0.1}>
            <div className="bg-white rounded-2xl border shadow-sm overflow-hidden h-full" style={{ borderColor: "#ede9fe" }}>
              <div className="px-5 py-4 border-b" style={{ borderColor: "#f3f0ff" }}>
                <p className="text-xs text-slate-400 font-semibold">Weekly Attendance</p>
                <p className="font-black text-slate-900">This Week</p>
              </div>
              <div className="p-5">
                {/* Pure-SVG bar chart — no recharts dependency */}
                <svg viewBox="0 0 260 130" className="w-full" style={{ height: 160 }}>
                  {attendanceData.map((d, i) => {
                    const x = 22 + i * 46;
                    const pH = (d.present / 100) * 105;
                    const aH = (d.absent  / 100) * 105;
                    return (
                      <g key={d.day}>
                        <rect x={x}    y={110 - pH} width={13} height={pH} fill={PURPLE}   rx="3" />
                        <rect x={x+14} y={110 - aH} width={13} height={aH} fill="#ede9fe" rx="3" />
                        <text x={x+13} y={124} textAnchor="middle" fontSize="10" fill="#94a3b8">{d.day}</text>
                      </g>
                    );
                  })}
                </svg>
                <div className="mt-2 flex gap-4 justify-center">
                  {[{ label: "Present", color: PURPLE }, { label: "Absent", color: "#ede9fe" }].map(({ label, color }) => (
                    <div key={label} className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded-sm border" style={{ background: color, borderColor: color === "#ede9fe" ? "#c4b5fd" : color }} />
                      <span className="text-xs text-slate-400">{label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </FadeUp>
          {/* Pie chart */}
          <FadeUp delay={0.2}>
            <div className="bg-white rounded-2xl border shadow-sm overflow-hidden h-full" style={{ borderColor: "#ede9fe" }}>
              <div className="px-5 py-4 border-b" style={{ borderColor: "#f3f0ff" }}>
                <p className="text-xs text-slate-400 font-semibold">Student Distribution</p>
                <p className="font-black text-slate-900">By Stream</p>
              </div>
              <div className="p-5 flex flex-col items-center">
                {/* Pure-CSS conic-gradient donut — no recharts dependency */}
                {(() => {
                  let acc = 0;
                  const stops = pieData.map(d => {
                    const s = `${d.color} ${acc}% ${acc + d.value}%`;
                    acc += d.value;
                    return s;
                  }).join(", ");
                  return (
                    <div style={{ width: 140, height: 140, position: "relative", flexShrink: 0, margin: "10px auto" }}>
                      <div style={{
                        width: "100%", height: "100%", borderRadius: "50%",
                        background: `conic-gradient(${stops})`,
                      }} />
                      <div style={{
                        position: "absolute", top: "24%", left: "24%", right: "24%", bottom: "24%",
                        borderRadius: "50%", background: "white",
                      }} />
                    </div>
                  );
                })()}
                <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1.5">
                  {pieData.map(({ name, color, value }) => (
                    <div key={name} className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
                      <span className="text-xs text-slate-500">{name} · {value}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </FadeUp>
        </div>
      </div>
    </section>
  );
}

/* ─── How It Works ─── */
function HowItWorks() {
  const steps = [
    { n: "01", title: "Sign Up & Configure",   desc: "Create your school account, add your logo, set academic year and fee structure — takes less than 30 minutes.", color: CYAN },
    { n: "02", title: "Import & Onboard",       desc: "Bulk-upload students, staff, and class data. Send welcome invites to parents — they get access instantly.",   color: PURPLE },
    { n: "03", title: "Go Live & Automate",     desc: "Start taking attendance, collecting fees, and generating reports. AI handles the repetitive work for you.",   color: PINK },
  ];
  return (
    <section className="py-24 bg-white" id="about">
      <div className="max-w-7xl mx-auto px-6">
        <FadeUp className="text-center mb-16">
          <span className="inline-block text-xs font-black uppercase tracking-widest px-4 py-1.5 rounded-full mb-4"
            style={{ background: `${PURPLE}18`, color: PURPLE }}>
            Simple Setup
          </span>
          <h2 className="text-4xl font-black text-slate-900 mb-4">Up and running in 3 steps</h2>
          <p className="text-slate-500 max-w-xl mx-auto">No technical expertise needed. Our onboarding team guides you every step of the way.</p>
        </FadeUp>
        <div className="grid md:grid-cols-3 gap-6 relative">
          <div className="hidden md:block absolute top-14 left-[20%] right-[20%] h-px border-t-2 border-dashed" style={{ borderColor: "#ede9fe" }} />
          {steps.map(({ n, title, desc, color }, i) => (
            <FadeUp key={n} delay={i * 0.15}>
              <div className="text-center relative">
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 relative shadow-lg"
                  style={{ background: `linear-gradient(135deg, ${color}22, ${color}44)`, border: `2px solid ${color}40` }}>
                  <span className="text-2xl font-black" style={{ color }}>{n}</span>
                </div>
                <h3 className="text-lg font-black text-slate-900 mb-3">{title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{desc}</p>
              </div>
            </FadeUp>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── Testimonials ─── */
const testimonials = [
  { name: "Dr. Zainab Mirza", role: "Principal, Beacon Grammar School", city: "Lahore", quote: "EdvixPro transformed our entire school administration. The AI circular generator alone saves our staff 3 hours every week.", rating: 5, initials: "ZM", color: CYAN },
  { name: "Muhammad Tariq",   role: "Director, Al-Huda Academy Network", city: "Karachi", quote: "We manage 4 campuses from one dashboard. Fee collection improved by 40% in the first month. The parent portal has dramatically reduced phone calls.", rating: 5, initials: "MT", color: PURPLE },
  { name: "Mrs. Sadia Aslam", role: "Admin Head, City Convent School", city: "Islamabad", quote: "The payroll module is perfect. Salary processing that took 2 days now takes 20 minutes. EdvixPro's support team is always available and incredibly helpful.", rating: 5, initials: "SA", color: PINK },
];

function Testimonials() {
  const cmsT = useCmsSection<any>('testimonials');
  const tBadge    = (cmsT as any).badge    || "Trusted by Schools";
  const tTitle    = (cmsT as any).title    || "Loved by school administrators";
  const tSubtitle = (cmsT as any).subtitle || "Real results from real schools across Pakistan and beyond.";
  const tItems: any[] = (Array.isArray((cmsT as any).items) && (cmsT as any).items.length > 0)
    ? (cmsT as any).items : testimonials;
  return (
    <section className="py-24 relative overflow-hidden" style={{ background: "#f5f3ff" }}>
      <FloatBlob size={300} color={PURPLE} style={{ top: -80, right: -60, opacity: 0.12 }} delay={2} />
      <div className="relative max-w-7xl mx-auto px-6">
        <FadeUp className="text-center mb-16">
          <span className="inline-block text-xs font-black uppercase tracking-widest px-4 py-1.5 rounded-full mb-4"
            style={{ background: `${PURPLE}18`, color: PURPLE }}>
            {tBadge}
          </span>
          <h2 className="text-4xl font-black text-slate-900 mb-4">{tTitle}</h2>
          <p className="text-slate-500 max-w-xl mx-auto">{tSubtitle}</p>
        </FadeUp>
        <div className="grid md:grid-cols-3 gap-6">
          {tItems.map((t: any, i: number) => (
            <FadeUp key={t.name || i} delay={i * 0.12}>
              <div className="bg-white rounded-2xl p-6 border shadow-sm hover:shadow-xl transition-all h-full flex flex-col hover:-translate-y-1"
                style={{ borderColor: `${t.color || PURPLE}22` }}>
                <div className="flex gap-1 mb-4">
                  {Array(t.rating || 5).fill(0).map((_: any, j: number) => (
                    <Star key={j} size={14} className="fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-slate-600 text-sm leading-relaxed flex-1 mb-6">"{t.quote}"</p>
                <div className="flex items-center gap-3 pt-4 border-t" style={{ borderColor: `${t.color || PURPLE}18` }}>
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-black shadow-md"
                    style={{ background: t.color || PURPLE }}>
                    {t.initials}
                  </div>
                  <div>
                    <p className="font-black text-slate-900 text-sm">{t.name}</p>
                    <p className="text-xs text-slate-400">{t.role} · {t.city}</p>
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

/* ─── Blog Preview ─── */
function CmsBlogPreview() {
  const [posts, setPosts] = useState<CmsItem[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    listPublishedContent("post").then(data => { setPosts(data.slice(0, 3)); setLoading(false); });
  }, []);
  if (!loading && posts.length === 0) return null;
  return (
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <FadeUp className="text-center mb-16">
          <span className="inline-block text-xs font-black uppercase tracking-widest px-4 py-1.5 rounded-full mb-4"
            style={{ background: `${PURPLE}18`, color: PURPLE }}>
            From Our Blog
          </span>
          <h2 className="text-4xl font-black text-slate-900 mb-4">Latest insights & updates</h2>
          <p className="text-slate-500 max-w-xl mx-auto">Expert guides, product news, and school management tips from the EdvixPro team.</p>
        </FadeUp>
        {loading ? (
          <div className="grid md:grid-cols-3 gap-6">
            {Array(3).fill(0).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden animate-pulse">
                <div className="aspect-video bg-slate-100" />
                <div className="p-6 space-y-3">
                  <div className="h-4 bg-slate-100 rounded w-3/4" />
                  <div className="h-4 bg-slate-100 rounded w-1/2" />
                  <div className="h-3 bg-slate-100 rounded w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-6">
            {posts.map((post, i) => (
              <FadeUp key={post.id} delay={i * 0.1}>
                <Link href={`/blog/${post.id}`} className="group block bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden h-full hover:-translate-y-1">
                  {post.coverImageUrl ? (
                    <div className="aspect-video overflow-hidden bg-slate-100">
                      <img src={post.coverImageUrl} alt={post.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    </div>
                  ) : (
                    <div className="aspect-video flex items-center justify-center" style={{ background: `${PURPLE}08` }}>
                      <FileText size={36} style={{ color: `${PURPLE}30` }} />
                    </div>
                  )}
                  <div className="p-6">
                    <h3 className="font-black text-slate-900 text-lg leading-snug mb-2 group-hover:text-purple-700 transition-colors line-clamp-2">{post.title}</h3>
                    {post.excerpt && <p className="text-sm text-slate-500 leading-relaxed line-clamp-2 mb-4">{post.excerpt}</p>}
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>{post.author || "EdvixPro Team"}</span>
                      {post.publishedAt && <span>{new Date(post.publishedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>}
                    </div>
                  </div>
                </Link>
              </FadeUp>
            ))}
          </div>
        )}
        <FadeIn className="text-center mt-10">
          <Link href="/blog" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-black border-2 transition-all hover:-translate-y-0.5 hover:bg-purple-50"
            style={{ borderColor: PURPLE, color: PURPLE }}>
            View all articles <ChevronRight size={14} />
          </Link>
        </FadeIn>
      </div>
    </section>
  );
}

/* ─── FAQ ─── */
function CmsFaqSection() {
  const [faqs, setFaqs] = useState<CmsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    listPublishedContent("faq").then(data => { setFaqs(data); setLoading(false); });
  }, []);
  if (!loading && faqs.length === 0) return null;
  return (
    <section className="py-24 bg-white">
      <div className="max-w-3xl mx-auto px-6">
        <FadeUp className="text-center mb-14">
          <span className="inline-block text-xs font-black uppercase tracking-widest px-4 py-1.5 rounded-full mb-4"
            style={{ background: `${PURPLE}18`, color: PURPLE }}>FAQ</span>
          <h2 className="text-4xl font-black text-slate-900 mb-4">Frequently asked questions</h2>
          <p className="text-slate-500 max-w-xl mx-auto">Can't find the answer? <a href="mailto:hello@edvixpro.com" className="underline font-semibold" style={{ color: PURPLE }}>Contact us</a>.</p>
        </FadeUp>
        {loading ? (
          <div className="space-y-3">{Array(5).fill(0).map((_, i) => <div key={i} className="h-14 bg-slate-100 rounded-xl animate-pulse" />)}</div>
        ) : (
          <div className="space-y-3">
            {faqs.map((faq, i) => (
              <FadeUp key={faq.id} delay={i * 0.05}>
                <div className="border rounded-xl overflow-hidden" style={{ borderColor: "#ede9fe" }}>
                  <button className="w-full text-left px-6 py-4 flex items-center justify-between gap-4 hover:bg-purple-50 transition-colors"
                    onClick={() => setOpen(prev => prev === faq.id ? null : faq.id)}>
                    <span className="font-bold text-slate-900 text-sm leading-snug">{faq.title}</span>
                    <ChevronDown size={16} className="shrink-0 transition-transform duration-300 text-slate-400"
                      style={{ transform: open === faq.id ? "rotate(180deg)" : "rotate(0deg)" }} />
                  </button>
                  {open === faq.id && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} transition={{ duration: 0.25 }}>
                      <div className="px-6 pb-5 border-t pt-4" style={{ borderColor: "#f3f0ff" }}>
                        {faq.body
                          ? <div className="text-sm text-slate-600 leading-relaxed prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: faq.body }} />
                          : <p className="text-sm text-slate-600 leading-relaxed">{faq.excerpt}</p>}
                      </div>
                    </motion.div>
                  )}
                </div>
              </FadeUp>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ─── Pricing ─── */
const plans = [
  { name: "Free Forever", price: "FREE",     period: "",        badge: "FREE FOREVER",    badgeColor: "#10b981", dark: false, color: PURPLE,
    ctaLabel: "Start Free Trial",
    desc: "Get started at zero cost — no credit card needed.",
    features: ["Up to 100 students","Single campus","All features unlocked","Biometric attendance","Online fee payment","WhatsApp & SMS alerts","Free school website","Free future updates"] },
  { name: "Starter",      price: "₨ 3,000",  period: "/month",  badge: "3 DAYS FREE TRIAL", badgeColor: "#f97316", dark: true,  color: PURPLE,
    ctaLabel: "Start Free Trial",
    desc: "Perfect for small schools getting started with digital management.",
    features: ["Up to 300 students","Single campus","Free 1,000 WhatsApp msgs","Android & iOS app","Biometric attendance","Online fee payment","Free school website","Free future updates","WhatsApp & call support"] },
  { name: "Growth",       price: "₨ 5,000",  period: "/month",  badge: "3 DAYS FREE TRIAL", badgeColor: "#f97316", dark: true,  color: PURPLE_MID,
    ctaLabel: "Start Free Trial",
    desc: "The complete solution for schools ready to scale further.",
    features: ["Up to 800 students","Multi campus (max 2)","Free 1,000 WhatsApp msgs","Android & iOS app","Biometric attendance","Online fee payment","Free school website","Free future updates","WhatsApp & call support"] },
  { name: "Enterprise",   price: "₨ 10,000", period: "/month",  badge: "3 DAYS FREE TRIAL", badgeColor: "#f97316", dark: false, color: PINK,
    ctaLabel: "Start Free Trial",
    desc: "For large school networks with unlimited scale.",
    features: ["Unlimited students","Multi campus (max 5)","Free 1,000 WhatsApp msgs","Android & iOS app","Biometric attendance","Online fee payment","Free school website","Free future updates","WhatsApp & call support"] },
];

function TrialRegistrationModal({ open, planName, onClose }: {
  open: boolean; planName: string; onClose: () => void;
}) {
  const urlRef = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("ref") ?? "" : "";
  const [form, setForm] = useState({ schoolName: "", contactPerson: "", email: "", phone: "", city: "", referralCode: urlRef });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const reset = () => { setForm({ schoolName: "", contactPerson: "", email: "", phone: "", city: "", referralCode: urlRef }); setSuccess(false); setError(""); onClose(); };

  useEffect(() => { if (!open) setTimeout(() => { setSuccess(false); setError(""); }, 300); }, [open]);
  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true); setError("");
    try {
      const res = await fetch("/api/trial-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, planName }),
      });
      const data = await res.json();
      if (data.ok) setSuccess(true);
      else setError(data.error || "Something went wrong. Please try again.");
    } catch { setError("Network error. Please try again."); }
    finally { setSubmitting(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
      onClick={e => { if (e.target === e.currentTarget) reset(); }}>
      <div className="relative w-full max-w-md rounded-2xl overflow-hidden shadow-2xl bg-white">
        <div style={{ background: `linear-gradient(135deg, ${PURPLE_DARK}, ${PURPLE})` }} className="px-6 pt-6 pb-5">
          <button onClick={reset} className="absolute top-4 right-4 text-white/70 hover:text-white transition-colors"><X size={20} /></button>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "rgba(255,255,255,0.15)" }}>
              <School size={18} className="text-white" />
            </div>
            <div>
              <h2 className="text-white font-bold text-lg leading-tight">Start Your Free Trial</h2>
              <p className="text-white/65 text-xs">No credit card required</p>
            </div>
          </div>
          {planName && (
            <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider"
              style={{ background: "rgba(255,255,255,0.2)", color: "white" }}>
              {planName} Plan
            </span>
          )}
        </div>
        <div className="px-6 py-5">
          {success ? (
            <div className="text-center py-4">
              <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: "#dcfce7" }}>
                <CheckCircle size={28} className="text-emerald-600" />
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-2">Request Submitted!</h3>
              <p className="text-sm text-slate-500 mb-5">Our team will review your request and contact you within 24 hours to set up your trial.</p>
              <button onClick={reset} className="px-6 py-2.5 rounded-xl text-sm font-bold text-white"
                style={{ background: `linear-gradient(90deg, ${PURPLE}, ${PURPLE_MID})` }}>Close</button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">School Name *</label>
                  <input required type="text" value={form.schoolName}
                    onChange={e => setForm(f => ({ ...f, schoolName: e.target.value }))}
                    placeholder="e.g. Sunrise Academy"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 transition-all" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Contact Person *</label>
                  <input required type="text" value={form.contactPerson}
                    onChange={e => setForm(f => ({ ...f, contactPerson: e.target.value }))}
                    placeholder="Your full name"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 transition-all" />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Email Address *</label>
                <input required type="email" value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  placeholder="your@email.com"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 transition-all" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Phone Number *</label>
                  <input required type="tel" value={form.phone}
                    onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                    placeholder="+92 300 0000000"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 transition-all" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">City</label>
                  <input type="text" value={form.city}
                    onChange={e => setForm(f => ({ ...f, city: e.target.value }))}
                    placeholder="e.g. Karachi"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 transition-all" />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Referral Code <span className="font-normal text-slate-400">(optional)</span></label>
                <input type="text" value={form.referralCode}
                  onChange={e => setForm(f => ({ ...f, referralCode: e.target.value.toUpperCase() }))}
                  placeholder="e.g. JOHN-ABC1"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 transition-all font-mono tracking-wider" />
              </div>
              {error && <p className="text-xs text-red-500 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
              <button type="submit" disabled={submitting}
                className="w-full py-3 rounded-xl text-sm font-black text-white mt-1 disabled:opacity-60 transition-all hover:brightness-110"
                style={{ background: `linear-gradient(90deg, ${PURPLE}, ${PURPLE_MID})` }}>
                {submitting ? "Submitting…" : "Request Free Trial"}
              </button>
              <p className="text-center text-[11px] text-slate-400">By submitting, you agree to our Terms of Service. We'll contact you within 24 hours.</p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function PricingCard({ plan, index, hovered, onEnter, onLeave, onStart }: {
  plan: any; index: number; hovered: boolean;
  onEnter: () => void; onLeave: () => void; onStart: () => void;
}) {
  const {
    name, price, period, desc, color = PURPLE, features: planFeat,
    badge = "3 DAYS FREE TRIAL",
    badgeColor = "#f97316",
    dark = false,
    ctaLabel = "Start Free Trial",
  } = plan;
  const isHovDark  = dark ? hovered : false;
  const isHovLight = !dark ? hovered : false;

  const cardBg = dark
    ? (hovered ? `linear-gradient(160deg, ${PURPLE_MID}ee, ${PURPLE_DARK}ee)` : `linear-gradient(160deg, ${color}, ${PURPLE_DARK})`)
    : (hovered ? `linear-gradient(160deg, ${PURPLE}, ${PURPLE_DARK})` : "white");

  const textColor  = dark || isHovLight ? "white" : "inherit";
  const subColor   = dark || isHovLight ? "rgba(255,255,255,0.65)" : "#64748b";
  const checkColor = dark || isHovLight ? "rgba(255,255,255,0.85)" : color;

  return (
    <FadeUp delay={index * 0.1} className="w-72">
      <div
        className="rounded-2xl overflow-hidden h-full flex flex-col cursor-pointer"
        style={{
          background: cardBg,
          boxShadow: hovered ? "0 24px 60px rgba(0,0,0,0.22)" : "0 2px 16px rgba(0,0,0,0.07)",
          border: `2px solid ${dark ? "transparent" : (hovered ? color : "#ede9fe")}`,
          transform: hovered ? "translateY(-6px)" : "translateY(0)",
          transition: "all 0.28s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        onMouseEnter={onEnter}
        onMouseLeave={onLeave}
      >
        {/* Badge */}
        <div className="py-2.5 text-center text-[11px] font-black tracking-widest uppercase rounded-t-xl"
          style={{ background: badgeColor, color: "white" }}>
          {badge}
        </div>

        <div className="p-6 flex flex-col flex-1">
          {/* Price */}
          <div className="mb-5">
            <p className="text-sm font-bold mb-1" style={{ color: subColor }}>{name}</p>
            <div className="flex items-end gap-1">
              <span className="text-4xl font-black" style={{ color: dark || isHovLight ? "white" : color }}>{price}</span>
              {period && <span className="text-sm pb-1.5" style={{ color: subColor }}>{period}</span>}
            </div>
            <p className="text-xs mt-1" style={{ color: subColor }}>{desc}</p>
          </div>

          {/* Feature list */}
          <ul className="space-y-2 mb-6 flex-1">
            {(planFeat || []).map((f: string) => (
              <li key={f} className="flex items-start gap-2 text-xs" style={{ color: subColor }}>
                <CheckCircle size={13} className="mt-0.5 shrink-0" style={{ color: checkColor }} />
                {f}
              </li>
            ))}
          </ul>

          {/* CTA */}
          <button
            onClick={onStart}
            className="w-full text-center py-3 rounded-xl text-sm font-black transition-all hover:brightness-105 hover:-translate-y-0.5"
            style={{
              background: dark || isHovLight
                ? "linear-gradient(90deg, #f97316, #fb923c)"
                : `${color}18`,
              color: dark || isHovLight ? "white" : color,
              boxShadow: dark || isHovLight ? "0 4px 18px rgba(249,115,22,0.35)" : "none",
            }}>
            {ctaLabel}
          </button>
        </div>
      </div>
    </FadeUp>
  );
}

function Pricing() {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [trialDays, setTrialDays] = useState<number | null>(null);
  const [trialModal, setTrialModal] = useState<{ open: boolean; planName: string }>({ open: false, planName: "" });
  const cmsP = useCmsSection<any>('pricing');
  const pTitle    = (cmsP as any).title    || "Plans for every school";
  const pSubtitle = (cmsP as any).subtitle || "No hidden fees. Start free, scale as you grow.";
  const cmsFoonote = (cmsP as any).footnote as string | undefined;
  const pFootnote = trialDays !== null
    ? (cmsFoonote ? cmsFoonote.replace(/(\{trial\}|\d+)-day free trial/i, `${trialDays}-day free trial`) : `All plans include a ${trialDays}-day free trial · No credit card required · Cancel anytime`)
    : (cmsFoonote || "All plans include a 30-day free trial · No credit card required · Cancel anytime");
  const pPlans: any[] = (Array.isArray((cmsP as any).plans) && (cmsP as any).plans.length > 0) ? (cmsP as any).plans : plans;

  useEffect(() => {
    fetch(`/api/platform/settings`)
      .then(r => r.json())
      .then((data: Record<string, string>) => {
        const days = parseInt(data.free_trial_days ?? "30", 10);
        if (!isNaN(days) && days > 0) setTrialDays(days);
      })
      .catch(() => setTrialDays(30));
  }, []);

  const trialBadge = trialDays ? `${trialDays} DAYS FREE TRIAL` : "FREE TRIAL";
  return (
    <>
    <TrialRegistrationModal
      open={trialModal.open}
      planName={trialModal.planName}
      onClose={() => setTrialModal(m => ({ ...m, open: false }))}
    />
    <section className="py-24" id="pricing" style={{ background: "#f5f3ff" }}>
      <div className="max-w-7xl mx-auto px-6">
        <FadeUp className="text-center mb-16">
          <span className="inline-block text-xs font-black uppercase tracking-widest px-4 py-1.5 rounded-full mb-4"
            style={{ background: `${PURPLE}18`, color: PURPLE }}>
            Simple Pricing
          </span>
          <h2 className="text-4xl font-black text-slate-900 mb-4">{pTitle}</h2>
          <p className="text-slate-500 max-w-xl mx-auto">{pSubtitle}</p>
        </FadeUp>
        <div className="flex flex-wrap justify-center gap-6">
          {pPlans.map((plan: any, i: number) => {
            const enriched = {
              ...plan,
              badge: plan.badge === "FREE FOREVER" ? plan.badge : trialBadge,
            };
            return (
              <PricingCard
                key={plan.name || i}
                plan={enriched}
                index={i}
                hovered={hoveredIdx === i}
                onEnter={() => setHoveredIdx(i)}
                onLeave={() => setHoveredIdx(null)}
                onStart={() => setTrialModal({ open: true, planName: plan.name || "" })}
              />
            );
          })}
        </div>
        <FadeIn className="mt-10 text-center">
          <p className="text-sm text-slate-400">{pFootnote}</p>
        </FadeIn>
      </div>
    </section>
    </>
  );
}

/* ─── Final CTA ─── */
function FinalCTA() {
  const cmsCta = useCmsSection<any>('final_cta');
  const [trialDays, setTrialDays] = useState<number | null>(null);
  useEffect(() => {
    fetch("/api/platform/settings")
      .then(r => r.ok ? r.json() : Promise.reject())
      .then((d: Record<string, string>) => { const n = parseInt(d.free_trial_days ?? "30", 10); if (!isNaN(n) && n > 0) setTrialDays(n); })
      .catch(() => setTrialDays(30));
  }, []);
  const ctaBadge        = (cmsCta as any).badge           || "Get started in under 24 hours";
  const ctaTitle        = (cmsCta as any).headline        || "Ready to Digitize\nYour School?";
  const ctaSubtitle     = (cmsCta as any).subheadline     || "Join 5,000+ schools that have already made the switch to EdvixPro. Your students, staff, and parents will thank you.";
  const ctaPrimaryText  = (cmsCta as any).ctaPrimaryText  || "Get Started Free";
  const ctaSecondaryText= (cmsCta as any).ctaSecondaryText|| "Book a Demo";
  const ctaSecondaryUrl = (cmsCta as any).ctaSecondaryUrl || "#";
  const rawFootnote     = (cmsCta as any).footerNote      || "No credit card required · 30-day free trial · Cancel anytime";
  const ctaFootnote     = trialDays !== null
    ? rawFootnote.replace(/(\{trial\}|\d+)-day free trial/i, `${trialDays}-day free trial`)
    : rawFootnote;

  return (
    <section className="py-24 relative overflow-hidden"
      style={{ background: `linear-gradient(135deg, ${PURPLE_DARK} 0%, ${PURPLE} 55%, ${PURPLE_MID} 100%)` }}>
      <FloatBlob size={400} color="#a855f7" style={{ top: -80,  left: -80,  opacity: 0.3 }} delay={0} />
      <FloatBlob size={350} color={CYAN}    style={{ bottom: -60, right: -60, opacity: 0.25 }} delay={2.5} />
      <FloatBlob size={250} color={PINK}    style={{ top: "30%", right: "20%", opacity: 0.2 }} delay={4} />
      <PurpleBlob style={{ top: "20%", right: "12%" }} />
      <div className="absolute inset-0 opacity-[0.06]">
        <svg className="w-full h-full">
          <defs><pattern id="ctadots" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="14" cy="14" r="1.2" fill="white" /></pattern></defs>
          <rect width="100%" height="100%" fill="url(#ctadots)" />
        </svg>
      </div>
      <div className="relative max-w-3xl mx-auto px-6 text-center">
        <FadeUp>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold mb-6 border"
            style={{ background: "rgba(255,255,255,0.1)", borderColor: "rgba(255,255,255,0.25)", color: "white" }}>
            <Clock size={12} /> {ctaBadge}
          </div>
          <h2 className="text-4xl sm:text-5xl font-black text-white mb-6 leading-tight">
            {ctaTitle.split('\n').map((line: string, i: number) => i === 0 ? line : <span key={i}><br /><span style={{ color: CYAN }}>{line}</span></span>)}
          </h2>
          <p className="text-white/60 text-lg mb-10 max-w-lg mx-auto leading-relaxed">{ctaSubtitle}</p>
          <div className="flex flex-wrap gap-4 justify-center">
            <a href="#pricing"
              onClick={e => { e.preventDefault(); document.querySelector("#pricing")?.scrollIntoView({ behavior: "smooth" }); }}
              className="inline-flex items-center gap-2 px-8 py-4 rounded-xl text-white font-black shadow-lg hover:shadow-xl hover:-translate-y-1 hover:brightness-110 transition-all text-sm"
              style={{ background: CYAN }}>
              {ctaPrimaryText} <ArrowRight size={16} />
            </a>
            <a href={ctaSecondaryUrl}
              className="inline-flex items-center gap-2 px-8 py-4 rounded-xl text-white font-bold border-2 border-white/30 hover:border-white hover:bg-white/10 transition-all text-sm">
              <Play size={15} className="fill-white" /> {ctaSecondaryText}
            </a>
          </div>
          <p className="mt-6 text-sm text-white/35">{ctaFootnote}</p>
        </FadeUp>
      </div>
    </section>
  );
}

const DEFAULT_FOOTER_FEATURES = [
  { label: "Student Management", url: "#feature-student-management" },
  { label: "Fee & Accounting",   url: "#feature-fee-accounting" },
  { label: "HR & Payroll",       url: "#feature-hr-payroll" },
  { label: "Examination System", url: "#feature-examination-system" },
  { label: "AI Integration",     url: "#feature-ai-integration-module" },
  { label: "Affiliate Marketing",url: "#feature-affiliate-marketing" },
];
const DEFAULT_FOOTER_COMPANY = [
  { label: "About EdvixPro",    url: "/about" },
  { label: "Contact Us",        url: "/contact" },
  { label: "Careers",           url: "/careers" },
  { label: "Press Kit",         url: "#" },
  { label: "Partners",          url: "/partner" },
  { label: "Affiliate Program", url: "/partner" },
  { label: "Blog & Updates",    url: "/blog" },
  { label: "Owner Login",       url: "/owner-login" },
];

/* ─── Footer ─── */
function Footer() {
  const cms = useContext(CmsCtx);
  const branding = (cms.branding ?? {}) as Record<string, any>;
  const featuresLinks: { label: string; url: string }[] = branding.footerFeaturesLinks ?? DEFAULT_FOOTER_FEATURES;
  const companyLinks:  { label: string; url: string }[] = branding.footerCompanyLinks  ?? DEFAULT_FOOTER_COMPANY;
  const tagline  = branding.footerTagline  || "AI-powered School ERP trusted by 5,000+ institutions. Making school management smarter, faster, and simpler.";
  const email    = branding.footerEmail    || "hello@edvixpro.com";
  const phone    = branding.footerPhone    || "+92 300 1234567";
  const address  = branding.footerAddress  || "Lahore, Pakistan";
  const fbUrl    = branding.socialFacebook  || "#";
  const twUrl    = branding.socialTwitter   || "#";
  const liUrl    = branding.socialLinkedin  || "#";
  const igUrl    = branding.socialInstagram || "#";

  return (
    <footer className="pt-16 pb-8" style={{ background: "#0f0720" }}>
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-10 mb-12">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: `${PURPLE}55` }}>
                <School size={16} className="text-white" />
              </div>
              <span className="font-black text-lg tracking-wider text-white uppercase">EdvixPro</span>
            </div>
            <p className="text-sm text-white/40 leading-relaxed mb-5">{tagline}</p>
            <div className="flex gap-3">
              {([
                [Twitter,   twUrl],
                [Facebook,  fbUrl],
                [Linkedin,  liUrl],
                [Instagram, igUrl],
              ] as [any, string][]).filter(([, href]) => href && href !== "#").map(([Icon, href], i) => (
                <a key={i} href={href} target="_blank" rel="noopener noreferrer"
                  className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors hover:brightness-125"
                  style={{ background: `${PURPLE}55` }}>
                  <Icon size={14} className="text-white/70" />
                </a>
              ))}
            </div>
          </div>
          <div>
            <h4 className="font-black text-sm mb-4 text-white">Features</h4>
            <ul className="space-y-2.5">
              {featuresLinks.map((l, i) => (
                <li key={i}>
                  {l.url.startsWith("http") || l.url.startsWith("#")
                    ? <a href={l.url} target={l.url.startsWith("http") ? "_blank" : undefined} rel={l.url.startsWith("http") ? "noopener noreferrer" : undefined} className="text-sm text-white/40 hover:text-white transition-colors">{l.label}</a>
                    : <Link href={l.url} className="text-sm text-white/40 hover:text-white transition-colors">{l.label}</Link>
                  }
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-black text-sm mb-4 text-white">Company</h4>
            <ul className="space-y-2.5">
              {companyLinks.map((l, i) => (
                <li key={i}>
                  {l.url.startsWith("http") || l.url.startsWith("#")
                    ? <a href={l.url} target={l.url.startsWith("http") ? "_blank" : undefined} rel={l.url.startsWith("http") ? "noopener noreferrer" : undefined} className="text-sm text-white/40 hover:text-white transition-colors">{l.label}</a>
                    : <Link href={l.url} className="text-sm text-white/40 hover:text-white transition-colors">{l.label}</Link>
                  }
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-black text-sm mb-4 text-white">Contact</h4>
            <ul className="space-y-3">
              {[
                { icon: Phone,  text: phone },
                { icon: Mail,   text: email },
                { icon: MapPin, text: address },
              ].map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-2 text-sm text-white/40">
                  <Icon size={13} className="text-white/25 shrink-0" /> {text}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="border-t pt-6 flex flex-col sm:flex-row items-center justify-between gap-3" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
          <p className="text-xs text-white/25">&copy; {new Date().getFullYear()} EdvixPro. All rights reserved.</p>
          <div className="flex gap-5">
            <Link href="/privacy" className="text-xs text-white/25 hover:text-white transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="text-xs text-white/25 hover:text-white transition-colors">Terms of Service</Link>
            <Link href="/terms" className="text-xs text-white/25 hover:text-white transition-colors">Cookie Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ─── Main Page ─── */
export default function LandingPage() {
  const [cmsSettings, setCmsSettings] = useState<CmsSettings>({});
  useEffect(() => {
    getCmsPageSettings().then(data => { if (data) setCmsSettings(data as CmsSettings); });
  }, []);
  return (
    <CmsCtx.Provider value={cmsSettings}>
      <div className="min-h-screen">
        <Navbar />
        <Hero />
        <TrustStrip />
        <StatsBanner />
        <PainSection />
        <Features />
        <PartnerTeaser />
        <Portals />
        <DashboardSection />
        <HowItWorks />
        <Testimonials />
        <CmsBlogPreview />
        <Pricing />
        <CmsFaqSection />
        <FinalCTA />
        <Footer />
      </div>
    </CmsCtx.Provider>
  );
}
