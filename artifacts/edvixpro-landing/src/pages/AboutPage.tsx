import { useRef, useEffect, useState } from "react";
import { Link } from "wouter";
import { motion, useInView } from "framer-motion";
import {
  School, Users, Shield, Zap, Globe, BarChart2, Cpu, Smartphone,
  CheckCircle, ArrowRight, Sparkles, Building2, Target, Heart,
  BookOpen, DollarSign, Clock, MessageSquare, BrainCircuit,
  Layers, Star, ChevronRight,
} from "lucide-react";
import { getCmsPageSettings } from "@/lib/cms";

const PURPLE      = "#5b21b6";
const PURPLE_DARK = "#3b0764";
const PURPLE_MID  = "#7c3aed";
const CYAN        = "#06b6d4";
const PINK        = "#db2777";

/* ─── CMS defaults ─── */
const DEFAULTS = {
  heroBadge:      "About EdvixPro",
  heroHeadline:   "Empowering Schools Through Smart Digital Management",
  heroSub:        "A modern, cloud-based School ERP designed to simplify every aspect of school administration — from admissions to analytics — in one secure, easy-to-use platform.",
  stat1Value: "5,000+", stat1Label: "Schools Trusted",
  stat2Value: "1M+",    stat2Label: "Students Managed",
  stat3Value: "31+",    stat3Label: "Core Modules",
  stat4Value: "99.9%",  stat4Label: "Uptime SLA",
  whoHeadline:    "Built for Schools, Built to Last",
  whoPara1:       "EdvixPro is a modern, cloud-based School ERP & Management System designed to simplify every aspect of school administration. From admissions and attendance to examinations, fee management, HR, transport, communication, and analytics — everything in one secure platform.",
  whoPara2:       "Built with schools in mind, EdvixPro helps educational institutions reduce paperwork, automate daily operations, improve communication, and make data-driven decisions.",
  whoPara3:       "Whether you manage a single campus or a large multi-campus network, EdvixPro provides the flexibility and scalability to support your growth.",
  visionText:     "To become one of the most trusted and innovative School ERP solutions, transforming educational institutions through intelligent technology, automation, and data-driven management.",
  mission1:       "Simplify school administration through automation",
  mission2:       "Reduce manual work and paperwork",
  mission3:       "Improve communication between schools, teachers, parents, and students",
  mission4:       "Provide secure, reliable, and scalable cloud solutions",
  mission5:       "Help schools make informed decisions using real-time data",
  mission6:       "Continuously innovate with AI-powered technologies",
  commitmentPara: "At EdvixPro, we are committed to delivering a reliable, secure, and continuously evolving platform that meets the changing needs of educational institutions. We believe technology should simplify school management, strengthen communication, and allow educators to focus on what matters most: delivering quality education.",
  commitmentPara2:"We provide continuous updates, dedicated support, and innovative solutions that help institutions grow with confidence.",
  ctaHeadline:    "Ready to Transform Your School?",
  ctaSub:         "Join 5,000+ schools already running smarter with EdvixPro. Start your free trial today.",
};

type CmsData = typeof DEFAULTS;

function useCmsAbout(): CmsData {
  const [data, setData] = useState<CmsData>(DEFAULTS);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    getCmsPageSettings().then(settings => {
      const raw = (settings as Record<string, unknown>)["page_about"];
      if (raw && typeof raw === "object") {
        setData({ ...DEFAULTS, ...(raw as Partial<CmsData>) });
      }
    }).catch(() => {});
  }, []);
  return data;
}

/* ─── Animation helpers ─── */
function FadeUp({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-50px" });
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

function FloatBlob({ size, color, style, delay = 0 }: { size: number; color: string; style?: React.CSSProperties; delay?: number }) {
  return (
    <motion.div className="absolute pointer-events-none rounded-full"
      style={{ width: size, height: size, background: color, filter: "blur(80px)", opacity: 0.5, ...style }}
      animate={{ y: [0, -20, 0], scale: [1, 1.06, 1] }}
      transition={{ duration: 8 + delay, repeat: Infinity, ease: "easeInOut", delay }} />
  );
}

/* ─── Navbar ─── */
function Navbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b"
      style={{ background: "rgba(15,7,32,0.92)", backdropFilter: "blur(18px)", borderColor: "rgba(255,255,255,0.07)" }}>
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${PURPLE}55` }}>
            <School size={15} className="text-white" />
          </div>
          <span className="font-black text-base tracking-wider text-white uppercase">EdvixPro</span>
        </Link>
        <div className="flex items-center gap-6">
          <Link href="/"        className="text-sm text-white/60 hover:text-white transition-colors hidden sm:block">Home</Link>
          <Link href="/blog"    className="text-sm text-white/60 hover:text-white transition-colors hidden sm:block">Blog</Link>
          <Link href="/partner" className="text-sm text-white/60 hover:text-white transition-colors hidden sm:block">Partner</Link>
          <Link href="/contact" className="text-sm text-white/60 hover:text-white transition-colors hidden sm:block">Contact</Link>
          <a href={`${import.meta.env.BASE_URL}#pricing`}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-white transition-all hover:brightness-110"
            style={{ background: `linear-gradient(135deg, ${PURPLE_MID}, ${PURPLE})` }}>
            Get Started Free
          </a>
        </div>
      </div>
    </nav>
  );
}

/* ─── Hero ─── */
function Hero({ cms }: { cms: CmsData }) {
  const stats = [
    { value: cms.stat1Value, label: cms.stat1Label },
    { value: cms.stat2Value, label: cms.stat2Label },
    { value: cms.stat3Value, label: cms.stat3Label },
    { value: cms.stat4Value, label: cms.stat4Label },
  ];
  return (
    <section className="relative min-h-[70vh] flex items-center pt-16 overflow-hidden"
      style={{ background: `linear-gradient(135deg, #0f0720 0%, #1e0b3a 55%, #0f1940 100%)` }}>
      <FloatBlob size={600} color={`radial-gradient(circle, ${PURPLE_MID}60 0%, transparent 70%)`} style={{ left: -150, top: -120 }} />
      <FloatBlob size={500} color={`radial-gradient(circle, ${CYAN}35 0%, transparent 70%)`}       style={{ right: -100, bottom: -80 }} delay={3} />
      <FloatBlob size={300} color={`radial-gradient(circle, ${PINK}25 0%, transparent 70%)`}       style={{ left: "40%", top: "20%" }} delay={6} />
      <div className="absolute inset-0 pointer-events-none" style={{ opacity: 0.04,
        backgroundImage: "linear-gradient(rgba(255,255,255,0.7) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.7) 1px,transparent 1px)",
        backgroundSize: "60px 60px" }} />

      <div className="relative z-10 max-w-5xl mx-auto px-6 text-center py-24">
        <FadeUp>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold mb-8 border"
            style={{ background: `${PURPLE_MID}20`, borderColor: `${PURPLE_MID}40`, color: "#c4b5fd" }}>
            <Sparkles size={12} /> {cms.heroBadge}
          </div>
        </FadeUp>
        <FadeUp delay={0.08}>
          <h1 className="text-5xl md:text-6xl lg:text-7xl font-black text-white leading-tight mb-6">
            <span className="bg-clip-text text-transparent"
              style={{ backgroundImage: `linear-gradient(135deg, #fff 0%, #a78bfa 50%, ${CYAN} 100%)` }}>
              {cms.heroHeadline}
            </span>
          </h1>
        </FadeUp>
        <FadeUp delay={0.16}>
          <p className="text-lg md:text-xl text-white/55 max-w-2xl mx-auto leading-relaxed">
            {cms.heroSub}
          </p>
        </FadeUp>
        <FadeUp delay={0.24}>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-10">
            <a href={`${import.meta.env.BASE_URL}#pricing`}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl text-sm font-bold text-white transition-all hover:brightness-110 hover:scale-105"
              style={{ background: `linear-gradient(135deg, ${PURPLE_MID}, ${PURPLE})`, boxShadow: `0 0 32px ${PURPLE_MID}55` }}>
              Get Started Free <ArrowRight size={16} />
            </a>
            <Link href="/contact"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl text-sm font-semibold text-white/80 border transition-all hover:text-white hover:bg-white/5"
              style={{ borderColor: "rgba(255,255,255,0.15)" }}>
              Contact Us <ChevronRight size={16} />
            </Link>
          </div>
        </FadeUp>

        <FadeIn delay={0.35}>
          <div className="flex flex-wrap items-center justify-center gap-10 mt-16 pt-10 border-t"
            style={{ borderColor: "rgba(255,255,255,0.07)" }}>
            {stats.map(({ value, label }) => (
              <div key={label} className="text-center">
                <div className="text-2xl md:text-3xl font-black mb-0.5"
                  style={{ backgroundImage: `linear-gradient(135deg, #fff, #c4b5fd)`, backgroundClip: "text", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                  {value}
                </div>
                <div className="text-xs text-white/40 font-medium uppercase tracking-wider">{label}</div>
              </div>
            ))}
          </div>
        </FadeIn>
      </div>
    </section>
  );
}

/* ─── Who We Are ─── */
function WhoWeAre({ cms }: { cms: CmsData }) {
  return (
    <section className="py-24 px-6" style={{ background: "#0a051e" }}>
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <FadeUp>
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-6 border"
                style={{ background: `${CYAN}15`, borderColor: `${CYAN}35`, color: CYAN }}>
                <BookOpen size={12} /> Who We Are
              </div>
              <h2 className="text-3xl md:text-4xl font-black text-white mb-6 leading-tight">
                <span className="bg-clip-text text-transparent"
                  style={{ backgroundImage: `linear-gradient(135deg, #fff, #a78bfa, ${CYAN})` }}>
                  {cms.whoHeadline}
                </span>
              </h2>
              {[cms.whoPara1, cms.whoPara2, cms.whoPara3].filter(Boolean).map((p, i) => (
                <p key={i} className="text-white/55 leading-relaxed mb-5 text-base">{p}</p>
              ))}
            </div>
          </FadeUp>

          <FadeUp delay={0.15}>
            <div className="relative">
              <div className="absolute inset-0 rounded-3xl" style={{ background: `radial-gradient(circle at 50% 50%, ${PURPLE_MID}25 0%, transparent 70%)` }} />
              <div className="relative grid grid-cols-2 gap-4 p-2">
                {[
                  { icon: Building2, label: "Multi-Campus",       desc: "Manage all branches from one dashboard", color: PURPLE_MID },
                  { icon: Shield,    label: "Enterprise Security", desc: "End-to-end encrypted, automated backups", color: CYAN },
                  { icon: Cpu,       label: "AI-Powered",         desc: "Smart automation and intelligent insights", color: PINK },
                  { icon: Smartphone,label: "Mobile-First",       desc: "Native apps for parents, students & staff", color: "#f59e0b" },
                ].map(({ icon: Icon, label, desc, color }) => (
                  <motion.div key={label}
                    className="rounded-2xl p-5 border"
                    style={{ background: "rgba(255,255,255,0.04)", borderColor: "rgba(255,255,255,0.08)" }}
                    whileHover={{ y: -4, borderColor: `${color}50` }}
                    transition={{ duration: 0.25 }}>
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{ background: `${color}22` }}>
                      <Icon size={18} style={{ color }} />
                    </div>
                    <p className="text-sm font-bold text-white mb-1">{label}</p>
                    <p className="text-xs text-white/40 leading-relaxed">{desc}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          </FadeUp>
        </div>
      </div>
    </section>
  );
}

/* ─── Vision & Mission ─── */
function VisionMission({ cms }: { cms: CmsData }) {
  const missionPoints = [cms.mission1, cms.mission2, cms.mission3, cms.mission4, cms.mission5, cms.mission6].filter(Boolean);
  return (
    <section className="py-24 px-6 relative overflow-hidden"
      style={{ background: `linear-gradient(135deg, #0f0720 0%, #12072e 100%)` }}>
      <FloatBlob size={500} color={`radial-gradient(circle, ${PURPLE_MID}30 0%, transparent 70%)`} style={{ right: -100, top: -100 }} delay={2} />

      <div className="max-w-6xl mx-auto relative z-10">
        <FadeUp className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-4 border"
            style={{ background: `${PURPLE_MID}20`, borderColor: `${PURPLE_MID}40`, color: "#c4b5fd" }}>
            <Target size={12} /> Our Purpose
          </div>
          <h2 className="text-3xl md:text-4xl font-black text-white">Vision &amp; Mission</h2>
        </FadeUp>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <FadeUp delay={0.1}>
            <div className="rounded-2xl p-8 h-full border relative overflow-hidden"
              style={{ background: "rgba(124,58,237,0.08)", borderColor: "rgba(124,58,237,0.25)" }}>
              <div className="absolute top-0 right-0 w-40 h-40 rounded-full pointer-events-none"
                style={{ background: `radial-gradient(circle, ${PURPLE_MID}25 0%, transparent 70%)`, transform: "translate(30%, -30%)" }} />
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-5 relative"
                style={{ background: `${PURPLE_MID}30` }}>
                <Star size={22} style={{ color: "#c4b5fd" }} />
              </div>
              <h3 className="text-xl font-black text-white mb-4">Our Vision</h3>
              <p className="text-white/60 leading-relaxed text-base">{cms.visionText}</p>
            </div>
          </FadeUp>

          <FadeUp delay={0.2}>
            <div className="rounded-2xl p-8 h-full border relative overflow-hidden"
              style={{ background: "rgba(6,182,212,0.06)", borderColor: "rgba(6,182,212,0.2)" }}>
              <div className="absolute top-0 right-0 w-40 h-40 rounded-full pointer-events-none"
                style={{ background: `radial-gradient(circle, ${CYAN}20 0%, transparent 70%)`, transform: "translate(30%, -30%)" }} />
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-5"
                style={{ background: `${CYAN}20` }}>
                <Target size={22} style={{ color: CYAN }} />
              </div>
              <h3 className="text-xl font-black text-white mb-5">Our Mission</h3>
              <ul className="space-y-3">
                {missionPoints.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-white/60">
                    <CheckCircle size={15} className="shrink-0 mt-0.5" style={{ color: CYAN }} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </FadeUp>
        </div>
      </div>
    </section>
  );
}

/* ─── Why Choose EdvixPro (static — design only) ─── */
const WHY_FEATURES = [
  { icon: Layers,      title: "Complete School Management",  desc: "Manage every department from a single dashboard with role-based access for admins, teachers, parents, and students.", color: PURPLE_MID },
  { icon: Shield,      title: "Cloud-Based & Secure",        desc: "Access your school anytime, anywhere with enterprise-grade security, encrypted data, and automated backups.", color: CYAN },
  { icon: Building2,   title: "Multi-Campus Management",     desc: "Manage multiple branches from one centralized platform while maintaining separate data for each campus.", color: "#f59e0b" },
  { icon: Zap,         title: "Smart Automation",            desc: "Automate admissions, attendance, fee collection, payroll, examinations, transport, notifications, and more.", color: PINK },
  { icon: BarChart2,   title: "Real-Time Analytics",         desc: "Monitor school performance through live dashboards, reports, and actionable insights at a glance.", color: "#10b981" },
  { icon: Users,       title: "Parent & Student Portal",     desc: "Provide instant access to attendance, results, homework, fee records, timetables, and communication.", color: "#6366f1" },
  { icon: BookOpen,    title: "Teacher Portal",              desc: "Simplify attendance, lesson planning, homework, examinations, grading, and classroom management.", color: "#f97316" },
  { icon: DollarSign,  title: "HR & Payroll",                desc: "Manage employees, salaries, leaves, attendance, performance, and payroll from one integrated system.", color: "#a3e635" },
  { icon: BrainCircuit,title: "AI-Ready Platform",           desc: "Supports AI-powered facial recognition attendance, intelligent reporting, automated alerts, and future AI integrations.", color: "#c084fc" },
  { icon: Globe,       title: "Scalable SaaS Architecture",  desc: "Perfect for individual schools, school chains, academies, colleges, and educational organizations.", color: CYAN },
];

function WhyChoose() {
  return (
    <section className="py-24 px-6" style={{ background: "#0a051e" }}>
      <div className="max-w-6xl mx-auto">
        <FadeUp className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-4 border"
            style={{ background: `${PURPLE_MID}20`, borderColor: `${PURPLE_MID}40`, color: "#c4b5fd" }}>
            <Star size={12} /> Why EdvixPro
          </div>
          <h2 className="text-3xl md:text-4xl font-black text-white mb-4">
            Why Choose{" "}
            <span className="bg-clip-text text-transparent"
              style={{ backgroundImage: `linear-gradient(135deg, #a78bfa, ${CYAN})` }}>
              EdvixPro?
            </span>
          </h2>
          <p className="text-white/45 max-w-xl mx-auto text-base">
            Everything a modern school needs — in one powerful, beautifully designed platform.
          </p>
        </FadeUp>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
          {WHY_FEATURES.map(({ icon: Icon, title, desc, color }, i) => (
            <FadeUp key={title} delay={i * 0.05}>
              <motion.div
                className="rounded-2xl p-6 h-full border group cursor-default"
                style={{ background: "rgba(255,255,255,0.03)", borderColor: "rgba(255,255,255,0.07)" }}
                whileHover={{ y: -6, borderColor: `${color}45`, background: `${color}08` }}
                transition={{ duration: 0.25 }}>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-4" style={{ background: `${color}20` }}>
                  <Icon size={18} style={{ color }} />
                </div>
                <h3 className="text-sm font-bold text-white mb-2 leading-snug">{title}</h3>
                <p className="text-xs text-white/40 leading-relaxed">{desc}</p>
              </motion.div>
            </FadeUp>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── Core Modules (static) ─── */
const MODULES = [
  "Student Information System (SIS)", "Online Admission Management", "Fee & Accounting Management",
  "Attendance Management", "Examination & Result Management", "Homework & Assignments",
  "Timetable Management", "Human Resource & Payroll", "Transport Management",
  "Inventory & Asset Management", "Library Management", "Hostel Management",
  "Gate Pass Management", "Visitor Management", "Parent Portal",
  "Student Portal", "Teacher Portal", "Mobile Application",
  "WhatsApp & SMS Notifications", "Email Notifications", "Chat & Internal Messaging",
  "Critical Notification System", "Multi-Campus Management", "Owner Management Portal",
  "Affiliate Management", "Backup & Recovery Manager", "Update & Version Management",
  "Reports & Analytics", "Role & Permission Management", "Audit Logs",
  "Document Management", "AI Services & Future Integrations",
];
const MODULE_COLORS = [PURPLE_MID, CYAN, PINK, "#f59e0b", "#10b981", "#6366f1", "#f97316", "#a3e635", "#c084fc"];

function CoreModules() {
  return (
    <section className="py-24 px-6 relative overflow-hidden"
      style={{ background: `linear-gradient(180deg, #0f0720 0%, #0a051e 100%)` }}>
      <FloatBlob size={400} color={`radial-gradient(circle, ${CYAN}25 0%, transparent 70%)`} style={{ left: -80, bottom: -80 }} delay={4} />
      <div className="max-w-6xl mx-auto relative z-10">
        <FadeUp className="text-center mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-4 border"
            style={{ background: `${CYAN}15`, borderColor: `${CYAN}35`, color: CYAN }}>
            <Layers size={12} /> 31+ Modules
          </div>
          <h2 className="text-3xl md:text-4xl font-black text-white mb-4">Core Modules</h2>
          <p className="text-white/45 max-w-xl mx-auto text-base">
            A comprehensive suite of tools covering every dimension of school management.
          </p>
        </FadeUp>
        <FadeUp delay={0.1}>
          <div className="flex flex-wrap gap-3 justify-center">
            {MODULES.map((mod, i) => (
              <motion.div key={mod}
                className="px-4 py-2 rounded-full text-xs font-semibold border"
                style={{
                  background:   `${MODULE_COLORS[i % MODULE_COLORS.length]}12`,
                  borderColor:  `${MODULE_COLORS[i % MODULE_COLORS.length]}30`,
                  color:        MODULE_COLORS[i % MODULE_COLORS.length],
                }}
                whileHover={{ scale: 1.05, y: -2 }}
                transition={{ duration: 0.2 }}>
                {mod}
              </motion.div>
            ))}
          </div>
        </FadeUp>
      </div>
    </section>
  );
}

/* ─── Commitment / CTA ─── */
function Commitment({ cms }: { cms: CmsData }) {
  return (
    <section className="py-24 px-6 relative overflow-hidden" style={{ background: "#0a051e" }}>
      <FloatBlob size={600} color={`radial-gradient(circle, ${PURPLE_MID}35 0%, transparent 70%)`} style={{ left: "50%", top: "50%", transform: "translate(-50%,-50%)" }} />
      <div className="max-w-4xl mx-auto relative z-10 text-center">
        <FadeUp>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-6 border"
            style={{ background: `${PINK}15`, borderColor: `${PINK}35`, color: PINK }}>
            <Heart size={12} /> Our Commitment
          </div>
          <h2 className="text-3xl md:text-4xl font-black text-white mb-6 leading-tight">
            We Don't Just Build Software.<br />
            <span className="bg-clip-text text-transparent"
              style={{ backgroundImage: `linear-gradient(135deg, #a78bfa, ${CYAN})` }}>
              We Build Long-Term Partnerships.
            </span>
          </h2>
          <p className="text-white/55 max-w-2xl mx-auto leading-relaxed text-base mb-5">{cms.commitmentPara}</p>
          <p className="text-white/55 max-w-2xl mx-auto leading-relaxed text-base mb-10">{cms.commitmentPara2}</p>

          <div className="flex flex-wrap items-center justify-center gap-4 mb-14">
            {[
              { icon: Clock,         label: "24/7 Support" },
              { icon: CheckCircle,   label: "Continuous Updates" },
              { icon: Shield,        label: "99.9% Uptime" },
              { icon: MessageSquare, label: "Dedicated Account Manager" },
            ].map(({ icon: Icon, label }) => (
              <div key={label}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm text-white/70"
                style={{ background: "rgba(255,255,255,0.04)", borderColor: "rgba(255,255,255,0.09)" }}>
                <Icon size={14} style={{ color: CYAN }} />
                {label}
              </div>
            ))}
          </div>

          <div className="rounded-2xl p-8 md:p-12 border relative overflow-hidden"
            style={{ background: `linear-gradient(135deg, ${PURPLE_DARK} 0%, #1e0b3a 100%)`, borderColor: `${PURPLE_MID}40` }}>
            <div className="absolute inset-0 pointer-events-none" style={{ background: `radial-gradient(circle at 70% 30%, ${PURPLE_MID}30 0%, transparent 60%)` }} />
            <div className="relative z-10">
              <h3 className="text-2xl md:text-3xl font-black text-white mb-3">{cms.ctaHeadline}</h3>
              <p className="text-white/50 mb-7 text-sm max-w-md mx-auto">{cms.ctaSub}</p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <a href={`${import.meta.env.BASE_URL}#pricing`}
                  className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl text-sm font-bold text-white transition-all hover:brightness-110 hover:scale-105"
                  style={{ background: `linear-gradient(135deg, ${PURPLE_MID}, ${CYAN})`, boxShadow: `0 0 40px ${PURPLE_MID}55` }}>
                  View Pricing Plans <ArrowRight size={16} />
                </a>
                <Link href="/contact"
                  className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl text-sm font-semibold text-white/80 border transition-all hover:text-white hover:bg-white/5"
                  style={{ borderColor: "rgba(255,255,255,0.18)" }}>
                  Talk to Sales <ChevronRight size={16} />
                </Link>
              </div>
              <p className="text-xs text-white/25 mt-5">No credit card required · Setup in under 24 hours · Cancel anytime</p>
            </div>
          </div>
        </FadeUp>
      </div>
    </section>
  );
}

/* ─── Footer ─── */
function Footer() {
  return (
    <footer className="py-10 border-t text-center"
      style={{ background: "#0f0720", borderColor: "rgba(255,255,255,0.07)" }}>
      <div className="flex items-center justify-center gap-2 mb-3">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${PURPLE}55` }}>
          <School size={13} className="text-white" />
        </div>
        <span className="font-black text-sm tracking-wider text-white uppercase">EdvixPro</span>
      </div>
      <p className="text-xs text-white/25 mb-2 font-medium italic">Smart School Management. Simplified.</p>
      <p className="text-xs text-white/20 mb-5">© {new Date().getFullYear()} EdvixPro. All rights reserved.</p>
      <div className="flex items-center justify-center gap-5">
        {[
          { label: "Home",    href: "/" },
          { label: "About",   href: "/about" },
          { label: "Blog",    href: "/blog" },
          { label: "Partner", href: "/partner" },
          { label: "Contact", href: "/contact" },
          { label: "Privacy", href: "/privacy" },
          { label: "Terms",   href: "/terms" },
        ].map(({ label, href }) => (
          <Link key={label} href={href} className="text-xs text-white/25 hover:text-white/60 transition-colors">{label}</Link>
        ))}
      </div>
    </footer>
  );
}

/* ─── Page ─── */
export default function AboutPage() {
  const cms = useCmsAbout();
  return (
    <div className="min-h-screen" style={{ background: "#0f0720" }}>
      <Navbar />
      <Hero cms={cms} />
      <WhoWeAre cms={cms} />
      <VisionMission cms={cms} />
      <WhyChoose />
      <CoreModules />
      <Commitment cms={cms} />
      <Footer />
    </div>
  );
}
