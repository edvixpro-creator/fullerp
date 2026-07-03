import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { ArrowLeft, FileText, ChevronRight } from "lucide-react";

const SECTIONS = [
  { id: "s1",  title: "Acceptance of Terms" },
  { id: "s2",  title: "Description of Service" },
  { id: "s3",  title: "Account Registration" },
  { id: "s4",  title: "Subscription & Billing" },
  { id: "s5",  title: "Acceptable Use" },
  { id: "s6",  title: "Intellectual Property" },
  { id: "s7",  title: "Data Ownership & Privacy" },
  { id: "s8",  title: "Uptime & Service Levels" },
  { id: "s9",  title: "Disclaimers" },
  { id: "s10", title: "Limitation of Liability" },
  { id: "s11", title: "Termination" },
  { id: "s12", title: "Governing Law" },
  { id: "s13", title: "Contact Information" },
];

function SectionBlock({ id, num, title, children }: { id: string; num: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24">
      <div className="flex items-start gap-5 mb-5">
        <div className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black"
          style={{ background: "rgba(16,185,129,0.12)", color: "#6ee7b7", border: "1px solid rgba(16,185,129,0.22)" }}>
          {num}
        </div>
        <h2 className="text-xl font-bold text-white mt-1.5">{title}</h2>
      </div>
      <div className="space-y-4" style={{ paddingLeft: "60px" }}>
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
          <span className="mt-2 flex-shrink-0 w-1.5 h-1.5 rounded-full" style={{ background: "#10b981" }} />
          {item}
        </li>
      ))}
    </ul>
  );
}

function Warning({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl p-4 text-sm leading-6" style={{ background: "rgba(245,158,11,0.07)", border: "1px solid rgba(245,158,11,0.18)", color: "rgba(255,255,255,0.6)" }}>
      {children}
    </div>
  );
}

function Info({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl p-4 text-sm leading-6" style={{ background: "rgba(16,185,129,0.07)", border: "1px solid rgba(16,185,129,0.18)", color: "rgba(255,255,255,0.6)" }}>
      {children}
    </div>
  );
}

export default function TermsOfServicePage() {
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
    <div className="min-h-screen" style={{ background: "#060e14" }}>

      {/* Nav */}
      <nav className="sticky top-0 z-50 px-6 py-4 flex items-center justify-between"
        style={{ background: "rgba(6,14,20,0.9)", borderBottom: "1px solid rgba(255,255,255,0.06)", backdropFilter: "blur(16px)" }}>
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ background: "rgba(16,185,129,0.2)", border: "1px solid rgba(16,185,129,0.3)" }}>
            <FileText size={14} className="text-emerald-300" />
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
          background: "radial-gradient(ellipse 70% 50% at 50% 0%, rgba(16,185,129,0.12) 0%, transparent 70%)"
        }} />
        <div className="relative">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold mb-5"
            style={{ background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.25)", color: "#6ee7b7" }}>
            <FileText size={11} /> Legal Document
          </div>
          <h1 className="text-4xl sm:text-5xl font-black text-white mb-4 tracking-tight">Terms of Service</h1>
          <p className="text-sm max-w-xl mx-auto mb-6" style={{ color: "rgba(255,255,255,0.45)" }}>
            These terms govern your use of EdvixPro. Please read them carefully before using our platform.
          </p>
          <div className="inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-full"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.4)" }}>
            Last updated: June 29, 2025
          </div>
        </div>
      </div>

      {/* Body */}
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
                  color: active === id ? "#6ee7b7" : "rgba(255,255,255,0.35)",
                  background: active === id ? "rgba(16,185,129,0.1)" : "transparent",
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

          <SectionBlock id="s1" num="01" title="Acceptance of Terms">
            <P>By accessing or using EdvixPro ("the Service", "the Platform"), you ("User", "Customer", "You") agree to be bound by these Terms of Service ("Terms"). These Terms apply to all users including school administrators, staff, and platform owners.</P>
            <Warning>
              <strong style={{ color: "#fcd34d" }}>Important:</strong> If you do not agree to these Terms, you must not access or use EdvixPro. Continued use after any modification to these Terms constitutes acceptance of the revised Terms.
            </Warning>
            <P>These Terms form a legally binding agreement between you and EdvixPro Technologies. If you are agreeing on behalf of an institution, you represent that you have the authority to bind that institution.</P>
          </SectionBlock>

          <SectionBlock id="s2" num="02" title="Description of Service">
            <P>EdvixPro is a cloud-based School Management System (ERP) offering tools for student management, admissions, attendance, timetabling, examination management, fee collection, HR, payroll, communication, and more.</P>
            <UL items={[
              "The Service is provided on a subscription basis via edvixpro.com",
              "Features and modules may vary by subscription tier",
              "We reserve the right to update, modify, or discontinue features with reasonable notice",
              "EdvixPro may offer additional services or integrations, subject to separate terms",
            ]} />
            <Info>
              EdvixPro is designed for educational institutions operating in Pakistan and internationally. Some features may be region-specific.
            </Info>
          </SectionBlock>

          <SectionBlock id="s3" num="03" title="Account Registration">
            <P>To use EdvixPro, you must create an account. You agree to:</P>
            <UL items={[
              "Provide accurate, current, and complete registration information",
              "Maintain and update your account information as needed",
              "Keep your login credentials secure and confidential",
              "Notify us immediately at support@edvixpro.com if you suspect unauthorised access",
              "Be responsible for all activity that occurs under your account",
            ]} />
            <P>We reserve the right to terminate or suspend accounts that violate these Terms, provide false information, or engage in harmful behaviour.</P>
          </SectionBlock>

          <SectionBlock id="s4" num="04" title="Subscription & Billing">
            <P>Access to EdvixPro's full features requires a paid subscription. Billing terms are as follows:</P>
            <UL items={[
              "Subscriptions are billed on a monthly or annual basis, as selected at sign-up",
              "Prices are listed on our pricing page and may be updated with 30 days' notice",
              "Payments are due at the start of each billing period",
              "All fees are exclusive of applicable taxes unless stated otherwise",
              "Annual subscriptions are non-refundable after the first 14 days",
              "Monthly subscriptions may be cancelled at any time; no refund for the current period",
            ]} />
            <Warning>
              <strong style={{ color: "#fcd34d" }}>Late payment:</strong> If payment is overdue, we may suspend your account after a 7-day grace period. Data is retained for 30 days after suspension before deletion.
            </Warning>
          </SectionBlock>

          <SectionBlock id="s5" num="05" title="Acceptable Use">
            <P>You agree to use EdvixPro only for lawful educational management purposes. You must not:</P>
            <UL items={[
              "Violate any applicable local, national, or international laws or regulations",
              "Upload or transmit malicious code, viruses, or harmful content",
              "Attempt to gain unauthorised access to any part of the platform or other users' accounts",
              "Use the platform to harass, abuse, or harm any individual",
              "Reverse-engineer, decompile, or attempt to extract the source code of the Service",
              "Scrape, crawl, or systematically extract data from the platform without written consent",
              "Resell or sublicense access to the Service without authorisation",
              "Use the platform for purposes unrelated to school management",
            ]} />
            <P>Violation of these rules may result in immediate account suspension without refund.</P>
          </SectionBlock>

          <SectionBlock id="s6" num="06" title="Intellectual Property">
            <P>All intellectual property rights in the EdvixPro platform, including software, design, trademarks, and documentation, are owned by EdvixPro Technologies or its licensors.</P>
            <UL items={[
              "These Terms do not grant you any ownership rights in the platform",
              "You are granted a limited, non-exclusive, non-transferable licence to use the Service during your subscription",
              "Your institution's data uploaded to the platform remains your property at all times",
              "You grant EdvixPro a limited licence to use your data solely to provide the Service",
              "EdvixPro name, logo, and product names are trademarks of EdvixPro Technologies",
            ]} />
          </SectionBlock>

          <SectionBlock id="s7" num="07" title="Data Ownership & Privacy">
            <P>You own all data you input into EdvixPro. We act as a data processor on your behalf. Our full data handling practices are detailed in our Privacy Policy.</P>
            <UL items={[
              "Student and staff data belongs to your institution, not to EdvixPro",
              "We process your data only as instructed and in accordance with our Privacy Policy",
              "Upon account closure, data is deleted within 30 days",
              "You may export your data at any time via the platform's export features",
            ]} />
            <Info>
              By using EdvixPro to manage student data, you confirm that you have obtained all necessary consents and are compliant with applicable education and data protection laws.
            </Info>
          </SectionBlock>

          <SectionBlock id="s8" num="08" title="Uptime & Service Levels">
            <P>EdvixPro targets 99.5% monthly uptime. We schedule maintenance during low-traffic hours and will provide at least 24 hours' advance notice for planned downtime exceeding 30 minutes.</P>
            <UL items={[
              "Uptime is calculated excluding scheduled maintenance and force majeure events",
              "We do not guarantee uninterrupted access in all circumstances",
              "Status updates during incidents are published at status.edvixpro.com",
              "Service credits for significant outages may be offered at our discretion",
            ]} />
          </SectionBlock>

          <SectionBlock id="s9" num="09" title="Disclaimers">
            <P>The EdvixPro platform is provided "as is" and "as available" without warranties of any kind, either express or implied, including but not limited to:</P>
            <UL items={[
              "Implied warranties of merchantability or fitness for a particular purpose",
              "Warranties that the Service will be error-free or uninterrupted",
              "Warranties regarding the accuracy or completeness of content on the platform",
            ]} />
            <P>Some jurisdictions do not allow the exclusion of certain warranties, so some of the above exclusions may not apply to you.</P>
          </SectionBlock>

          <SectionBlock id="s10" num="10" title="Limitation of Liability">
            <P>To the fullest extent permitted by applicable law, EdvixPro Technologies shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of the Service.</P>
            <Warning>
              <strong style={{ color: "#fcd34d" }}>Maximum liability:</strong> EdvixPro's total cumulative liability to you for any claims arising from these Terms or your use of the Service shall not exceed the total fees paid by you in the 3 months preceding the claim.
            </Warning>
            <P>This limitation applies regardless of the form of action, whether in contract, tort, negligence, or otherwise, even if we have been advised of the possibility of such damages.</P>
          </SectionBlock>

          <SectionBlock id="s11" num="11" title="Termination">
            <P>Either party may terminate the agreement under the following conditions:</P>
            <UL items={[
              "You may cancel your subscription at any time through your account settings",
              "We may terminate your account immediately for material breach of these Terms",
              "We may terminate the Service with 30 days' notice for any other reason",
              "Upon termination, your access will cease and data will be deleted per Section 7",
            ]} />
            <P>Sections 6, 9, 10, and 12 survive termination of these Terms.</P>
          </SectionBlock>

          <SectionBlock id="s12" num="12" title="Governing Law">
            <P>These Terms shall be governed by and construed in accordance with the laws of Pakistan, without regard to its conflict of law provisions.</P>
            <UL items={[
              "Any disputes arising from these Terms shall be resolved in the courts of Lahore, Pakistan",
              "If any provision is found to be unenforceable, the remaining provisions continue in full effect",
              "These Terms constitute the entire agreement between you and EdvixPro regarding the Service",
              "Our failure to enforce any provision is not a waiver of our right to enforce it in the future",
            ]} />
          </SectionBlock>

          <SectionBlock id="s13" num="13" title="Contact Information">
            <P>For questions about these Terms, please contact us:</P>
            <div className="rounded-2xl p-6 space-y-3"
              style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold uppercase tracking-wider w-24" style={{ color: "rgba(255,255,255,0.3)" }}>Company</span>
                <span className="text-sm text-white">EdvixPro Technologies</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold uppercase tracking-wider w-24" style={{ color: "rgba(255,255,255,0.3)" }}>Legal</span>
                <a href="mailto:legal@edvixpro.com" className="text-sm" style={{ color: "#6ee7b7" }}>legal@edvixpro.com</a>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold uppercase tracking-wider w-24" style={{ color: "rgba(255,255,255,0.3)" }}>Support</span>
                <a href="mailto:support@edvixpro.com" className="text-sm" style={{ color: "#6ee7b7" }}>support@edvixpro.com</a>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold uppercase tracking-wider w-24" style={{ color: "rgba(255,255,255,0.3)" }}>Website</span>
                <a href="https://edvixpro.com" className="text-sm" style={{ color: "#6ee7b7" }}>edvixpro.com</a>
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
            onMouseEnter={e => (e.currentTarget.style.color = "#6ee7b7")}
            onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,0.35)")}>
            Privacy Policy
          </Link>
          <Link href="/terms" className="text-xs transition-colors" style={{ color: "rgba(255,255,255,0.35)" }}
            onMouseEnter={e => (e.currentTarget.style.color = "#6ee7b7")}
            onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,0.35)")}>
            Terms of Service
          </Link>
          <Link href="/" className="text-xs transition-colors" style={{ color: "rgba(255,255,255,0.35)" }}
            onMouseEnter={e => (e.currentTarget.style.color = "#6ee7b7")}
            onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,0.35)")}>
            Home
          </Link>
        </div>
      </footer>
    </div>
  );
}
