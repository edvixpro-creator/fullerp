import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import { getCtx } from "../lib/auth";

const DEFAULT_SETTINGS: Record<string, unknown> = {
  hero: {
    badge: "AI-Powered School ERP Platform",
    headline: "Run Your Entire School from One Smart Platform",
    subheadline:
      "AI-powered School ERP for Admissions, Attendance, Exams, Fees, HR, Payroll, PTM, and Communication — all in one place.",
    ctaPrimaryText: "Get Started Free",
    ctaPrimaryUrl: "#",
    ctaSecondaryText: "Watch Demo",
    ctaSecondaryUrl: "#",
    stats: [
      { value: "5,000+", label: "Schools" },
      { value: "2M+", label: "Students" },
      { value: "99.9%", label: "Uptime" },
    ],
  },
  stats_banner: {
    items: [
      { label: "Schools Using EdvixPro", value: "5,000+" },
      { label: "Active Students", value: "2M+" },
      { label: "Avg Revenue Increase", value: "38%" },
      { label: "Admin Time Saved/Week", value: "12 hrs" },
      { label: "Data Security", value: "ISO 27001" },
      { label: "Countries Active", value: "8+" },
    ],
  },
  pricing: {
    title: "Plans for every school",
    subtitle: "No hidden fees. Start free, scale as you grow.",
    footerNote:
      "All plans include a 30-day free trial · No credit card required · Cancel anytime",
    plans: [
      {
        name: "Starter",
        price: "₨ 4,999",
        period: "/month",
        popular: false,
        desc: "Perfect for small schools getting started with digital management.",
        features: [
          "Up to 300 students",
          "5 staff accounts",
          "Student & fee management",
          "Attendance system",
          "Parent portal",
          "Basic reports",
          "Email support",
        ],
      },
      {
        name: "Professional",
        price: "₨ 9,999",
        period: "/month",
        popular: true,
        desc: "The complete solution for growing schools with advanced needs.",
        features: [
          "Up to 1,500 students",
          "Unlimited staff accounts",
          "All Starter features",
          "Examination system",
          "HR & Payroll",
          "AI integration module",
          "PTM module",
          "SMS & Email notifications",
          "Priority support",
        ],
      },
      {
        name: "Enterprise",
        price: "Custom",
        period: "",
        popular: false,
        desc: "For large school networks and campuses with custom requirements.",
        features: [
          "Unlimited students",
          "Multi-campus dashboard",
          "All Professional features",
          "Custom branding",
          "API access",
          "Dedicated account manager",
          "On-site training",
          "SLA guarantee",
          "Custom integrations",
        ],
      },
    ],
  },
  testimonials: {
    badge: "Trusted by Schools",
    title: "Loved by school administrators",
    subtitle: "Real results from real schools across Pakistan and beyond.",
    items: [
      {
        name: "Dr. Zainab Mirza",
        role: "Principal, Beacon Grammar School",
        city: "Lahore",
        quote:
          "EdvixPro transformed our entire school administration. The AI circular generator alone saves our staff 3 hours every week. I can't imagine going back to the old way.",
        rating: 5,
        initials: "ZM",
        color: "#3b82f6",
      },
      {
        name: "Muhammad Tariq",
        role: "Director, Al-Huda Academy Network",
        city: "Karachi",
        quote:
          "We manage 4 campuses from one dashboard. Fee collection improved by 40% in the first month. The parent portal has dramatically reduced phone calls to our office.",
        rating: 5,
        initials: "MT",
        color: "#1e3a5f",
      },
      {
        name: "Mrs. Sadia Aslam",
        role: "Admin Head, City Convent School",
        city: "Islamabad",
        quote:
          "The payroll module is perfect. Salary processing that took 2 days now takes 20 minutes. EdvixPro's support team is always available and incredibly helpful.",
        rating: 5,
        initials: "SA",
        color: "#10b981",
      },
    ],
  },
  final_cta: {
    badge: "Get started in under 24 hours",
    headline: "Ready to Digitize\nYour School?",
    subheadline:
      "Join 5,000+ schools that have already made the switch to EdvixPro. Your students, staff, and parents will thank you.",
    ctaPrimaryText: "Get Started Free",
    ctaPrimaryUrl: "#",
    ctaSecondaryText: "Book a Demo",
    ctaSecondaryUrl: "#",
    footerNote: "No credit card required · 30-day free trial · Cancel anytime",
  },
  navbar: {
    loginText: "Log in",
    loginUrl: "#",
    ctaPrimaryText: "Get Started Free",
    ctaPrimaryUrl: "#",
  },
  branding: {
    logoUrl: "",
    logoFallback: "EdvixPro",
    faviconUrl: "",
    siteTitle: "EdvixPro — AI-Powered School ERP",
    navLinks: [
      { label: "Features", url: "#features" },
      { label: "Pricing", url: "#pricing" },
      { label: "Contact", url: "#contact" },
    ],
    headerCtaText: "Get Started Free",
    headerCtaUrl: "#",
    footerTagline: "Empowering schools with technology.",
    footerEmail: "hello@edvixpro.com",
    footerPhone: "+92 300 0000000",
    footerAddress: "Lahore, Pakistan",
    partnersEmail: "partners@edvixpro.com",
    businessHours: [
      { day: "Monday – Friday", time: "9:00 AM – 6:00 PM (PKT)" },
      { day: "Saturday", time: "10:00 AM – 2:00 PM (PKT)" },
      { day: "Sunday", time: "Closed" },
    ],
    socialFacebook: "",
    socialTwitter: "",
    socialInstagram: "",
    socialLinkedin: "",
    socialYoutube: "",
  },
  page_about: {
    title: "About Us",
    body: "## About EdvixPro\n\nEdvixPro is an AI-powered School ERP platform built for modern educational institutions.\n\n### Our Mission\n\nWe empower schools with smart, simple, and affordable technology.",
    metaTitle: "About Us | EdvixPro",
    metaDescription: "Learn about EdvixPro — the AI-powered School ERP trusted by thousands of schools.",
  },
  page_contact: {
    title: "Contact Us",
    body: "## Get in Touch\n\nWe'd love to hear from you.\n\n**Email:** hello@edvixpro.com\n\n**Phone:** +92 300 0000000\n\n**Address:** Lahore, Pakistan",
    metaTitle: "Contact Us | EdvixPro",
    metaDescription: "Contact the EdvixPro team for sales, support, or partnership inquiries.",
  },
  page_privacy: {
    title: "Privacy Policy",
    body: "## Privacy Policy\n\n*Last updated: January 2024*\n\n### Information We Collect\n\nWe collect information you provide when registering or using the platform.\n\n### Data Security\n\nWe use industry-standard encryption to protect your data.",
    metaTitle: "Privacy Policy | EdvixPro",
    metaDescription: "Read EdvixPro's privacy policy to understand how we handle your data.",
  },
  page_terms: {
    title: "Terms & Conditions",
    body: "## Terms & Conditions\n\n*Last updated: January 2024*\n\n### Acceptance\n\nBy using EdvixPro, you agree to these terms.\n\n### Use of Service\n\nEdvixPro is provided for lawful school management purposes only.",
    metaTitle: "Terms & Conditions | EdvixPro",
    metaDescription: "EdvixPro terms and conditions governing use of our platform.",
  },
  page_careers: {
    title: "Careers",
    body: "## Join Our Team\n\nWe're building the future of school management technology.\n\n### Open Positions\n\n- Full-Stack Engineer (React + Node.js)\n- Product Designer\n- Customer Success Manager\n\nSend your CV to careers@edvixpro.com",
    metaTitle: "Careers | EdvixPro",
    metaDescription: "Join the EdvixPro team and help transform education with technology.",
  },
  problem: {
    badge: "The Problem",
    headline: "Schools are drowning in manual work",
    subheadline: "Every day, school administrators spend hours on tasks that should take minutes. The result? Errors, stress, and frustrated parents.",
    pains: ["Manual attendance sheets", "Fee collection errors", "Paper-based exams", "Communication gaps", "Payroll mistakes"],
    solutionTitle: "Meet EdvixPro",
    solutionSubtitle: "One AI-powered platform that handles everything — from the first student admission to end-of-year reports. No more manual work, no more errors.",
    solutionBullets: ["Automated Attendance", "Digital Fee Collection", "Online Exams", "Instant Notifications", "AI-Generated Reports", "Smart Payroll"],
    solutionFooter: "Setup in under 24 hours",
  },
  features: {
    badge: "Full Feature Suite",
    title: "Everything your school needs",
    subtitle: "12 powerful modules that cover every aspect of school management — designed for the modern institution.",
    items: [
      { label: "Student Management", desc: "Complete student lifecycle from admission to graduation with profiles, documents, and history.", color: "#3b82f6" },
      { label: "Admission System", desc: "Online admission portal with application tracking, fee payment, and automated confirmations.", color: "#8b5cf6" },
      { label: "Attendance System", desc: "Biometric, RFID, or manual attendance with real-time alerts to parents via SMS and email.", color: "#10b981" },
      { label: "Timetable Management", desc: "Drag-and-drop timetable builder with conflict detection and teacher schedule management.", color: "#f59e0b" },
      { label: "Examination System", desc: "Online and offline exam management, result processing, and AI-powered report card generation.", color: "#ef4444" },
      { label: "Fee & Accounting", desc: "Flexible fee structures, online payment gateway, challan generation, and financial reports.", color: "#06b6d4" },
      { label: "HR & Payroll", desc: "Staff onboarding, attendance-linked payroll, salary slips, and tax calculations automatically.", color: "#ec4899" },
      { label: "PTM Module", desc: "Schedule parent-teacher meetings, send reminders, and track meeting outcomes digitally.", color: "#14b8a6" },
      { label: "Circulars & Communication", desc: "Broadcast circulars, announcements, and urgent alerts to all parents, staff, or specific groups.", color: "#f97316" },
      { label: "AI Integration Module", desc: "AI-generated circulars, report cards, performance analysis, and intelligent chatbot assistant.", color: "#6366f1" },
      { label: "Affiliate Marketing", desc: "Built-in affiliate program to grow your platform adoption with referral tracking and payouts.", color: "#84cc16" },
      { label: "Campus Settings", desc: "Full customization of logo, colors, academic year, grading system, and module permissions.", color: "#64748b" },
    ],
  },
  role_portals: {
    badge: "Role-Based Portals",
    headline: "A dedicated experience for every role",
    subheadline: "Parents, teachers, and students each get their own tailored portal — designed for their specific needs.",
    portals: [
      {
        title: "Parent Portal",
        tagline: "Stay connected with your child's progress",
        ctaText: "Explore Parent Portal",
        features: ["Real-time attendance alerts", "Fee payment & history", "Exam results & grades", "Direct teacher messaging", "School circulars & events"],
      },
      {
        title: "Teacher Portal",
        tagline: "Teach more, administer less",
        ctaText: "Explore Teacher Portal",
        features: ["Digital attendance marking", "Grade entry & report cards", "Class timetable", "AI-assisted lesson plans", "Student performance analytics"],
      },
      {
        title: "Student Portal",
        tagline: "Everything a student needs, in one place",
        ctaText: "Explore Student Portal",
        features: ["My timetable & schedule", "View attendance records", "Download results & reports", "Fee payment history", "School announcements"],
      },
    ],
  },
  partner_section: {
    badge: "Join Our Partner Network",
    title: "Partner With EdvixPro",
    subtitle: "Earn recurring commissions by referring schools to EdvixPro. Join hundreds of partners growing their income with Pakistan's #1 School ERP.",
    ctaText: "Become a Partner →",
    items: [
      { label: "Earn 20% Commission",  desc: "Get a generous recurring commission for every school you refer that subscribes to EdvixPro.", color: "#10b981" },
      { label: "Dedicated Support",    desc: "Access your own partner dashboard, marketing materials, and a dedicated partner success manager.", color: "#6366f1" },
      { label: "Referral Tools",       desc: "Use your unique referral link and QR code to track leads, clicks, and conversions in real time.", color: "#06b6d4" },
      { label: "Tiered Rewards",       desc: "Top partners unlock higher tiers, bonus payouts, and early access to new EdvixPro features.", color: "#f59e0b" },
      { label: "National Network",     desc: "Join a growing network of consultants, educators, and tech entrepreneurs across Pakistan.", color: "#a855f7" },
    ],
  },
  page_partner: {
    title: "Partner With EdvixPro",
    heroBadge: "EdvixPro Affiliate Program",
    heroTitle: "Partner With EdvixPro",
    heroSubtitle: "Earn a recurring monthly commission for every school you bring on board. Join Pakistan's fastest-growing school ERP affiliate network.",
    heroCta: "Create Your Affiliate Account",
    body: `# Become an EdvixPro Affiliate\n\n## Partner With EdvixPro & Earn Recurring Monthly Commissions\n\nJoin the EdvixPro Affiliate Program and help schools transform their operations with a modern School Management System while earning a recurring monthly income.\n\nWhether you're an educational consultant, software reseller, freelancer, digital marketer, school administrator, or business partner, our affiliate program gives you the opportunity to generate revenue by referring schools to EdvixPro.\n\n---\n\n## Why Join the EdvixPro Affiliate Program?\n\n### Earn 10% Monthly Recurring Commission\n\nReceive a 10% commission every month for as long as your referred school remains an active EdvixPro subscriber.\n\n### Unlimited Earning Potential\n\nThere is no limit to the number of schools you can refer. The more schools you onboard, the more you earn.\n\n### Dedicated Affiliate Dashboard\n\nTrack your referrals, subscriptions, commissions, payouts, and performance in real-time through your affiliate portal.\n\n### Marketing & Sales Resources\n\nGet access to brochures, presentations, videos, product information, and promotional materials to help you close more deals.\n\n### Reliable Monthly Payouts\n\nCommissions are calculated automatically and paid on a regular schedule with complete transparency.\n\n---\n\n## How It Works\n\n### Step 1: Register\n\nCreate your affiliate account and get approved.\n\n### Step 2: Refer Schools\n\nShare EdvixPro with schools, academies, colleges, and educational institutions.\n\n### Step 3: School Subscribes\n\nWhen your referral becomes a paying customer, the school is linked to your affiliate account.\n\n### Step 4: Earn Monthly Commission\n\nReceive 10% recurring commission on every active subscription payment.\n\n---\n\n## Who Can Become an Affiliate?\n\n* Educational Consultants\n* School Marketing Agencies\n* IT Service Providers\n* Freelancers\n* Digital Marketers\n* School Administrators\n* Training Institutes\n* Business Development Professionals\n* Software Resellers\n* Anyone with connections in the education sector\n\n---\n\n## Affiliate Benefits\n\n✓ 10% Recurring Monthly Commission\n\n✓ Real-Time Tracking Dashboard\n\n✓ Referral Management\n\n✓ Commission Reports\n\n✓ Performance Analytics\n\n✓ Marketing Resources\n\n✓ Dedicated Support Team\n\n✓ Fast & Secure Payouts\n\n---\n\n## Why Schools Choose EdvixPro\n\nEdvixPro is a complete School Management Platform designed to simplify school operations through powerful modules including:\n\n* Student Management\n* Front Desk Management\n* Attendance System\n* Fee Management\n* Examination Management\n* Curriculum Planning\n* Timetable & Date Sheet\n* HR & Payroll\n* Accounting\n* Parent Teacher Communication\n* Performance Analytics\n* Activity Calendar\n* Circulars & Announcements\n* AI-Powered Features\n* Mobile Applications\n* Multi-Campus Management\n\nBy referring EdvixPro, you're offering schools a modern solution that saves time, improves efficiency, and enhances communication.\n\n---\n\n## Start Earning Today\n\nJoin hundreds of professionals helping schools digitize their operations with EdvixPro.\n\nBecome an Affiliate today and build a recurring income stream while contributing to the future of education.\n\n### Ready to Get Started?\n\n**Create Your Affiliate Account Now** and start earning 10% recurring commission on every successful referral.`,
    metaTitle: "Partner With EdvixPro | Affiliate Program",
    metaDescription: "Join the EdvixPro affiliate program and earn 10% recurring monthly commissions for every school you refer.",
  },
};

async function getAllSettings(): Promise<Record<string, unknown>> {
  const result = await db.execute(
    sql`SELECT key, value FROM cms_page_settings`
  );
  const rows = result.rows as { key: string; value: unknown }[];

  const out: Record<string, unknown> = {};

  for (const [key, defaultVal] of Object.entries(DEFAULT_SETTINGS)) {
    const dbRow = rows.find((r) => r.key === key);
    if (dbRow !== undefined) {
      // db.execute() returns JSONB columns as strings — parse them
      let dbVal: unknown = dbRow.value;
      if (typeof dbVal === "string") {
        try { dbVal = JSON.parse(dbVal); } catch { /* keep as string */ }
      }
      if (
        typeof dbVal === "object" &&
        dbVal !== null &&
        !Array.isArray(dbVal) &&
        typeof defaultVal === "object" &&
        defaultVal !== null &&
        !Array.isArray(defaultVal)
      ) {
        out[key] = { ...(defaultVal as Record<string, unknown>), ...(dbVal as Record<string, unknown>) };
      } else {
        out[key] = dbVal;
      }
    } else {
      out[key] = defaultVal;
    }
  }

  for (const row of rows) {
    if (!(row.key in out)) {
      let val: unknown = row.value;
      if (typeof val === "string") {
        try { val = JSON.parse(val); } catch { /* keep as string */ }
      }
      out[row.key] = val;
    }
  }

  return out;
}

const publicRouter: IRouter = Router();

publicRouter.get("/public/cms/page-settings", async (_req, res): Promise<void> => {
  try {
    res.json(await getAllSettings());
  } catch (err) {
    console.error("cms-pages GET error:", err);
    res.json(DEFAULT_SETTINGS);
  }
});

const router: IRouter = Router();

router.get("/cms/page-settings", async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.user?.isPlatformOwner) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  try {
    res.json(await getAllSettings());
  } catch (err) {
    console.error("cms-pages GET (auth) error:", err);
    res.json(DEFAULT_SETTINGS);
  }
});

router.put("/cms/page-settings/:key", async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.user?.isPlatformOwner) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const { key } = req.params;
  const value = req.body;
  try {
    await db.execute(sql`
      INSERT INTO cms_page_settings (key, value, updated_at)
      VALUES (${key}, ${JSON.stringify(value)}::jsonb, NOW())
      ON CONFLICT (key) DO UPDATE
        SET value = EXCLUDED.value, updated_at = NOW()
    `);
    res.json({ ok: true });
  } catch (err) {
    console.error("cms-pages PUT error:", err);
    res.status(500).json({ error: "Failed to save" });
  }
});

router.delete("/cms/page-settings/:key", async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.user?.isPlatformOwner) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const { key } = req.params;
  try {
    await db.execute(
      sql`DELETE FROM cms_page_settings WHERE key = ${key}`
    );
    res.json({ ok: true, default: DEFAULT_SETTINGS[key] ?? null });
  } catch (err) {
    console.error("cms-pages DELETE error:", err);
    res.status(500).json({ error: "Failed to reset" });
  }
});

// ── Contact Messages ──────────────────────────────────────────────────────────

// Public: receive contact form submission
publicRouter.post("/public/contact", async (req, res): Promise<void> => {
  const { name, email, subject, department, message } = req.body ?? {};
  if (!name || !email || !message) {
    res.status(400).json({ error: "name, email, and message are required" });
    return;
  }
  try {
    await db.execute(sql`
      INSERT INTO contact_messages (name, email, subject, department, message)
      VALUES (${String(name)}, ${String(email)}, ${String(subject ?? "")}, ${String(department ?? "other")}, ${String(message)})
    `);
    res.json({ ok: true });
  } catch (err) {
    console.error("contact POST error:", err);
    res.status(500).json({ error: "Failed to save message" });
  }
});

// Admin: list all messages
router.get("/cms/contact-messages", async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.user?.isPlatformOwner) { res.status(403).json({ error: "Forbidden" }); return; }
  try {
    const rows = await db.execute(sql`
      SELECT id, name, email, subject, department, message, status, created_at
      FROM contact_messages ORDER BY created_at DESC
    `);
    res.json(rows.rows);
  } catch (err) {
    console.error("contact GET error:", err);
    res.status(500).json({ error: "Failed to fetch messages" });
  }
});

// Admin: mark read/unread
router.patch("/cms/contact-messages/:id", async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.user?.isPlatformOwner) { res.status(403).json({ error: "Forbidden" }); return; }
  const { status } = req.body ?? {};
  if (!["read", "unread", "archived"].includes(status)) {
    res.status(400).json({ error: "status must be read | unread | archived" }); return;
  }
  try {
    await db.execute(sql`
      UPDATE contact_messages SET status = ${status} WHERE id = ${req.params.id}
    `);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to update" });
  }
});

// Admin: delete
router.delete("/cms/contact-messages/:id", async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.user?.isPlatformOwner) { res.status(403).json({ error: "Forbidden" }); return; }
  try {
    await db.execute(sql`DELETE FROM contact_messages WHERE id = ${req.params.id}`);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete" });
  }
});

export { publicRouter as publicCmsPagesRouter };
export default router;
