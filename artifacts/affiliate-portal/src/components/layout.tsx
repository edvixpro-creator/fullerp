import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAffiliateAuth } from "@/contexts/auth-context";
import { logoutAffiliate } from "@/lib/affiliate-auth";
import {
  LayoutDashboard,
  Link as LinkIcon,
  Users,
  BadgeDollarSign,
  Wallet,
  Settings,
  Menu,
  FolderOpen,
  TrendingUp,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const navigation = [
  { name: "Dashboard",    href: "/",            icon: LayoutDashboard },
  { name: "Referral Link",href: "/referral",    icon: LinkIcon },
  { name: "My Leads",    href: "/leads",       icon: Users },
  { name: "Commissions", href: "/commissions", icon: BadgeDollarSign },
  { name: "Wallet",      href: "/wallet",      icon: Wallet },
  { name: "Resources",   href: "/resources",   icon: FolderOpen },
  { name: "Profile",     href: "/profile",     icon: Settings },
];

function NavLinks({ onClose }: { onClose?: () => void }) {
  const [location] = useLocation();
  return (
    <>
      {navigation.map((item) => {
        const isActive = location === item.href;
        return (
          <Link key={item.name} href={item.href}>
            <div
              onClick={onClose}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                isActive
                  ? "bg-white/15 text-white shadow-sm"
                  : "text-slate-400 hover:text-white hover:bg-white/8"
              }`}
            >
              <div className={`flex h-7 w-7 items-center justify-center rounded-lg transition-all ${
                isActive ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/40" : "text-slate-400"
              }`}>
                <item.icon className="h-4 w-4" />
              </div>
              {item.name}
              {isActive && <div className="ml-auto h-1.5 w-1.5 rounded-full bg-indigo-400" />}
            </div>
          </Link>
        );
      })}
    </>
  );
}

function SignOutButton() {
  const { logout } = useAffiliateAuth();
  return (
    <button
      type="button"
      onClick={() => { logout(); logoutAffiliate(); }}
      className="flex items-center gap-2 text-xs text-slate-400 hover:text-white transition-colors"
    >
      <LogOut size={13} />
      Sign out
    </button>
  );
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const SidebarContent = ({ onClose }: { onClose?: () => void }) => (
    <div className="flex h-full flex-col bg-slate-900">
      <div className="flex h-16 items-center gap-3 px-5 border-b border-white/8">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/30">
          <TrendingUp className="h-4 w-4 text-white" />
        </div>
        <div>
          <span className="text-sm font-bold text-white">EdvixPro</span>
          <span className="ml-1.5 text-xs font-medium text-indigo-400 bg-indigo-500/15 px-1.5 py-0.5 rounded-md">Affiliate</span>
        </div>
      </div>

      <div className="flex-1 overflow-auto py-4 px-3">
        <p className="px-2 mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-600">Menu</p>
        <nav className="flex flex-col gap-0.5">
          <NavLinks onClose={onClose} />
        </nav>
      </div>

      <div className="border-t border-white/8 p-4">
        <div className="flex items-center gap-3 rounded-xl p-2">
          <div className="flex flex-col min-w-0 flex-1">
            <span className="text-sm font-medium text-white truncate">My Account</span>
            <span className="text-xs text-slate-500">Manage profile</span>
          </div>
          <SignOutButton />
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-[100dvh] w-full bg-slate-50">
      <aside className="hidden w-60 flex-shrink-0 lg:flex flex-col">
        <div className="fixed top-0 left-0 h-full w-60">
          <SidebarContent />
        </div>
      </aside>

      <div className="flex flex-1 flex-col min-w-0">
        <header className="flex h-14 items-center gap-4 border-b bg-white px-4 lg:hidden shadow-sm">
          <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="shrink-0">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex flex-col w-60 p-0 bg-slate-900 border-r-0">
              <SidebarContent onClose={() => setIsMobileMenuOpen(false)} />
            </SheetContent>
          </Sheet>
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-indigo-500 to-violet-600">
              <TrendingUp className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="font-bold text-sm text-slate-800">EdvixPro Affiliate</span>
          </div>
          <div className="ml-auto">
            <SignOutButton />
          </div>
        </header>

        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
