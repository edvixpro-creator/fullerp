import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { ArrowLeft, Shield, ChevronRight } from "lucide-react";

const SECTIONS = [
  { id: "s1",  title: "Information We Collect" },
  { id: "s2",  title: "How We Use Your Information" },
  { id: "s3",  title: "Data Sharing & Disclosure" },
  { id: "s4",  title: "Data Security" },
  { id: "s5",  title: "Data Retention" },
  { id: "s6",  title: "Your Rights" },
  { id: "s7",  title: "Cookies & Tracking" },
  { id: "s8",  title: "Children's Privacy" },
  { id: "s9",  title: "International Transfers" },
  { id: "s10", title: "Changes to This Policy" },
  { id: "s11", title: "Contact Us" },
];

function SectionBlock({ id, num, title, children }: { id: string; num: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 group">
      <div className="flex items-start gap-5 mb-5">
        <div className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black"
          style={{ background: "rgba(124,58,237,0.15)", color: "#a78bfa", border: "1px solid rgba(124,58,237,0.25)" }}>
          {num}
        </div>
        <h2 className="text-xl font-bold text-white mt-1.5">{title}</h2>
      </div>
      <div className="ml-15 pl-4 space-y-4" style={{ borderLeft: "2px solid rgba(124,58,237,0.2)" }}>
        {children}
      </div>
    </section>
  );
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="text-sm leading-7" style={{ color: "rgba(255,255,255,0.55)" }}>{children}</p>;
}

function UL({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2.5 text-sm leading-6" style={{ color: "rgba(255,255,255,0.55)" }}>
          <span className="mt-2 flex-shrink-0 w-1.5 h-1.5 rounded-full" style={{ background: "#7c3aed" }} />
          {item}
        </li>
      ))}
    </ul>
  );
}

function Highlight({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl p-4 text-sm leading-6" style={{ background: "rgba(124,58,237,0.08)", border: "1px solid rgba(124,58,237,0.18)", color: "rgba(255,255,255,0.65)" }}>
      {children}
    </div>
  );
}

export default function PrivacyPolicyPage() {
  const [active, setActive] = useState("s1");
  const observer = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    observer.current = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(e.target.id);
        }
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    SECTIONS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.current?.observe(el);
    });
    return () => observer.current?.disconnect();
  }, []);

  return (
    <div className="min-h-screen" style={{ background: "#080618" }}>

      {/* Nav */}
      <nav className="sticky top-0 z-50 px-6 py-4 flex items-center justify-between"
        style={{ background: "rgba(8,6,24,0.9)", borderBottom: "1px solid rgba(255,255,255,0.06)", backdropFilter: "blur(16px)" }}>
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ background: "rgba(124,58,237,0.3)", border: "1px solid rgba(124,58,237,0.4)" }}>
            <Shield size={14} className="text-purple-300" />
          </div>
          <span className="font-black text-sm tracking-widest text-white uppercase">EdvixPro</span>
        </Link>
        <Link href="/" className="flex items-center gap-1.5 text-xs font-medium transition-colors"
          style={{ color: "rgba(255,255,255,0.4)" }}
          onMouseEnter={e => (e.currentTarget.style.color = "rgba(255,255,255,0.9)")}
          onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,0.4)")}>
          <ArrowLeft size={13} /> Back to Home
        </Link>
      </nav>

      {/* Hero */}
      <div className="px-6 pt-14 pb-12 text-center relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none" style={{
          background: "radial-gradient(ellipse 70% 50% at 50% 0%, rgba(124,58,237,0.18) 0%, transparent 70%)"
        }} />
        <div className="relative">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold mb-5"
            style={{ background: "rgba(124,58,237,0.15)", border: "1px solid rgba(124,58,237,0.3)", color: "#a78bfa" }}>
            <Shield size={11} /> Legal Document
          </div>
          <h1 className="text-4xl sm:text-5xl font-black text-white mb-4 tracking-tight">Privacy Policy</h1>
          <p className="text-sm max-w-xl mx-auto mb-6" style={{ color: "rgba(255,255,255,0.45)" }}>
            We believe privacy is a right. This policy explains what data we collect, how we use it,
            and how we protect it.
          </p>
          <div className="inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-full"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.4)" }}>
            Last updated: June 29, 2025
          </div>
        </div>
      </div>

      {/* Body: sidebar + content */}
      <div className="max-w-6xl mx-auto px-6 pb-24 flex gap-10 items-start">

        {/* Sidebar TOC */}
        <aside className="hidden lg:block w-60 flex-shrink-0 sticky top-24">
          <p className="text-xs font-bold uppercase tracking-widest mb-4" style={{ color: "rgba(255,255,255,0.25)" }}>
            On This Page
          </p>
          <nav className="space-y-0.5">
            {SECTIONS.map(({ id, title }) => (
              <a key={id} href={`#${id}`}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all"
                style={{
                  color: active === id ? "#a78bfa" : "rgba(255,255,255,0.35)",
                  background: active === id ? "rgba(124,58,237,0.12)" : "transparent",
                }}>
                {active === id && <ChevronRight size={11} className="flex-shrink-0" />}
                {active !== id && <span className="w-3" />}
                {title}
              </a>
            ))}
          </nav>
        </aside>

        {/* Main content */}
        <main className="flex-1 space-y-14 min-w-0">

          <SectionBlock id="s1" num="01" title="Information We Collect">
            <P>We collect information that you provide directly, that is generated automatically as you use our services, or that we receive from third-party sources.</P>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: "rgba(255,255,255,0.3)" }}>Information you provide</p>
              <UL items={[
                "Account information (name, email address, phone number, institution name)",
                "Payment and billing details processed securely through our payment partners",
                "Student and staff data that you enter into the platform to manage your institution",
                "Communications you send to our support team",
              ]} />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: "rgba(255,255,255,0.3)" }}>Automatically collected data</p>
              <UL items={[
                "Usage data including pages visited, features used, and time spent on the platform",
                "Device information such as browser type, operating system, and IP address",
                "Log data including access times, error reports, and diagnostic information",
                "Cookies and similar tracking technologies (see Section 7)",
              ]} />
            </div>
          </SectionBlock>

          <SectionBlock id="s2" num="02" title="How We Use Your Information">
            <P>EdvixPro uses the information we collect to provide, maintain, and improve our services, and to communicate with you about your account and our offerings.</P>
            <UL items={[
              "Providing and operating the EdvixPro platform for your institution",
              "Processing payments and managing your subscription",
              "Sending transactional emails such as receipts, invoices, and account alerts",
              "Providing customer support and responding to your inquiries",
              "Analysing usage patterns to improve platform performance and features",
              "Detecting and preventing fraudulent activity or unauthorised access",
              "Complying with applicable legal and regulatory obligations",
            ]} />
            <Highlight>
              We do <strong style={{ color: "#c4b5fd" }}>not</strong> sell your personal information or the data of your students and staff to any third party, ever.
            </Highlight>
          </SectionBlock>

          <SectionBlock id="s3" num="03" title="Data Sharing & Disclosure">
            <P>We do not share your data with third parties except in the limited circumstances described below.</P>
            <UL items={[
              "Service providers who process data on our behalf under strict confidentiality agreements (e.g., cloud hosting, payment processors, email delivery)",
              "When required by law, regulation, court order, or governmental authority",
              "To protect the rights, property, or safety of EdvixPro, our users, or the public",
              "In connection with a merger, acquisition, or sale of assets — you will be notified in advance",
            ]} />
            <P>All third-party service providers are contractually required to handle your data in accordance with this policy and applicable data protection laws.</P>
          </SectionBlock>

          <SectionBlock id="s4" num="04" title="Data Security">
            <P>Protecting your data is one of our highest priorities. We implement industry-leading security measures across our infrastructure.</P>
            <UL items={[
              "TLS/SSL encryption for all data in transit",
              "AES-256 encryption for sensitive data at rest",
              "Role-based access control so only authorised personnel can access data",
              "Regular security audits and vulnerability assessments",
              "Multi-factor authentication available for all accounts",
              "Automated backups with point-in-time recovery",
            ]} />
            <Highlight>
              <strong style={{ color: "#c4b5fd" }}>Reporting a vulnerability:</strong> If you discover a security issue, please contact us at{" "}
              <span style={{ color: "#a78bfa" }}>security@edvixpro.com</span> before disclosing it publicly. We take all reports seriously and respond within 48 hours.
            </Highlight>
          </SectionBlock>

          <SectionBlock id="s5" num="05" title="Data Retention">
            <P>We retain your data for as long as your account is active or as needed to provide you with our services. When you close your account:</P>
            <UL items={[
              "Active account data is deleted within 30 days of account closure request",
              "Aggregated, anonymised usage statistics may be retained indefinitely for product improvement",
              "Financial records are retained for a minimum of 7 years to comply with accounting regulations",
              "Backup copies may persist for up to 90 days after deletion before being permanently purged",
            ]} />
            <P>You can request early deletion of your data at any time by contacting our support team.</P>
          </SectionBlock>

          <SectionBlock id="s6" num="06" title="Your Rights">
            <P>Depending on your location, you may have the following rights with respect to your personal information:</P>
            <UL items={[
              "Access — request a copy of the personal data we hold about you",
              "Correction — ask us to correct inaccurate or incomplete data",
              "Deletion — request that we delete your personal data",
              "Portability — receive your data in a structured, machine-readable format",
              "Restriction — ask us to limit how we use your data in certain circumstances",
              "Objection — object to our processing of your data for certain purposes",
            ]} />
            <P>To exercise any of these rights, please contact us at privacy@edvixpro.com. We will respond to verified requests within 30 days.</P>
          </SectionBlock>

          <SectionBlock id="s7" num="07" title="Cookies & Tracking">
            <P>We use cookies and similar technologies to provide a seamless experience and to understand how our platform is used.</P>
            <UL items={[
              "Essential cookies — required for the platform to function (cannot be disabled)",
              "Preference cookies — remember your settings and login state",
              "Analytics cookies — help us understand feature usage and page performance",
            ]} />
            <P>You can manage cookie preferences through your browser settings. Note that disabling essential cookies may affect platform functionality.</P>
          </SectionBlock>

          <SectionBlock id="s8" num="08" title="Children's Privacy">
            <P>EdvixPro is a platform designed for educational institutions. While student data (including minors) may be entered by school administrators, that data belongs to the institution, not to EdvixPro.</P>
            <UL items={[
              "Institutions are responsible for obtaining appropriate parental or guardian consent for any student data entered",
              "EdvixPro does not knowingly collect personal information directly from children under 13",
              "If we learn that a child under 13 has created an account directly, we will delete it promptly",
            ]} />
          </SectionBlock>

          <SectionBlock id="s9" num="09" title="International Transfers">
            <P>EdvixPro's infrastructure is hosted in secure data centres. If your data is transferred internationally, we ensure appropriate safeguards are in place:</P>
            <UL items={[
              "Standard contractual clauses approved by relevant data protection authorities",
              "Transfers only to countries with an adequate level of data protection",
              "Data processing agreements with all international service providers",
            ]} />
          </SectionBlock>

          <SectionBlock id="s10" num="10" title="Changes to This Policy">
            <P>We may update this Privacy Policy from time to time to reflect changes in our practices, technology, or legal requirements.</P>
            <UL items={[
              "Material changes will be communicated via email and a notice on the platform at least 14 days in advance",
              "Continued use of EdvixPro after the effective date constitutes acceptance of the revised policy",
              "Previous versions of this policy are available on request",
            ]} />
          </SectionBlock>

          <SectionBlock id="s11" num="11" title="Contact Us">
            <P>If you have any questions about this Privacy Policy or how we handle your data, please get in touch:</P>
            <div className="rounded-2xl p-6 space-y-3"
              style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold uppercase tracking-wider w-24" style={{ color: "rgba(255,255,255,0.3)" }}>Company</span>
                <span className="text-sm text-white">EdvixPro Technologies</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold uppercase tracking-wider w-24" style={{ color: "rgba(255,255,255,0.3)" }}>Email</span>
                <a href="mailto:privacy@edvixpro.com" className="text-sm" style={{ color: "#a78bfa" }}>privacy@edvixpro.com</a>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold uppercase tracking-wider w-24" style={{ color: "rgba(255,255,255,0.3)" }}>Website</span>
                <a href="https://edvixpro.com" className="text-sm" style={{ color: "#a78bfa" }}>edvixpro.com</a>
              </div>
            </div>
          </SectionBlock>

        </main>
      </div>

      {/* Footer */}
      <footer className="px-6 py-10 text-center" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
        <p className="text-xs mb-3" style={{ color: "rgba(255,255,255,0.2)" }}>
          &copy; {new Date().getFullYear()} EdvixPro Technologies. All rights reserved.
        </p>
        <div className="flex justify-center gap-6">
          <Link href="/privacy" className="text-xs transition-colors" style={{ color: "rgba(255,255,255,0.35)" }}
            onMouseEnter={e => (e.currentTarget.style.color = "#a78bfa")}
            onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,0.35)")}>
            Privacy Policy
          </Link>
          <Link href="/terms" className="text-xs transition-colors" style={{ color: "rgba(255,255,255,0.35)" }}
            onMouseEnter={e => (e.currentTarget.style.color = "#a78bfa")}
            onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,0.35)")}>
            Terms of Service
          </Link>
          <Link href="/" className="text-xs transition-colors" style={{ color: "rgba(255,255,255,0.35)" }}
            onMouseEnter={e => (e.currentTarget.style.color = "#a78bfa")}
            onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,0.35)")}>
            Home
          </Link>
        </div>
      </footer>
    </div>
  );
}
