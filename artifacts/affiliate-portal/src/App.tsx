import { useEffect } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { setAuthTokenGetter } from "@workspace/api-client-react";

import { AuthProvider } from "@/contexts/auth-context";
import { getAffToken } from "@/lib/affiliate-auth";
import { AuthGuard } from "@/components/auth-guard";
import LoginPage from "@/pages/login";
import RegisterPage from "@/pages/register";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Referral from "@/pages/referral";
import Profile from "@/pages/profile";
import Leads from "@/pages/leads";
import Commissions from "@/pages/commissions";
import Wallet from "@/pages/wallet";
import Resources from "@/pages/resources";

setAuthTokenGetter(getAffToken);

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/">
        <AuthGuard><Dashboard /></AuthGuard>
      </Route>
      <Route path="/referral">
        <AuthGuard><Referral /></AuthGuard>
      </Route>
      <Route path="/profile">
        <AuthGuard><Profile /></AuthGuard>
      </Route>
      <Route path="/leads">
        <AuthGuard><Leads /></AuthGuard>
      </Route>
      <Route path="/commissions">
        <AuthGuard><Commissions /></AuthGuard>
      </Route>
      <Route path="/wallet">
        <AuthGuard><Wallet /></AuthGuard>
      </Route>
      <Route path="/resources">
        <AuthGuard><Resources /></AuthGuard>
      </Route>
      <Route path="/login">
        <LoginPage />
      </Route>
      <Route path="/register">
        <RegisterPage />
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function BrandingMeta() {
  useEffect(() => {
    fetch("/api/public/cms/page-settings")
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        const b = data?.branding;
        if (!b) return;
        if (b.faviconUrl) {
          let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
          if (!link) { link = document.createElement("link"); link.rel = "icon"; document.head.appendChild(link); }
          link.href = b.faviconUrl;
          link.type = b.faviconUrl.endsWith(".svg") ? "image/svg+xml" : b.faviconUrl.endsWith(".ico") ? "image/x-icon" : "image/png";
        }
        if (b.siteTitle) document.title = b.siteTitle;
      })
      .catch(() => {});
  }, []);
  return null;
}

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <BrandingMeta />
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </AuthProvider>
  );
}

export default App;
