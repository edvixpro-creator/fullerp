import { lazy, Suspense, useState, useEffect } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

// ── Lazy-loaded pages ── loaded on demand, not in the initial bundle
const LandingPage        = lazy(() => import("@/pages/LandingPage"));
const BlogPage           = lazy(() => import("@/pages/BlogPage"));
const BlogPostPage       = lazy(() => import("@/pages/BlogPostPage"));
const PortalLoginPage    = lazy(() => import("@/pages/PortalLoginPage"));
const OwnerLoginPage     = lazy(() => import("@/pages/OwnerLoginPage"));
const PartnerLoginPage   = lazy(() => import("@/pages/PartnerLoginPage"));
const PartnerPage        = lazy(() => import("@/pages/PartnerPage"));
const ContactPage        = lazy(() => import("@/pages/ContactPage"));
const CmsContentPage     = lazy(() => import("@/pages/CmsContentPage"));
const AboutPage          = lazy(() => import("@/pages/AboutPage"));
const PrivacyPolicyPage  = lazy(() => import("@/pages/PrivacyPolicyPage"));
const TermsOfServicePage = lazy(() => import("@/pages/TermsOfServicePage"));

function PageSpinner() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950">
      <div className="w-8 h-8 rounded-full border-2 border-purple-500 border-t-transparent animate-spin" />
    </div>
  );
}

function BrandingMeta() {
  useEffect(() => {
    fetch("/api/public/cms/page-settings")
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        const branding = data?.branding;
        if (!branding) return;
        if (branding.faviconUrl) {
          let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
          if (!link) {
            link = document.createElement("link");
            link.rel = "icon";
            document.head.appendChild(link);
          }
          link.href = branding.faviconUrl;
          link.type = branding.faviconUrl.endsWith(".svg") ? "image/svg+xml"
            : branding.faviconUrl.endsWith(".ico") ? "image/x-icon"
            : "image/png";
        }
        if (branding.siteTitle) {
          document.title = branding.siteTitle;
        }
      })
      .catch(() => {});
  }, []);
  return null;
}

function MaintenancePage({ message, estimatedTime }: { message: string; estimatedTime?: string }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 text-white px-6">
      <div className="max-w-lg w-full text-center space-y-8">
        <div className="flex justify-center">
          <div className="w-20 h-20 rounded-2xl bg-white/10 backdrop-blur flex items-center justify-center border border-white/20 shadow-xl">
            <svg className="w-10 h-10 text-purple-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085m-1.745 1.437L5.909 7.5H4.5L2.25 3.75l1.5-1.5L7.5 4.5v1.409l4.26 4.26m-1.745 1.437l1.745-1.437m6.615 8.206L15.75 15.75M4.867 19.125h.008v.008h-.008v-.008z" />
            </svg>
          </div>
        </div>
        <div className="space-y-3">
          <div className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30 uppercase tracking-wider">
            Under Maintenance
          </div>
          <h1 className="text-3xl font-bold tracking-tight">We'll be back soon</h1>
          <p className="text-slate-300 text-base leading-relaxed">
            {message || "We're upgrading EdvixPro for a better experience. We'll be back shortly."}
          </p>
          {estimatedTime && (
            <p className="text-purple-300 text-sm font-medium">⏱ {estimatedTime}</p>
          )}
        </div>
        <div className="border-t border-white/10 pt-6">
          <p className="text-slate-400 text-sm">
            Need urgent help? Email us at{" "}
            <a href="mailto:hello@edvixpro.com" className="text-purple-300 hover:text-purple-200 underline underline-offset-2">
              hello@edvixpro.com
            </a>
          </p>
        </div>
        <div className="flex items-center justify-center gap-2 opacity-50">
          <div className="w-6 h-6 rounded bg-white/10 flex items-center justify-center">
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
          </div>
          <span className="text-xs font-semibold tracking-wide text-white/60">EdvixPro</span>
        </div>
      </div>
    </div>
  );
}

function Router() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Switch>
        <Route path="/"             component={LandingPage} />
        <Route path="/login"        component={PortalLoginPage} />
        <Route path="/owner-login"  component={OwnerLoginPage} />
        <Route path="/partner-login" component={PartnerLoginPage} />
        <Route path="/blog"         component={BlogPage} />
        <Route path="/blog/:id"     component={BlogPostPage} />
        <Route path="/partner"      component={PartnerPage} />
        <Route path="/contact"      component={ContactPage} />
        <Route path="/about"        component={AboutPage} />
        <Route path="/privacy"      component={PrivacyPolicyPage} />
        <Route path="/terms"        component={TermsOfServicePage} />
        <Route path="/careers">{() => <CmsContentPage pageKey="page_careers" />}</Route>
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function MaintenanceGate({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<"loading" | "live" | "maintenance">("loading");
  const [maintSettings, setMaintSettings] = useState<{ message?: string; estimatedTime?: string }>({});

  useEffect(() => {
    fetch("/api/public/cms/page-settings")
      .then(r => r.ok ? r.json() : {})
      .then(data => {
        const maint = data?.settings_maintenance ?? {};
        if (maint.enabled) {
          setMaintSettings({ message: maint.message, estimatedTime: maint.estimatedTime });
          setStatus("maintenance");
        } else {
          setStatus("live");
        }
      })
      .catch(() => setStatus("live"));
  }, []);

  if (status === "loading") return <PageSpinner />;
  if (status === "maintenance") return <MaintenancePage message={maintSettings.message ?? ""} estimatedTime={maintSettings.estimatedTime} />;
  return <>{children}</>;
}

function App() {
  return (
    <TooltipProvider>
      <BrandingMeta />
      <MaintenanceGate>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
      </MaintenanceGate>
      <Toaster />
    </TooltipProvider>
  );
}

export default App;
