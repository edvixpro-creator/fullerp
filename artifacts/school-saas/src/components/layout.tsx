import React, { useState, useEffect, useRef, useCallback } from "react";
import { Link, useLocation } from "wouter";
import AIAssistant from "@/components/AIAssistant";
import { UserButton } from "@clerk/react";
import { usePoPreview } from "@/contexts/po-preview-context";
import { useGetMe, getGetMeQueryKey, useSetContext, useListSchools, getListSchoolsQueryKey, SetContextInputViewAsRole, type SetContextInput, useGetSchoolSubscription, getGetSchoolSubscriptionQueryKey } from "@workspace/api-client-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTheme } from "@/contexts/theme-context";
import { useModuleVisibility } from "@/contexts/module-visibility-context";
import { SessionProvider, useSession } from "@/contexts/session-context";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent
} from "@/components/ui/sidebar";
import {
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  LayoutDashboard,
  Users,
  School,
  Receipt,
  GraduationCap,
  Calendar,
  MessageSquare,
  ShieldAlert,
  Megaphone,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  UserCheck,
  BookOpen,
  UserX,
  UserMinus,
  BookMarked,
  PieChart,
  Award,
  IdCard,
  Settings,
  Rocket,
  FileText,
  ClipboardList,
  CalendarCheck,
  ClipboardCheck,
  List,
  LayoutGrid,
  CircleDollarSign,
  Lock,
  Printer,
  PlusCircle,
  Mail,
  Smartphone,
  FilePen,
  BarChart2,
  CalendarDays,
  CalendarClock,
  Phone,
  MapPin,
  Bell,
  Layers,
  AlertTriangle,
  Tag,
  Sparkles,
  RotateCcw,
  Wallet,
  TrendingDown,
  Share2,
  ToggleLeft,
  Bot,
  Zap,
  CreditCard,
  User,
  Shield,
  PiggyBank,
  Package,
  ArrowRight,
  Star,
  TrendingUp,
  Download,
  Activity,
  Building2,
  AlertCircle,
  TreePine,
  Target,
  Globe,
  Bus,
  Sun,
  Moon,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";


const PORTAL_ROLES_WITH_NOTIFICATIONS = ["student", "parent", "teacher"];
const PORTAL_ROLES = ["student", "parent", "teacher"];

function ModulesUpdatedBanner() {
  const { showModulesUpdatedNotice, dismissModulesUpdatedNotice } = useModuleVisibility();
  if (!showModulesUpdatedNotice) return null;
  return (
    <div className="flex items-center gap-3 px-4 py-2.5 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg mb-4 text-sm text-blue-800 dark:text-blue-200">
      <Bell className="w-4 h-4 shrink-0 text-blue-500 dark:text-blue-400" />
      <span className="flex-1">Some modules have been updated by your school admin.</span>
      <button
        onClick={dismissModulesUpdatedNotice}
        className="shrink-0 text-blue-500 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors font-medium"
        aria-label="Dismiss"
      >
        Dismiss
      </button>
    </div>
  );
}

type NotifItem = {
  id: string;
  type: "announcement" | "activity";
  title: string;
  body: string;
  audience: string;
  channel: string | null;
  createdAt: string;
  isRead: boolean;
};

function timeAgoShort(dateStr: string | Date) {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function NotificationBell({ me }: { me: any }) {
  const isPortalRole = PORTAL_ROLES_WITH_NOTIFICATIONS.includes(me.activeRole ?? "");
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();

  const { data: countData } = useQuery<{ unread: number }>({
    queryKey: ["portal-notification-count", me.activeRole, me.activeSchoolId],
    queryFn: async () => {
      const r = await fetch("/api/portal/notification-count");
      if (!r.ok) return { unread: 0 };
      return r.json();
    },
    enabled: isPortalRole && !!me.activeSchoolId,
    refetchInterval: 60_000,
  });

  const { data: listData, refetch: refetchList, isFetching } = useQuery<{ items: NotifItem[] }>({
    queryKey: ["portal-notifications-list", me.activeRole, me.activeSchoolId],
    queryFn: async () => {
      const r = await fetch("/api/portal/notifications");
      if (!r.ok) return { items: [] };
      return r.json();
    },
    enabled: false,
    staleTime: 0,
  });

  useEffect(() => {
    if (open && isPortalRole && me.activeSchoolId) {
      refetchList();
    }
  }, [open, isPortalRole, me.activeSchoolId]);

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  const unread = countData?.unread ?? 0;
  const items = listData?.items ?? [];

  const invalidateAll = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["portal-notification-count"] });
    queryClient.invalidateQueries({ queryKey: ["portal-notifications-list"] });
    queryClient.invalidateQueries({ queryKey: ["portal-notification-read-ids"] });
  }, [queryClient]);

  const markAnnouncementRead = useCallback(async (id: string) => {
    try {
      await fetch(`/api/portal/notifications/${id}/read`, { method: "POST" });
      invalidateAll();
    } catch {}
  }, [invalidateAll]);

  const markActivityRead = useCallback(async (logId: string) => {
    try {
      await fetch(`/api/portal/notifications/activity/${logId}/read`, { method: "POST" });
      invalidateAll();
    } catch {}
  }, [invalidateAll]);

  const handleItemClick = useCallback(async (item: NotifItem) => {
    if (!item.isRead) {
      if (item.type === "announcement") {
        await markAnnouncementRead(item.id);
      } else {
        const logId = item.id.replace(/^log-/, "");
        await markActivityRead(logId);
      }
    }
    setOpen(false);
    navigate("/announcements");
  }, [markAnnouncementRead, markActivityRead, navigate]);

  const markAllRead = useCallback(async () => {
    const unread = items.filter((i) => !i.isRead);
    if (!unread.length) return;
    await Promise.allSettled(
      unread.map((i) => {
        if (i.type === "announcement") {
          return fetch(`/api/portal/notifications/${i.id}/read`, { method: "POST" });
        } else {
          const logId = i.id.replace(/^log-/, "");
          return fetch(`/api/portal/notifications/activity/${logId}/read`, { method: "POST" });
        }
      }),
    );
    invalidateAll();
  }, [items, invalidateAll]);

  if (!isPortalRole) {
    return (
      <Link href="/announcements">
        <button className="relative p-1.5 rounded-md text-white/70 hover:text-white hover:bg-white/10 transition-colors" title="Announcements">
          <Bell className="w-5 h-5" />
        </button>
      </Link>
    );
  }

  return (
    <div ref={dropdownRef} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative p-1.5 rounded-md text-white/70 hover:text-white hover:bg-white/10 transition-colors"
        title="Notifications"
      >
        <Bell className="w-5 h-5" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white leading-none">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 z-50 rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-xl overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#1e3a5f]" />
              <span className="text-sm font-semibold text-gray-900 dark:text-white">Notifications</span>
              {unread > 0 && (
                <span className="inline-flex items-center justify-center h-5 min-w-5 px-1.5 rounded-full bg-red-500 text-[10px] font-bold text-white">
                  {unread}
                </span>
              )}
            </div>
            {unread > 0 && (
              <button
                onClick={markAllRead}
                className="text-xs text-[#1e3a5f] font-medium hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-96 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-700">
            {isFetching && items.length === 0 ? (
              <div className="py-8 flex flex-col items-center gap-2 text-sm text-muted-foreground">
                <span className="w-5 h-5 border-2 border-gray-300 border-t-[#1e3a5f] rounded-full animate-spin" />
                <span>Loading…</span>
              </div>
            ) : items.length === 0 ? (
              <div className="py-10 flex flex-col items-center gap-2 text-sm text-muted-foreground">
                <Bell className="w-8 h-8 text-gray-300" />
                <span>No notifications yet</span>
              </div>
            ) : (
              items.map((item) => {
                const isActivity = item.type === "activity";
                const ChannelIcon = item.channel === "sms" ? Smartphone : Mail;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleItemClick(item)}
                    className={`w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${!item.isRead ? "bg-[#1e3a5f]/[0.03] dark:bg-blue-900/10" : ""}`}
                  >
                    <div className="flex items-start gap-2.5">
                      {isActivity ? (
                        <span className={`mt-0.5 shrink-0 w-5 h-5 rounded-full flex items-center justify-center ${item.channel === "sms" ? "bg-green-100 dark:bg-green-900/40" : "bg-blue-100 dark:bg-blue-900/40"}`}>
                          <ChannelIcon className={`w-3 h-3 ${item.channel === "sms" ? "text-green-600 dark:text-green-400" : "text-blue-600 dark:text-blue-400"}`} />
                        </span>
                      ) : (
                        <span className={`mt-1.5 shrink-0 w-2 h-2 rounded-full ${!item.isRead ? "bg-[#1e3a5f]" : "bg-transparent"}`} />
                      )}
                      <div className="flex-1 min-w-0">
                        {isActivity ? (
                          <>
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wide leading-none mb-0.5">
                              {item.channel === "sms" ? "SMS" : "Email"} delivered
                            </p>
                            <p className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">
                              {item.body}
                            </p>
                          </>
                        ) : (
                          <>
                            <p className={`text-sm leading-snug truncate ${!item.isRead ? "font-semibold text-gray-900 dark:text-white" : "font-medium text-gray-700 dark:text-gray-300"}`}>
                              {item.title}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-300 mt-0.5 line-clamp-2 leading-relaxed">
                              {item.body}
                            </p>
                          </>
                        )}
                        <p className="text-[11px] text-gray-400 dark:text-gray-300 mt-1">
                          {timeAgoShort(item.createdAt)}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50 px-4 py-2.5">
            <Link href="/announcements" onClick={() => setOpen(false)}>
              <span className="text-xs font-medium text-[#1e3a5f] hover:underline cursor-pointer">
                View all announcements →
              </span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

function UnpaidInvoiceWarning({ schoolId }: { schoolId: string }) {
  const { data: sub } = useGetSchoolSubscription({ query: { queryKey: getGetSchoolSubscriptionQueryKey(), retry: false } });
  const unpaidCount = (sub?.invoices ?? []).filter((i) => i.status === "unpaid").length;
  if (!unpaidCount) return null;
  return (
    <div className="relative group" title={`${unpaidCount} unpaid invoice${unpaidCount > 1 ? "s" : ""} — payment required`}>
      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-400/20 border border-amber-400/40 cursor-default">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400" />
        </span>
        <AlertTriangle className="w-3.5 h-3.5 text-amber-300" />
        <span className="text-xs font-semibold text-amber-200">
          {unpaidCount} Unpaid Invoice{unpaidCount > 1 ? "s" : ""}
        </span>
      </div>
      {/* Tooltip */}
      <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 hidden group-hover:block z-50 w-52">
        <div className="bg-gray-900 text-white text-xs rounded-lg px-3 py-2 shadow-xl">
          <p className="font-semibold text-amber-400 mb-0.5">Payment Required</p>
          <p className="text-gray-300">{unpaidCount} invoice{unpaidCount > 1 ? "s are" : " is"} pending payment. Contact platform admin or visit the Subscription page.</p>
        </div>
      </div>
    </div>
  );
}

function LiveClock() {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const day = days[now.getDay()];
  const dd = String(now.getDate()).padStart(2, "0");
  const mon = months[now.getMonth()];
  const yyyy = now.getFullYear();

  let hours = now.getHours();
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  const hh = String(hours).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");

  return (
    <span className="text-sm font-medium tracking-wide text-white/90 tabular-nums">
      {day} {dd}-{mon}-{yyyy} &nbsp;{hh}:{mm}:{ss} {ampm}
    </span>
  );
}

function SessionSwitcher() {
  const { sessions, selectedSession, switchSession, isLoading } = useSession();
  if (isLoading || sessions.length === 0) return null;

  return (
    <div className="flex items-center">
      <Select
        value={selectedSession?.id ?? ""}
        onValueChange={(val) => {
          const s = sessions.find(x => x.id === val);
          if (s) switchSession(s);
        }}
      >
        <SelectTrigger
          className="h-8 gap-1 border border-white/25 bg-white/10 text-white text-xs font-semibold hover:bg-white/20 focus:ring-0 min-w-[140px]"
        >
          <SelectValue>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2 h-2 rounded-full bg-green-400 shrink-0" />
              {selectedSession?.name ?? "No Session"}
            </span>
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {sessions.map(s => (
            <SelectItem key={s.id} value={s.id}>
              <span className="flex items-center gap-2">
                {s.isCurrent && <span className="inline-block w-2 h-2 rounded-full bg-green-500 shrink-0" />}
                {!s.isCurrent && <span className="inline-block w-2 h-2 rounded-full bg-gray-300 shrink-0" />}
                <span className="font-medium">{s.name}</span>
                {s.isCurrent && <span className="text-[10px] text-green-600 font-semibold">Active</span>}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const { data: me, isLoading } = useGetMe({ query: { queryKey: getGetMeQueryKey() } });
  const [location] = useLocation();
  const { headerColor, sidebarColor, darkMode, toggleDarkMode, setActiveSchoolId } = useTheme();

  // Scope theme/logo to the active school so school A's logo never leaks into school B.
  useEffect(() => {
    setActiveSchoolId(me?.activeSchoolId);
  }, [me?.activeSchoolId, setActiveSchoolId]);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Skeleton className="w-16 h-16 rounded-full" />
      </div>
    );
  }

  if (!me) return null;

  return (
    <SessionProvider schoolId={me.activeSchoolId ?? null}>
    <SidebarProvider>
      {/* Inject sidebar color override */}
      <style>{`[data-sidebar="sidebar"] { background-color: ${sidebarColor} !important; }`}</style>

      <div className="flex min-h-screen w-full">
        <AppSidebar me={me} location={location} />
        <main className="flex-1 flex flex-col min-w-0">
          <header
            className="flex h-14 items-center gap-2 sm:gap-4 px-3 sm:px-4 border-b print:hidden"
            style={{ backgroundColor: headerColor, borderBottomColor: "rgba(255,255,255,0.08)" }}
          >
            <SidebarTrigger className="text-white/80 hover:text-white hover:bg-white/10 shrink-0" />
            <span className="hidden md:block"><LiveClock /></span>
            <div className="flex-1" />
            {me.activeSchoolId && <UnpaidInvoiceWarning schoolId={me.activeSchoolId} />}
            <ContextSwitcher me={me} />
            <div className="flex items-center gap-2">
              <button
                onClick={toggleDarkMode}
                title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
                className="relative w-9 h-9 rounded-lg flex items-center justify-center transition-all hover:bg-white/15 text-white/70 hover:text-white"
              >
                {darkMode ? <Sun size={18} /> : <Moon size={18} />}
              </button>
              <NotificationBell me={me} />
              <span className="hidden sm:block"><SessionSwitcher /></span>
            </div>
            <UserButton />
          </header>
          <div className="flex-1 p-3 sm:p-6 overflow-auto bg-[#F5F6FA] dark:bg-[#0f172a]">
            {PORTAL_ROLES.includes(me.activeRole ?? "") && <ModulesUpdatedBanner />}
            {children}
          </div>
        </main>
      </div>

      <AIAssistant role={me.activeRole ?? undefined} />
      <PortalQuickSwitcher me={me} />
    </SidebarProvider>
    </SessionProvider>
  );
}

function ContextSwitcher({ me }: { me: any }) {
  const setContext = useSetContext();
  const queryClient = useQueryClient();
  const { data: schools } = useListSchools({
    query: {
      enabled: !!me.isPlatformOwner,
      queryKey: getListSchoolsQueryKey(),
    },
  });

  const hasMemberships = me.memberships && me.memberships.length > 0;

  // Custom-auth users (teachers/parents via JWT cookie) have no Clerk memberships
  // but do have activeRole + activeSchoolId — show them as a single read-only entry
  const isCustomOnly = !me.isPlatformOwner && !hasMemberships && !!me.activeRole && !!me.activeSchoolId;

  if (!me.isPlatformOwner && !hasMemberships && !isCustomOnly) {
    return null;
  }

  const apply = (data: SetContextInput) => {
    setContext.mutate(
      { data },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        },
      },
    );
  };

  const PORTAL_ROLES: { role: SetContextInputViewAsRole; label: string; emoji: string }[] = [
    { role: SetContextInputViewAsRole.school_admin, label: "School Admin", emoji: "🏫" },
    { role: SetContextInputViewAsRole.teacher,      label: "Teacher",      emoji: "📚" },
    { role: SetContextInputViewAsRole.parent,       label: "Parent",       emoji: "👨‍👩‍👦" },
    { role: SetContextInputViewAsRole.student,      label: "Student",      emoji: "🎓" },
  ];

  const { setActive: setPoPreviewActive } = usePoPreview();

  const handleValueChange = (value: string) => {
    if (value === "owner") {
      setPoPreviewActive(false);
      apply({ activeSchoolId: null, viewAsRole: null, viewAsMemberId: null });
      return;
    }
    if (value.startsWith("school:")) {
      const parts = value.slice("school:".length).split(":");
      const schoolId = parts[0];
      const role = (parts[1] ?? "school_admin") as SetContextInputViewAsRole;
      setPoPreviewActive(true);
      apply({ activeSchoolId: schoolId, viewAsRole: role, viewAsMemberId: null });
      return;
    }
    const membership = me.memberships?.find((m: any) => m.id === value);
    if (membership) {
      setPoPreviewActive(true);
      apply({ activeSchoolId: membership.schoolId, viewAsRole: membership.role as SetContextInputViewAsRole, viewAsMemberId: membership.id });
    }
  };

  const ROLE_EMOJI: Record<string, string> = {
    school_admin: "🏫", teacher: "📚", parent: "👨‍👩‍👦", student: "🎓", platform_owner: "⚙️",
  };

  let currentValue = "";
  if (isCustomOnly) {
    currentValue = "custom";
  } else if (me.isPlatformOwner && !me.activeSchoolId) {
    currentValue = "owner";
  } else if (me.isPlatformOwner && me.activeSchoolId) {
    currentValue = `school:${me.activeSchoolId}:${me.activeRole ?? "school_admin"}`;
  } else {
    currentValue = me.memberships?.find((m: any) => m.schoolId === me.activeSchoolId && m.role === me.activeRole)?.id || "";
  }

  const customRoleLabel = me.activeRole
    ? me.activeRole.replace(/_/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase())
    : "User";

  return (
    <div className="w-64">
      <Select value={currentValue} onValueChange={isCustomOnly ? undefined : handleValueChange}>
        <SelectTrigger>
          <SelectValue placeholder="Select portal..." />
        </SelectTrigger>
        <SelectContent>
          {/* Custom-auth user: show their current role as a single read-only entry */}
          {isCustomOnly && (
            <>
              <div className="px-2 pt-2 pb-0.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                {me.activeSchoolName ?? "School"}
              </div>
              <SelectItem value="custom">
                {ROLE_EMOJI[me.activeRole] ?? "👤"} {customRoleLabel}
              </SelectItem>
            </>
          )}
          {me.isPlatformOwner && (
            <SelectItem value="owner">
              ⚙️ Platform Owner
            </SelectItem>
          )}
          {me.isPlatformOwner && schools?.map((s) => (
            <React.Fragment key={s.id}>
              <div className="px-2 pt-2 pb-0.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                {s.name}
              </div>
              {PORTAL_ROLES.map(({ role, label, emoji }) => (
                <SelectItem key={`${s.id}:${role}`} value={`school:${s.id}:${role}`}>
                  {emoji} {label}
                </SelectItem>
              ))}
            </React.Fragment>
          ))}
          {hasMemberships &&
            me.memberships.map((m: any) => (
              <SelectItem key={m.id} value={m.id}>
                {m.schoolName} ({m.role.replace("_", " ")})
              </SelectItem>
            ))}
        </SelectContent>
      </Select>
    </div>
  );
}

const SWITCHER_BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";

function PortalQuickSwitcher({ me }: { me: any }) {
  const setContext = useSetContext();
  const queryClient = useQueryClient();
  const { setActive: setPoPreviewActive } = usePoPreview();
  const { data: schools } = useListSchools({
    query: { enabled: !!me.isPlatformOwner, queryKey: getListSchoolsQueryKey() },
  });

  const targetSchoolId = me.activeSchoolId ?? schools?.[0]?.id ?? null;
  const currentRole = me.activeSchoolId ? (me.activeRole ?? "school_admin") : "platform_owner";

  // NOTE: all hooks must run unconditionally before any early return, otherwise
  // React throws "Rendered more hooks than during the previous render".
  const { data: customRoles } = useQuery({
    queryKey: ["switcher-custom-roles", targetSchoolId],
    enabled: !!targetSchoolId,
    staleTime: 30_000,
    queryFn: () =>
      fetch(
        `/api/me/school-custom-roles${targetSchoolId ? `?schoolId=${targetSchoolId}` : ""}`,
        { credentials: "include" },
      )
        .then((r) => (r.ok ? r.json() : []))
        .then((d) => (Array.isArray(d) ? d : [])),
  });

  if (!me.isPlatformOwner) return null;

  // Hide the switcher bar when owner is on their own dashboard (not previewing a portal)
  if (currentRole === "platform_owner") return null;

  const apply = (data: SetContextInput) => {
    setContext.mutate(
      { data },
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() }) },
    );
  };

  const handleClick = (key: string) => {
    if (key === "platform_owner") {
      setPoPreviewActive(false);
      apply({ activeSchoolId: null, viewAsRole: null, viewAsMemberId: null });
      return;
    }
    if (!targetSchoolId) return;
    setPoPreviewActive(true);
    apply({ activeSchoolId: targetSchoolId, viewAsRole: key as SetContextInputViewAsRole, viewAsMemberId: null });
  };

  const BUILT_IN_ROLES: { key: string; label: string; emoji: string }[] = [
    { key: "platform_owner", label: "Owner",       emoji: "⚙️" },
    { key: "school_admin",   label: "School Admin", emoji: "🏫" },
    { key: "teacher",        label: "Teacher",      emoji: "📚" },
    { key: "parent",         label: "Parent",       emoji: "👨‍👩‍👦" },
    { key: "student",        label: "Student",      emoji: "🎓" },
  ];

  const roleColors: Record<string, string> = {};
  (customRoles ?? []).forEach((r: any) => { roleColors[r.name] = r.color ?? "#6366f1"; });

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 print:hidden">
      <div className="flex items-center gap-1 rounded-full border border-gray-200 dark:border-gray-700 bg-white/95 dark:bg-gray-800/95 backdrop-blur px-2 py-1.5 shadow-lg">
        <span className="px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground select-none">
          Preview as
        </span>

        {/* Built-in portals */}
        {BUILT_IN_ROLES.map(({ key, label, emoji }) => {
          const active = currentRole === key;
          const disabled = key !== "platform_owner" && !targetSchoolId;
          return (
            <button
              key={key}
              onClick={() => handleClick(key)}
              disabled={disabled || setContext.isPending}
              title={disabled ? "Create a school first" : `Preview the ${label} portal`}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                active ? "bg-violet-600 text-white shadow-sm" : "text-slate-600 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-gray-700"
              }`}
            >
              <span>{emoji}</span>
              <span>{label}</span>
            </button>
          );
        })}

        {/* Custom role portals */}
        {customRoles && customRoles.length > 0 && (
          <>
            <span className="w-px h-5 bg-slate-200 dark:bg-gray-600 mx-1 flex-shrink-0" />
            {customRoles.map((role: any) => {
              const active = currentRole === role.name;
              const color = role.color ?? "#6366f1";
              return (
                <button
                  key={role.id}
                  onClick={() => handleClick(role.name)}
                  disabled={!targetSchoolId || setContext.isPending}
                  title={`Preview as ${role.name}`}
                  style={active ? { backgroundColor: color, color: "#fff" } : {}}
                  className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                    active ? "shadow-sm" : "text-slate-600 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-gray-700"
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: active ? "#fff" : color }}
                  />
                  <span>{role.name}</span>
                </button>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}

const CUSTOM_ROLE_BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
const BUILT_IN_ROLES_NAV = ["platform_owner", "school_admin", "teacher", "student", "parent"];
const MODULE_TO_NAV: Record<string, { title: string; url: string; icon: any }> = {
  "Dashboard":         { title: "Dashboard",         url: "/dashboard",          icon: LayoutDashboard },
  "Front Desk":        { title: "Front Desk",        url: "/front-desk",         icon: ClipboardList },
  "Transport":         { title: "Transport",         url: "/transport",          icon: Bus },
  "Students":          { title: "Students",          url: "/students/active",    icon: Users },
  "Staff":             { title: "HR / Staff",        url: "/staff/active",       icon: Users },
  "Classes":           { title: "Classes",           url: "/classes/list",       icon: School },
  "Attendance":        { title: "Attendance",        url: "/attendance/student", icon: CheckSquare },
  "Fees":                    { title: "Fee Overview",       url: "/fees",                       icon: CircleDollarSign },
  "Fee: Student Ledger":     { title: "Student Fee Ledger", url: "/fees/fee-ledger",            icon: CircleDollarSign },
  "Fee: Collection Report":  { title: "Collection Reports", url: "/fees/collection-reports",    icon: BarChart2 },
  "Fee: Defaulter Tracking": { title: "Defaulter Tracking", url: "/fees/defaulters",            icon: Shield },
  "Fee: Outstanding Report": { title: "Outstanding Reports",url: "/fees/outstanding",           icon: BarChart2 },
  "Exams":             { title: "Examination",       url: "/exams",              icon: GraduationCap },
  "Curriculum":        { title: "Curriculum",        url: "/curriculum",         icon: BookOpen },
  "Performance Tests": { title: "Performance Tests", url: "/performance-tests",  icon: BarChart2 },
  "Timetable":         { title: "Timetable",         url: "/timetable",          icon: Calendar },
  "Date Sheet":        { title: "Date Sheet",        url: "/date-sheet",         icon: CalendarDays },
  "Payroll":           { title: "Payroll",           url: "/payroll",            icon: CircleDollarSign },
  "Accounting":        { title: "Accounting",        url: "/accounting",         icon: BarChart2 },
  "PTM":               { title: "PTM",               url: "/ptm",                icon: CalendarCheck },
  "Circulars":         { title: "Circulars AI",      url: "/circulars",          icon: Sparkles },
  "Messages":          { title: "Messages",          url: "/messages",           icon: MessageSquare },
  "Announcements":     { title: "Announcements",     url: "/announcements",      icon: Megaphone },
  "User Management":   { title: "User Management",   url: "/user-management",    icon: Shield },
  "Settings":          { title: "Settings",          url: "/campus-setting",     icon: Settings },
};

function AppSidebar({ me, location }: { me: any; location: string }) {
  const { active: poPreviewActive } = usePoPreview();
  const rawRole = me.activeRole || (me.isPlatformOwner ? "platform_owner" : null);
  const role = me.isPlatformOwner && !poPreviewActive ? "platform_owner" : rawRole;
  const { logoUrl: customLogoUrl } = useTheme();

  const navItems = {
    platform_owner: [
      { title: "Dashboard", url: "/portal", icon: LayoutDashboard },
      { title: "Schools", url: "/schools", icon: School },
      { title: "Subscriptions", url: "/subscriptions", icon: Layers },
      { title: "Affiliates", url: "/affiliates", icon: Share2 },
      { title: "Module Control", url: "/school-modules", icon: ToggleLeft },
      { title: "Website CMS", url: "/cms", icon: Globe },
      { title: "Campus Groups", url: "/campus-groups", icon: Building2 },
      { title: "Auto Update & Versions", url: "/updates", icon: Package },
      { title: "Critical Notifications", url: "/compliance", icon: ShieldAlert },
    ],
    school_admin: [
      { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
      { title: "Front Desk", url: "/front-desk", icon: ClipboardList, moduleKey: "front_desk" },
      { title: "Critical Notifications", url: "/compliance", icon: ShieldAlert },
      {
        title: "Students",
        icon: Users,
        moduleKey: "students",
        children: [
          { title: "Student Dashboard", url: "/students/dashboard", icon: BarChart2 },
          { title: "Active Students", url: "/students/active", icon: UserCheck },
          { title: "Family List", url: "/students/families", icon: Users },
          { title: "Admission Register", url: "/students/admissions", icon: BookOpen },
          { title: "Withdrawal Register", url: "/students/withdrawals", icon: UserX },
          { title: "Old Students", url: "/students/old", icon: UserMinus },
          { title: "Extra Coaching", url: "/students/extra-coaching", icon: BookMarked },
          { title: "Student Reports", url: "/students/reports", icon: PieChart },
          { title: "Student Certificates", url: "/students/certificates", icon: Award },
          { title: "Student Cards", url: "/students/cards", icon: IdCard },
          { title: "Promote Students", url: "/students/promotion", icon: ArrowRight },
        ],
      },
      {
        title: "HR / Staff",
        icon: Users,
        moduleKey: "hr_staff",
        children: [
          { title: "HR Dashboard", url: "/staff/hr-dashboard", icon: BarChart2 },
          { title: "Active Staff", url: "/staff/active", icon: UserCheck },
          { title: "Old Staff", url: "/staff/old", icon: UserMinus },
          { title: "Staff Reports", url: "/staff/reports", icon: PieChart },
          { title: "Staff Certificates", url: "/staff/certificates", icon: Award },
          { title: "Staff Cards", url: "/staff/cards", icon: IdCard },
          {
            title: "Recruitment",
            icon: Rocket,
            children: [
              { title: "Job Postings", url: "/staff/recruitment/jobs", icon: FileText },
              { title: "Applications", url: "/staff/recruitment/applications", icon: ClipboardList },
              { title: "Interviews", url: "/staff/recruitment/interviews", icon: CalendarCheck },
            ],
          },
          { title: "Staff Assessment", url: "/staff/assessments", icon: ClipboardCheck },
          { title: "HR Setting", url: "/staff/settings", icon: Settings },
        ],
      },
      {
        title: "Classes",
        icon: School,
        moduleKey: "classes",
        children: [
          { title: "Class List", url: "/classes/list", icon: School },
          { title: "Sections", url: "/classes/sections", icon: List },
          { title: "Groups", url: "/classes/groups", icon: LayoutGrid },
          { title: "Reports", url: "/classes/reports", icon: PieChart },
        ],
      },
      {
        title: "Attendance",
        icon: CheckSquare,
        moduleKey: "attendance",
        children: [
          { title: "Staff Attendance", url: "/attendance/staff", icon: UserCheck },
          { title: "Student Attendance", url: "/attendance/student", icon: GraduationCap },
          {
            title: "Leave Requests",
            icon: UserX,
            children: [
              { title: "Staff Leave", url: "/attendance/leave/staff", icon: FileText },
              { title: "Student Leave", url: "/attendance/leave/student", icon: ClipboardList },
            ],
          },
          { title: "Attendance Reports", url: "/attendance/reports", icon: PieChart },
          { title: "Attendance Settings", url: "/attendance/settings", icon: Settings },
        ],
      },
      {
        title: "Fee",
        icon: CircleDollarSign,
        moduleKey: "fee",
        children: [
          { title: "Dashboard", url: "/fees", icon: CircleDollarSign },
          { title: "Fee Heads", url: "/fees/fee-heads", icon: Package },
          { title: "Fee Structure Setup", url: "/fees/structures", icon: Settings },
          { title: "Class-wise Fee Plans", url: "/fees/plans", icon: BookOpen },
          { title: "Student Fee Ledger", url: "/fees/fee-ledger", icon: User },
          { title: "Fee Generation", url: "/fees/generate", icon: Zap },
          { title: "Challan Management", url: "/fees/challan", icon: FileText },
          { title: "Challan Settings", url: "/fees/challan-settings", icon: Printer },
          { title: "Receipt Management", url: "/fees/receipts", icon: Receipt },
          { title: "Online Payments", url: "/fees/online-payments", icon: CreditCard },
          { title: "Advance Fee Collection", url: "/fees/advance", icon: Wallet },
          { title: "Family-wise Fees", url: "/fees/family", icon: Users },
          { title: "Security Deposits", url: "/fees/security-deposits", icon: PiggyBank },
          { title: "Concessions", url: "/fees/concessions", icon: Tag },
          { title: "Fine Management", url: "/fees/fines", icon: AlertTriangle },
          { title: "Defaulter Tracking", url: "/fees/defaulters", icon: Shield },
          { title: "Refund Management", url: "/fees/refunds", icon: RotateCcw },
          { title: "Collection Reports", url: "/fees/collection-reports", icon: BarChart2 },
          { title: "Outstanding Reports", url: "/fees/outstanding", icon: TrendingDown },
          { title: "Notifications", url: "/fees/notifications", icon: Bell },
          { title: "AI Fee Reminders", url: "/fees/ai-reminders", icon: Sparkles },
          { title: "AI Defaulter Follow-up", url: "/fees/ai-followup", icon: Bot },
          { title: "Audit Logs", url: "/fees/audit", icon: ClipboardList },
        ],
      },
      {
        title: "Examination",
        icon: GraduationCap,
        moduleKey: "examination",
        children: [
          { title: "Exams", url: "/exams", icon: GraduationCap },
          { title: "Montessori Assessment", url: "/montessori", icon: Star },
        ],
      },
      { title: "Curriculum", url: "/curriculum", icon: BookOpen, moduleKey: "curriculum" },
      { title: "Performance Tests", url: "/performance-tests", icon: BarChart2, moduleKey: "performance_tests" },
      { title: "Timetable", url: "/timetable", icon: Calendar, moduleKey: "timetable" },
      { title: "Date Sheet", url: "/date-sheet", icon: CalendarDays, moduleKey: "date_sheet" },
      { title: "Payroll", url: "/payroll", icon: CircleDollarSign, moduleKey: "payroll" },
      { title: "Accounting", url: "/accounting", icon: BarChart2, moduleKey: "accounting" },
      { title: "Activity Calendar", url: "/calendar", icon: CalendarClock, moduleKey: "activity_calendar" },
      { title: "PTM", url: "/ptm", icon: CalendarCheck, moduleKey: "ptm" },
      { title: "Circulars AI", url: "/circulars", icon: Sparkles, moduleKey: "circulars" },
      { title: "Chat", url: "/chat", icon: MessageSquare, moduleKey: "chat" },
      { title: "User Management", url: "/user-management", icon: Shield, moduleKey: "user_management" },
      { title: "Multi-Campus", url: "/multi-campus", icon: Building2, moduleKey: "campus_setting", headOfficeOnly: true },
      { title: "My Royalties", url: "/branch-royalties", icon: CreditCard, branchCampusOnly: true },
      { title: "Campus Setting", url: "/campus-setting", icon: Settings, moduleKey: "campus_setting", headOfficeOnly: true },
      { title: "Transport", url: "/transport", icon: Bus, moduleKey: "transport" },
      { title: "Session Management", url: "/settings/sessions", icon: CalendarClock, headOfficeOnly: true },
      { title: "Module Manager", url: "/module-manager", icon: Layers, moduleKey: "module_manager", headOfficeOnly: true },
      { title: "Messages", url: "/messages", icon: MessageSquare, moduleKey: "messages" },
      { title: "Announcements", url: "/announcements", icon: Megaphone, moduleKey: "announcements" },
      { title: "Subscription", url: "/subscription", icon: Receipt, moduleKey: "subscription" },
    ],
    teacher: [
      { title: "Dashboard", url: "/portal", icon: LayoutDashboard },
      { title: "My Classes", url: "/teacher/classes", icon: School, moduleKey: "classes" },
      { title: "Mark Attendance", url: "/teacher/attendance", icon: CheckSquare, moduleKey: "attendance" },
      { title: "Grade Entry", url: "/teacher/grades", icon: GraduationCap, moduleKey: "grades" },
      { title: "Montessori Assessment", url: "/teacher/montessori", icon: Star, moduleKey: "grades" },
      { title: "Performance Marks", url: "/teacher/performance-marks", icon: BarChart2, moduleKey: "grades" },
      { title: "Curriculum", url: "/curriculum", icon: BookOpen, moduleKey: "curriculum" },
      { title: "My Timetable", url: "/teacher/timetable", icon: Calendar, moduleKey: "timetable" },
      { title: "Chat", url: "/teacher/chat", icon: MessageSquare, moduleKey: "chat" },
      { title: "Messages", url: "/messages", icon: MessageSquare, moduleKey: "messages" },
      { title: "Announcements", url: "/announcements", icon: Megaphone, moduleKey: "announcements" },
    ],
    student: [
      { title: "Dashboard", url: "/portal", icon: LayoutDashboard },
      { title: "Timetable", url: "/my-timetable", icon: Calendar, moduleKey: "timetable" },
      { title: "Attendance", url: "/my-attendance", icon: CheckSquare, moduleKey: "attendance" },
      { title: "Grades", url: "/my-grades", icon: GraduationCap, moduleKey: "grades" },
      { title: "Fees", url: "/my-fees", icon: Receipt, moduleKey: "fees" },
      { title: "Chat", url: "/student/chat", icon: MessageSquare, moduleKey: "chat" },
      { title: "Messages", url: "/messages", icon: MessageSquare, moduleKey: "messages" },
      { title: "Announcements", url: "/announcements", icon: Megaphone, moduleKey: "announcements" },
    ],
    parent: [
      { title: "Dashboard", url: "/portal", icon: LayoutDashboard },
      // 1. My Children
      { title: "My Children", icon: Users, children: [
        { title: "Child Profiles",   url: "/children",            icon: Users },
        { title: "Academic History", url: "/parent-results",      icon: GraduationCap },
        { title: "Documents",        url: "/parent/certificates", icon: FileText },
      ]},
      // 3. Attendance
      { title: "Attendance", icon: CalendarCheck, children: [
        { title: "Daily Attendance",   url: "/parent-attendance", icon: CalendarDays },
        { title: "Monthly Report",     url: "/parent-attendance", icon: BarChart2 },
        { title: "Late Arrival",       url: "/parent-attendance", icon: Activity },
        { title: "Leave Status",       url: "/parent-attendance", icon: CheckSquare },
        { title: "Attendance Analytics", url: "/parent-attendance", icon: TrendingUp },
      ]},
      // 4. Fee Management
      { title: "Fee Management", icon: Receipt, children: [
        { title: "Fee Dashboard",       url: "/fee-payments", icon: CreditCard },
        { title: "View Challans",       url: "/fee-payments", icon: FileText },
        { title: "Download Fee Slips",  url: "/fee-payments", icon: Download },
        { title: "Payment History",     url: "/fee-payments", icon: CalendarDays },
        { title: "Due Amounts",         url: "/fee-payments", icon: AlertCircle },
        { title: "Fine Details",        url: "/fee-payments", icon: AlertTriangle },
        { title: "Online Payment",      url: "/fee-payments", icon: CreditCard },
        { title: "Family Fee Summary",  url: "/fee-payments", icon: Users },
      ]},
      // 5. Examination & Results
      { title: "Examination & Results", icon: GraduationCap, children: [
        { title: "Exam Schedule",        url: "/parent-results",    icon: CalendarDays },
        { title: "Date Sheet",           url: "/parent-results",    icon: CalendarCheck },
        { title: "Result Cards",         url: "/parent-results",    icon: ClipboardCheck },
        { title: "Subject-Wise Marks",   url: "/parent-results",    icon: BarChart2 },
        { title: "Position & Ranking",   url: "/parent-results",    icon: Star },
        { title: "Progress Reports",     url: "/parent-results",    icon: TrendingUp },
        { title: "Performance Analytics",url: "/parent/performance",icon: Activity },
        { title: "Download Result PDF",  url: "/parent-results",    icon: Download },
      ]},
      // 6. Homework & Assignments
      { title: "Homework & Assignments", icon: BookMarked, children: [
        { title: "Daily Homework",     url: "/parent/homework", icon: BookMarked },
        { title: "Submission Status",  url: "/parent/homework", icon: CheckSquare },
        { title: "Teacher Instructions", url: "/parent/homework", icon: MessageSquare },
        { title: "Study Materials",    url: "/parent/homework", icon: FileText },
        { title: "Attachments",        url: "/parent/homework", icon: Download },
      ]},
      // 7. Timetable
      { title: "Timetable", icon: CalendarClock, children: [
        { title: "Class Timetable",  url: "/parent-timetable", icon: Calendar },
        { title: "Weekly Schedule",  url: "/parent-timetable", icon: CalendarDays },
        { title: "Exam Timetable",   url: "/parent-timetable", icon: CalendarCheck },
      ]},
      // 8. Performance Analytics
      { title: "Performance Analytics", icon: TrendingUp, children: [
        { title: "Subject Performance",    url: "/parent/performance", icon: BarChart2 },
        { title: "Monthly Progress",       url: "/parent/performance", icon: Activity },
        { title: "Strengths & Weaknesses", url: "/parent/performance", icon: Target },
        { title: "Teacher Remarks",        url: "/parent/performance", icon: MessageSquare },
        { title: "Performance Trends",     url: "/parent/performance", icon: TrendingUp },
        { title: "Improvement Suggestions",url: "/parent/performance", icon: Star },
      ]},
      // 9. PTM
      { title: "PTM", icon: UserCheck, children: [
        { title: "PTM Schedule",     url: "/parent/ptm", icon: CalendarDays },
        { title: "Meeting Requests", url: "/parent/ptm", icon: MessageSquare },
        { title: "Teacher Feedback", url: "/parent/ptm", icon: Star },
        { title: "PTM History",      url: "/parent/ptm", icon: ClipboardList },
        { title: "Meeting Notes",    url: "/parent/ptm", icon: FilePen },
      ]},
      // 10. School Communication
      { title: "School Communication", icon: MessageSquare, children: [
        { title: "Teacher Chat",        url: "/parent/chat",   icon: MessageSquare, moduleKey: "chat" },
        { title: "Messages",            url: "/messages",      icon: MessageSquare },
        { title: "Circulars",           url: "/announcements", icon: FileText },
        { title: "Notices",             url: "/announcements", icon: Bell },
        { title: "Announcements",       url: "/announcements", icon: Megaphone },
        { title: "SMS/WhatsApp History",url: "/announcements", icon: Smartphone },
      ]},
      // 11. Daily Activity Calendar
      { title: "Activity Calendar", icon: Calendar, children: [
        { title: "Daily Activities",  url: "/parent/calendar", icon: CalendarDays },
        { title: "Weekly Activities", url: "/parent/calendar", icon: CalendarCheck },
        { title: "Monthly Activities",url: "/parent/calendar", icon: Calendar },
        { title: "Event Reminders",   url: "/parent/calendar", icon: Bell },
        { title: "Holiday Calendar",  url: "/parent/calendar", icon: TreePine },
      ]},
      // 12. Curriculum & Syllabus
      { title: "Curriculum & Syllabus", icon: BookOpen, children: [
        { title: "Subject Syllabus",   url: "/parent/curriculum", icon: BookOpen },
        { title: "Learning Outcomes",  url: "/parent/curriculum", icon: Target },
        { title: "Completion Status",  url: "/parent/curriculum", icon: CheckSquare },
        { title: "Upcoming Topics",    url: "/parent/curriculum", icon: CalendarDays },
      ]},
      // 13. Performance Tests
      { title: "Performance Tests", icon: ClipboardList, children: [
        { title: "Test Schedule",        url: "/parent/perf-tests", icon: CalendarDays },
        { title: "Test Results",         url: "/parent/perf-tests", icon: BarChart2 },
        { title: "Comparative Analysis", url: "/parent/perf-tests", icon: TrendingUp },
        { title: "Teacher Feedback",     url: "/parent/perf-tests", icon: Star },
      ]},
      // 14. Certificates & Documents
      { title: "Certificates & Documents", icon: Award, children: [
        { title: "Character Certificate",    url: "/parent/certificates", icon: Shield },
        { title: "Result Certificates",      url: "/parent/certificates", icon: GraduationCap },
        { title: "Achievement Certificates", url: "/parent/certificates", icon: Award },
        { title: "Download Center",          url: "/parent/certificates", icon: Download },
      ]},
      // 15. School Information
      { title: "School Information", icon: School, children: [
        { title: "School Profile",    url: "/parent/school-info", icon: School },
        { title: "Campus Information",url: "/parent/school-info", icon: Building2 },
        { title: "Contact Directory", url: "/parent/school-info", icon: Phone },
        { title: "Emergency Contacts",url: "/parent/school-info", icon: AlertCircle },
      ]},
    ]
  };

  const { isEnabled } = useModuleVisibility();
  const isCustomRole = !!role && !BUILT_IN_ROLES_NAV.includes(role);
  const { data: customPerms } = useQuery({
    queryKey: ["me-permissions-sidebar", me.activeSchoolId, role],
    enabled: isCustomRole && !!me.activeSchoolId,
    queryFn: () =>
      fetch(`/api/me/permissions`, { credentials: "include" })
        .then((r) => r.json())
        .then((d) => (Array.isArray(d) ? d : [])),
  });
  const { data: campusGroupInfo } = useQuery({
    queryKey: ["campus-group-info-sidebar", me.activeSchoolId],
    enabled: (role === "school_admin" || role === "platform_owner") && !!me.activeSchoolId,
    staleTime: 5 * 60 * 1000,
    queryFn: () => fetch("/api/campus/group-info").then(r => r.ok ? r.json() : null),
  });
  const { data: complianceSummary } = useQuery({
    queryKey: ["compliance-summary-sidebar", me.activeSchoolId],
    enabled: role === "school_admin" && !!me.activeSchoolId,
    staleTime: 60 * 1000,
    refetchInterval: 2 * 60 * 1000,
    queryFn: () => fetch("/api/compliance/summary", { credentials: "include" }).then(r => r.ok ? r.json() : null),
  });
  const criticalNotifCount: number = complianceSummary?.criticalCount ?? 0;
  // If no group or this school is the head office → headOfficeOnly items are visible.
  // If in a group but NOT the head office → hide headOfficeOnly items.
  // undefined = still loading; null = not in any group; object = in a group
  const campusGroupLoaded = campusGroupInfo !== undefined;
  const isHeadOffice = !campusGroupLoaded || !campusGroupInfo || campusGroupInfo.headOfficeSchoolId === me.activeSchoolId;

  const rawItems = isCustomRole
    ? (customPerms ?? []).filter((p: any) => p.canView).map((p: any) => MODULE_TO_NAV[p.module]).filter(Boolean)
    : role ? navItems[role as keyof typeof navItems] || [] : [];

  // When platform owner has a school selected, also show all school admin modules
  const ownerAdminItems = (role === "platform_owner" && !!me.activeSchoolId)
    ? (navItems["school_admin"] || []).filter((item: any) => {
        if ("moduleKey" in item && !isEnabled("admin", item.moduleKey)) return false;
        if (item.headOfficeOnly && !isHeadOffice) return false;
        if ((item as any).inCampusGroupOnly && !campusGroupInfo) return false;
        if ((item as any).branchCampusOnly && (!campusGroupInfo || isHeadOffice)) return false;
        return true;
      })
    : [];
  const visibilityRole = role === "school_admin" ? "admin" : role;
  const items = rawItems.filter((item: any) => {
    if ("moduleKey" in item && !isEnabled(visibilityRole!, item.moduleKey)) return false;
    if (item.headOfficeOnly && !isHeadOffice) return false;
    if ((item as any).inCampusGroupOnly && !campusGroupInfo) return false;
    if ((item as any).branchCampusOnly && (!campusGroupInfo || isHeadOffice)) return false;
    return true;
  });

  const schoolName    = me.activeSchoolName    ?? null;
  const schoolAddress = me.activeSchoolAddress ?? null;
  const schoolPhone   = me.activeSchoolPhone   ?? null;
  const schoolLogoUrl = customLogoUrl || me.activeSchoolLogoUrl || null;
  const { selectedSession, sessions } = useSession();

  return (
    <Sidebar>
      <SidebarHeader className="p-0">
        {/* Software name bar */}
        <div className="px-4 py-2.5 border-b border-sidebar-border flex items-baseline gap-1.5">
          <span className="text-base font-black tracking-wider text-sidebar-foreground uppercase">
            EdvixPro
          </span>
          <span className="text-[10px] font-medium text-sidebar-foreground/50 tracking-normal normal-case">
            v{localStorage.getItem("edvixpro_app_version") ?? "1.1.0"}
          </span>
        </div>

        {/* School info card */}
        {schoolName && (
          <div className="px-4 py-3 border-b border-sidebar-border space-y-2">
            <div className="flex items-start gap-3">
              {/* Logo */}
              <div className="shrink-0 w-12 h-10 flex items-center justify-center">
                {schoolLogoUrl ? (
                  <img src={schoolLogoUrl} alt={schoolName} className="max-w-full max-h-full object-contain" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-sidebar-accent flex items-center justify-center border border-sidebar-border">
                    <School size={18} className="text-sidebar-foreground/70" />
                  </div>
                )}
              </div>
              {/* Info */}
              <div className="flex-1 min-w-0 space-y-0.5">
                <p className="text-sm font-bold text-sidebar-foreground leading-tight truncate">
                  {schoolName}
                </p>
                {schoolAddress && (
                  <p className="flex items-center gap-1 text-xs text-sidebar-foreground/60 truncate">
                    <MapPin size={10} className="shrink-0" />
                    {schoolAddress}
                  </p>
                )}
                {schoolPhone && (
                  <p className="flex items-center gap-1 text-xs text-sidebar-foreground/60">
                    <Phone size={10} className="shrink-0" />
                    {schoolPhone}
                  </p>
                )}
              </div>
            </div>
            {/* Session indicator */}
            {selectedSession ? (
              <div className="flex items-center gap-1.5 text-xs text-sidebar-foreground/70">
                <span className="inline-block w-2 h-2 rounded-full bg-green-400 shrink-0" />
                <span>Session: <span className="font-semibold text-sidebar-foreground/90">{selectedSession.name}</span></span>
              </div>
            ) : null}
          </div>
        )}
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>
            {role === "school_admin" ? "Main Menu (School)" :
             role === "teacher"      ? "Teacher Menu" :
             role === "student"      ? "Student Menu" :
             role === "parent"       ? "Parent Menu" :
             role === "platform_owner" ? "Owner Controls" : "Menu"}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) =>
                "children" in item && item.children ? (
                  <CollapsibleNavGroup key={item.title} item={item} location={location} />
                ) : (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild isActive={location === item.url || location.startsWith(item.url + '/')}>
                      <Link href={item.url}>
                        <item.icon />
                        <span className="flex-1">{item.title}</span>
                        {item.title === "Critical Notifications" && criticalNotifCount > 0 && (
                          <AlertTriangle className="w-4 h-4 shrink-0 text-yellow-400 animate-pulse" />
                        )}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ),
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {ownerAdminItems.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel>School Management</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {ownerAdminItems.map((item: any) =>
                  "children" in item && item.children ? (
                    <CollapsibleNavGroup key={item.title} item={item} location={location} />
                  ) : (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton asChild isActive={location === item.url || location.startsWith(item.url + '/')}>
                        <Link href={item.url}>
                          <item.icon />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ),
                )}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarFooter className="px-4 py-3 text-xs text-sidebar-foreground/40 border-t border-sidebar-border">
        EdvixPro &copy; {new Date().getFullYear()}
      </SidebarFooter>
    </Sidebar>
  );
}

type NavLeaf = { title: string; url: string; icon: any; children?: undefined };
type NavSubGroup = { title: string; icon: any; children: NavLeaf[] };
type NavChild = NavLeaf | NavSubGroup;

function isSubGroup(child: NavChild): child is NavSubGroup {
  return "children" in child && Array.isArray((child as NavSubGroup).children);
}

function anyActive(children: NavChild[], location: string): boolean {
  return children.some((c) =>
    isSubGroup(c)
      ? anyActive(c.children, location)
      : location === c.url || location.startsWith(c.url + "/"),
  );
}

function CollapsibleNavGroup({
  item,
  location,
}: {
  item: { title: string; icon: any; children: NavChild[] };
  location: string;
}) {
  const active = anyActive(item.children, location);

  return (
    <Collapsible defaultOpen={active} className="group/collapsible">
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton isActive={active}>
            <item.icon />
            <span>{item.title}</span>
            <ChevronDown className="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-180" />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenuSub>
            {item.children.map((child) =>
              isSubGroup(child) ? (
                <NestedCollapsibleItem key={child.title} item={child} location={location} />
              ) : (
                <SidebarMenuSubItem key={child.title}>
                  <SidebarMenuSubButton
                    asChild
                    isActive={location === child.url || location.startsWith(child.url + "/")}
                  >
                    <Link href={child.url}>
                      <child.icon />
                      <span>{child.title}</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              ),
            )}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
}

function NestedCollapsibleItem({
  item,
  location,
}: {
  item: NavSubGroup;
  location: string;
}) {
  const active = item.children.some(
    (c) => location === c.url || location.startsWith(c.url + "/"),
  );

  return (
    <SidebarMenuSubItem>
      <Collapsible defaultOpen={active} className="group/nested w-full">
        <CollapsibleTrigger asChild>
          <SidebarMenuSubButton isActive={active} className="w-full">
            <item.icon />
            <span>{item.title}</span>
            <ChevronRight className="ml-auto transition-transform group-data-[state=open]/nested:rotate-90" />
          </SidebarMenuSubButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenuSub>
            {item.children.map((child) => (
              <SidebarMenuSubItem key={child.title}>
                <SidebarMenuSubButton
                  asChild
                  isActive={location === child.url || location.startsWith(child.url + "/")}
                >
                  <Link href={child.url}>
                    <child.icon />
                    <span>{child.title}</span>
                  </Link>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </Collapsible>
    </SidebarMenuSubItem>
  );
}
