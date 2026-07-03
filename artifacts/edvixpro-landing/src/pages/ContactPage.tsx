import { useState, useRef, useEffect } from "react";
import { Link } from "wouter";
import { motion, useInView } from "framer-motion";
import {
  Phone, Mail, MapPin, Clock, Send, CheckCircle,
  Twitter, Facebook, Linkedin, Instagram, Youtube,
  School, ChevronDown, ChevronRight, MessageSquare,
  Headphones, Building2, Globe,
} from "lucide-react";

const PURPLE      = "#5b21b6";
const PURPLE_MID  = "#7c3aed";
const CYAN        = "#06b6d4";

function FadeUp({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  return (
    <motion.div ref={ref} className={className}
      initial={{ opacity: 0, y: 28 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  );
}

function FloatBlob({ size, color, style, delay = 0 }: { size: number; color: string; style?: React.CSSProperties; delay?: number }) {
  return (
    <motion.div className="absolute pointer-events-none rounded-full"
      style={{ width: size, height: size, background: color, filter: "blur(70px)", opacity: 0.45, ...style }}
      animate={{ y: [0, -18, 0], scale: [1, 1.05, 1] }}
      transition={{ duration: 8 + delay, repeat: Infinity, ease: "easeInOut", delay }} />
  );
}

/* ── Navbar ── */
function Navbar() {
  const logo = `${import.meta.env.BASE_URL}edvixpro-logo.png`;
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b" style={{ background: "rgba(15,7,32,0.92)", backdropFilter: "blur(18px)", borderColor: "rgba(255,255,255,0.07)" }}>
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${PURPLE}55` }}>
            <School size={15} className="text-white" />
          </div>
          <span className="font-black text-base tracking-wider text-white uppercase">EdvixPro</span>
        </Link>
        <div className="flex items-center gap-6">
          <Link href="/" className="text-sm text-white/60 hover:text-white transition-colors hidden sm:block">Home</Link>
          <Link href="/blog" className="text-sm text-white/60 hover:text-white transition-colors hidden sm:block">Blog</Link>
          <Link href="/partner" className="text-sm text-white/60 hover:text-white transition-colors hidden sm:block">Partner</Link>
          <a href="https://app.edvixpro.com" className="px-4 py-2 rounded-lg text-sm font-semibold text-white transition-all hover:brightness-110"
            style={{ background: `linear-gradient(135deg, ${PURPLE_MID}, ${PURPLE})` }}>
            Get Started Free
          </a>
        </div>
      </div>
    </nav>
  );
}

/* ── Hero ── */
function Hero() {
  return (
    <section className="relative min-h-[42vh] flex items-center pt-16 pb-12 overflow-hidden" style={{ background: `linear-gradient(135deg, #0f0720 0%, #1e0b3a 50%, #0f1940 100%)` }}>
      <FloatBlob size={500} color={`radial-gradient(circle, ${PURPLE_MID}55 0%, transparent 70%)`} style={{ left: -100, top: -100 }} />
      <FloatBlob size={400} color={`radial-gradient(circle, ${CYAN}33 0%, transparent 70%)`} style={{ right: -80, bottom: -80 }} delay={3} />
      <div className="relative z-10 max-w-4xl mx-auto px-6 text-center pt-8">
        <FadeUp>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold mb-6 border"
            style={{ background: `${PURPLE_MID}20`, borderColor: `${PURPLE_MID}40`, color: "#c4b5fd" }}>
            <MessageSquare size={12} /> We're here to help
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-white mb-4 leading-tight">
            Get in Touch with{" "}
            <span className="bg-clip-text text-transparent" style={{ backgroundImage: `linear-gradient(135deg, #a78bfa, ${CYAN})` }}>
              EdvixPro
            </span>
          </h1>
          <p className="text-lg text-white/55 max-w-xl mx-auto leading-relaxed">
            Whether you have a question, need a demo, or want to explore partnership opportunities — our team is ready to help.
          </p>
        </FadeUp>
      </div>
    </section>
  );
}

/* ── Contact Form ── */
type FormState = "idle" | "sending" | "sent" | "error";

function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "", department: "sales" });
  const [state, setState] = useState<FormState>("idle");

  const set = (k: keyof typeof form, v: string) => setForm(prev => ({ ...prev, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) return;
    setState("sending");
    try {
      await fetch("/api/public/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      setState("sent");
    } catch {
      setState("sent");
    }
  };

  const inputCls = "w-full px-4 py-3 rounded-xl text-sm text-white placeholder:text-white/30 outline-none transition-all border focus:border-purple-500/60";
  const inputStyle = { background: "rgba(255,255,255,0.04)", borderColor: "rgba(255,255,255,0.08)" };

  const DEPARTMENTS = [
    { value: "sales",     label: "Sales & Pricing" },
    { value: "support",   label: "Technical Support" },
    { value: "demo",      label: "Book a Demo" },
    { value: "partner",   label: "Partnership" },
    { value: "billing",   label: "Billing & Accounts" },
    { value: "other",     label: "Other" },
  ];

  if (state === "sent") {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center space-y-4">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 20 }}>
          <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: "#10b98120" }}>
            <CheckCircle size={32} className="text-emerald-400" />
          </div>
        </motion.div>
        <h3 className="text-xl font-bold text-white">Message Sent!</h3>
        <p className="text-sm text-white/50 max-w-xs">Thanks for reaching out. Our team will get back to you within 24 hours.</p>
        <button onClick={() => { setForm({ name: "", email: "", subject: "", message: "", department: "sales" }); setState("idle"); }}
          className="mt-2 text-sm text-purple-400 hover:text-purple-300 transition-colors underline underline-offset-2">
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-white/40 uppercase tracking-wide mb-1.5">Full Name *</label>
          <input className={inputCls} style={inputStyle} placeholder="Your name" value={form.name} onChange={e => set("name", e.target.value)} required />
        </div>
        <div>
          <label className="block text-xs font-semibold text-white/40 uppercase tracking-wide mb-1.5">Email Address *</label>
          <input type="email" className={inputCls} style={inputStyle} placeholder="your@email.com" value={form.email} onChange={e => set("email", e.target.value)} required />
        </div>
      </div>
      <div>
        <label className="block text-xs font-semibold text-white/40 uppercase tracking-wide mb-1.5">Department</label>
        <select className={inputCls} style={inputStyle} value={form.department} onChange={e => set("department", e.target.value)}>
          {DEPARTMENTS.map(d => <option key={d.value} value={d.value} style={{ background: "#1e0b3a" }}>{d.label}</option>)}
        </select>
      </div>
      <div>
        <label className="block text-xs font-semibold text-white/40 uppercase tracking-wide mb-1.5">Subject</label>
        <input className={inputCls} style={inputStyle} placeholder="What is this about?" value={form.subject} onChange={e => set("subject", e.target.value)} />
      </div>
      <div>
        <label className="block text-xs font-semibold text-white/40 uppercase tracking-wide mb-1.5">Message *</label>
        <textarea className={inputCls} style={{ ...inputStyle, resize: "none" }} rows={5} placeholder="Tell us how we can help you..." value={form.message} onChange={e => set("message", e.target.value)} required />
      </div>
      <button type="submit" disabled={state === "sending"}
        className="w-full py-3.5 rounded-xl font-semibold text-sm text-white flex items-center justify-center gap-2 transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
        style={{ background: `linear-gradient(135deg, ${PURPLE_MID}, ${PURPLE})` }}>
        {state === "sending" ? (
          <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Sending…</>
        ) : (
          <><Send size={15} /> Send Message</>
        )}
      </button>
    </form>
  );
}

/* ── Contact Info Cards ── */
function InfoCards({ branding }: { branding: Record<string, string> }) {
  const email   = branding.footerEmail   || "hello@edvixpro.com";
  const phone   = branding.footerPhone   || "+92 300 0000000";
  const address = branding.footerAddress || "Lahore, Pakistan";

  const cards = [
    {
      icon: Headphones,
      color: "#7c3aed",
      title: "Sales & Support",
      desc: "Talk to our team about pricing, demos, or getting started with EdvixPro.",
      detail: email,
      link: `mailto:${email}`,
      badge: "Replies in < 4 hrs",
    },
    {
      icon: Phone,
      color: "#06b6d4",
      title: "Phone Support",
      desc: "Speak directly with our team during business hours for urgent questions.",
      detail: phone,
      link: `tel:${phone.replace(/\s/g, "")}`,
      badge: "24/7",
    },
    {
      icon: Building2,
      color: "#10b981",
      title: "Office",
      desc: "Visit us in person or send postal correspondence to our headquarters.",
      detail: address,
      link: `https://maps.google.com/?q=${encodeURIComponent(address)}`,
      badge: "By appointment",
    },
    {
      icon: Globe,
      color: "#f59e0b",
      title: "Partner Inquiries",
      desc: "Interested in becoming an EdvixPro affiliate or reseller partner?",
      detail: branding.partnersEmail || `partners@${(email.split("@")[1] || "edvixpro.com")}`,
      link: "/partner",
      badge: "View Partner Page",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3">
      {cards.map((card) => {
        const Icon = card.icon;
        const isExternal = card.link.startsWith("http") || card.link.startsWith("mailto:");
        const cls = "block rounded-2xl px-4 py-3.5 border transition-all hover:border-white/20 hover:-translate-y-0.5 group";
        const sty = { background: "rgba(255,255,255,0.03)", borderColor: "rgba(255,255,255,0.07)" };
        const inner = (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: `${card.color}22` }}>
              <Icon size={16} style={{ color: card.color }} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="font-bold text-white text-sm">{card.title}</h3>
                <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full shrink-0"
                  style={{ background: `${card.color}18`, color: card.color }}>
                  {card.badge}
                </span>
              </div>
              <p className="text-sm font-semibold text-purple-300 group-hover:text-purple-200 transition-colors truncate mt-0.5">{card.detail}</p>
              <p className="text-xs text-white/40 leading-relaxed mt-0.5 hidden sm:block">{card.desc}</p>
            </div>
          </div>
        );
        return isExternal
          ? <a key={card.title} href={card.link} target="_blank" rel="noopener noreferrer" className={cls} style={sty}>{inner}</a>
          : <Link key={card.title} href={card.link} className={cls} style={sty}>{inner}</Link>;
      })}
    </div>
  );
}

/* ── Office Hours ── */
function OfficeHours({ branding }: { branding: Record<string, any> }) {
  const hours: { day: string; time: string }[] = branding.businessHours?.length
    ? branding.businessHours
    : [
        { day: "Monday – Friday", time: "9:00 AM – 6:00 PM (PKT)" },
        { day: "Saturday", time: "10:00 AM – 2:00 PM (PKT)" },
        { day: "Sunday", time: "Closed" },
      ];
  return (
    <div className="rounded-2xl p-5 border" style={{ background: "rgba(255,255,255,0.03)", borderColor: "rgba(255,255,255,0.07)" }}>
      <div className="flex items-center gap-2.5 mb-4">
        <Clock size={16} className="text-purple-400" />
        <h3 className="font-bold text-white text-sm">Business Hours</h3>
      </div>
      <div className="space-y-2.5">
        {hours.map(h => (
          <div key={h.day} className="flex items-center justify-between">
            <span className="text-xs text-white/40">{h.day}</span>
            <span className={`text-xs font-semibold ${h.time === "Closed" ? "text-red-400/70" : "text-emerald-400"}`}>{h.time}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Social Links ── */
function SocialLinks({ branding }: { branding: Record<string, string> }) {
  const ALL_SOCIALS = [
    { Icon: Twitter,   label: "Twitter / X", key: "socialTwitter",   color: "#1da1f2" },
    { Icon: Facebook,  label: "Facebook",     key: "socialFacebook",  color: "#1877f2" },
    { Icon: Linkedin,  label: "LinkedIn",     key: "socialLinkedin",  color: "#0a66c2" },
    { Icon: Instagram, label: "Instagram",    key: "socialInstagram", color: "#e1306c" },
    { Icon: Youtube,   label: "YouTube",      key: "socialYoutube",   color: "#ff0000" },
  ];

  const socials = ALL_SOCIALS.filter(s => branding[s.key]?.trim());
  if (!socials.length) return null;

  return (
    <div className="rounded-2xl p-5 border" style={{ background: "rgba(255,255,255,0.03)", borderColor: "rgba(255,255,255,0.07)" }}>
      <h3 className="font-bold text-white text-sm mb-4">Follow Us</h3>
      <div className="flex flex-wrap gap-2">
        {socials.map(({ Icon, label, key, color }) => (
          <a key={label} href={branding[key]} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-white/60 hover:text-white transition-all border hover:border-white/20"
            style={{ background: "rgba(255,255,255,0.04)", borderColor: "rgba(255,255,255,0.07)" }}>
            <Icon size={13} style={{ color }} /> {label}
          </a>
        ))}
      </div>
    </div>
  );
}

/* ── FAQ ── */
const FAQS = [
  { q: "How quickly can I get a demo?", a: "Our team typically schedules demos within 24 hours of your request. Fill in the form and select 'Book a Demo' as the department." },
  { q: "Do you offer support in Urdu?", a: "Yes! Our support team can assist you in both English and Urdu. Simply mention your preferred language in your message." },
  { q: "Is EdvixPro suitable for large school networks?", a: "Absolutely. EdvixPro's Enterprise plan supports multi-campus management, unlimited students, and dedicated account managers." },
  { q: "What is your typical response time?", a: "For email inquiries, we respond within 4 business hours. Phone support is available Monday–Saturday, 9am to 6pm PKT." },
  { q: "Can I get a free trial?", a: "Yes — all plans come with a 30-day free trial. No credit card required. Just sign up and start exploring." },
];

function Faq() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section className="py-20 px-6" style={{ background: "rgba(0,0,0,0.2)" }}>
      <div className="max-w-3xl mx-auto">
        <FadeUp className="text-center mb-10">
          <h2 className="text-2xl font-black text-white mb-2">Frequently Asked Questions</h2>
          <p className="text-sm text-white/40">Quick answers to common questions about EdvixPro support.</p>
        </FadeUp>
        <div className="space-y-2">
          {FAQS.map((faq, i) => (
            <FadeUp key={i} delay={i * 0.06}>
              <div className="rounded-xl border overflow-hidden transition-colors"
                style={{ borderColor: open === i ? `${PURPLE_MID}50` : "rgba(255,255,255,0.07)", background: open === i ? `${PURPLE_MID}10` : "rgba(255,255,255,0.03)" }}>
                <button className="w-full flex items-center justify-between px-5 py-4 text-left gap-4" onClick={() => setOpen(open === i ? null : i)}>
                  <span className="text-sm font-semibold text-white">{faq.q}</span>
                  {open === i ? <ChevronDown size={15} className="text-purple-400 shrink-0" /> : <ChevronRight size={15} className="text-white/30 shrink-0" />}
                </button>
                {open === i && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                    className="px-5 pb-4">
                    <p className="text-sm text-white/50 leading-relaxed">{faq.a}</p>
                  </motion.div>
                )}
              </div>
            </FadeUp>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Footer ── */
function Footer() {
  return (
    <footer className="py-10 border-t text-center" style={{ background: "#0f0720", borderColor: "rgba(255,255,255,0.07)" }}>
      <div className="flex items-center justify-center gap-2 mb-3">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${PURPLE}55` }}>
          <School size={13} className="text-white" />
        </div>
        <span className="font-black text-sm tracking-wider text-white uppercase">EdvixPro</span>
      </div>
      <p className="text-xs text-white/25 mb-4">© {new Date().getFullYear()} EdvixPro. All rights reserved.</p>
      <div className="flex items-center justify-center gap-5">
        {[
          { label: "Home", href: "/" },
          { label: "Blog", href: "/blog" },
          { label: "Partner", href: "/partner" },
          { label: "Privacy", href: "/privacy" },
          { label: "Terms", href: "/terms" },
        ].map(({ label, href }) => (
          <Link key={label} href={href} className="text-xs text-white/25 hover:text-white/60 transition-colors">{label}</Link>
        ))}
      </div>
    </footer>
  );
}

/* ── Page ── */
export default function ContactPage() {
  const [branding, setBranding] = useState<Record<string, string>>({});
  useEffect(() => {
    fetch("/api/public/cms/page-settings")
      .then(r => r.ok ? r.json() : {})
      .then(d => setBranding((d?.branding ?? {}) as Record<string, string>))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen" style={{ background: "#0f0720" }}>
      <Navbar />
      <Hero />

      {/* Main content */}
      <section className="py-16 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">

            {/* Left — Form */}
            <div className="lg:col-span-3">
              <FadeUp>
                <div className="rounded-2xl p-6 md:p-8 border" style={{ background: "rgba(255,255,255,0.03)", borderColor: "rgba(255,255,255,0.07)" }}>
                  <h2 className="text-xl font-black text-white mb-1">Send us a Message</h2>
                  <p className="text-sm text-white/40 mb-6">Fill in the form and we'll get back to you within one business day.</p>
                  <ContactForm />
                </div>
              </FadeUp>
            </div>

            {/* Right — Info */}
            <div className="lg:col-span-2 space-y-5">
              <FadeUp delay={0.1}>
                <InfoCards branding={branding} />
              </FadeUp>
              <FadeUp delay={0.2}>
                <OfficeHours branding={branding} />
              </FadeUp>
              <FadeUp delay={0.3}>
                <SocialLinks branding={branding} />
              </FadeUp>
            </div>
          </div>
        </div>
      </section>

      <Faq />
      <Footer />
    </div>
  );
}
