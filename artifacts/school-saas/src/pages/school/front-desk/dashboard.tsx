import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Users, UserCheck, UserPlus, MessageSquare, AlertCircle,
  CheckCircle, Clock, ChevronRight, ClipboardCheck, PhoneCall, Shield, LogOut,
} from "lucide-react";

interface Stats {
  visitors: { total: number; today: number; active: number };
  inquiries: { total: number; pending: number; confirmed: number; new: number };
  complaints: { total: number; open: number; inProgress: number; resolved: number };
  gatePasses?: { today: number; pending: number; approved: number; outside: number; returned: number };
}

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.45, delay, type: "spring" as const, damping: 20 },
});

function StatBlock({ value, label }: { value: number; label: string }) {
  return (
    <div className="text-center">
      <p className="text-lg font-black text-slate-800 dark:text-white">{value}</p>
      <p className="text-[10px] text-slate-400 dark:text-slate-400 font-medium leading-tight">{label}</p>
    </div>
  );
}

function Divider() {
  return <div className="w-px h-7 bg-slate-100 dark:bg-gray-600 shrink-0" />;
}

function ActionTile({
  icon: Icon,
  label,
  sub,
  gradient,
  onClick,
}: {
  icon: React.ElementType;
  label: string;
  sub: string;
  gradient: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="rounded-2xl p-4 cursor-pointer hover:opacity-90 transition-opacity relative overflow-hidden text-left w-full"
      style={{ background: gradient }}
    >
      <div className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center">
        <ChevronRight size={12} className="text-white" />
      </div>
      <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center mb-3">
        <Icon size={18} className="text-white" />
      </div>
      <p className="font-bold text-white text-sm">{label}</p>
      <p className="text-white/70 text-[10px] mt-0.5 leading-snug">{sub}</p>
    </button>
  );
}

export default function FrontDeskDashboard({ onNavigate }: { onNavigate: (s: string) => void }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/front-desk/stats")
      .then(r => r.ok ? r.json() : null)
      .then(data => setStats(data ?? {
        visitors:   { total: 0, today: 0, active: 0 },
        inquiries:  { total: 0, pending: 0, confirmed: 0, new: 0 },
        complaints: { total: 0, open: 0, inProgress: 0, resolved: 0 },
      }))
      .catch(() => setStats({
        visitors:   { total: 0, today: 0, active: 0 },
        inquiries:  { total: 0, pending: 0, confirmed: 0, new: 0 },
        complaints: { total: 0, open: 0, inProgress: 0, resolved: 0 },
      }))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 space-y-5">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-52 rounded-2xl" />
          <Skeleton className="h-40 rounded-2xl" />
        </div>
        <div className="lg:col-span-2 space-y-4">
          <Skeleton className="h-40 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-36 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

      {/* ── LEFT COLUMN (3/5) ─────────────────────────────── */}
      <div className="lg:col-span-3 space-y-6">

        {/* Greeting */}
        <motion.div {...fadeUp(0)}>
          <h1 className="text-3xl font-black text-slate-800 dark:text-white">
            Front Desk <span>👋</span>
          </h1>
          <p className="text-slate-400 dark:text-slate-400 text-sm mt-1.5 leading-relaxed">
            Here's today's activity overview.<br />
            Manage visitors, inquiries and complaints from one place.
          </p>
        </motion.div>

        {/* Visitor stats card */}
        <motion.div {...fadeUp(0.08)}>
          <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">Visitors</p>
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-gray-900/20 border border-slate-100 dark:border-gray-700 overflow-hidden">
            <div className="relative">
              <div className="h-16"
                style={{ background: "linear-gradient(135deg, #3b82f6 0%, #6366f1 60%, #8b5cf6 100%)" }}>
                <div className="w-full h-full"
                  style={{ backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.25) 1.5px, transparent 1.5px)", backgroundSize: "18px 18px" }} />
              </div>
            </div>
            <div className="px-5 py-4">
              <div className="flex items-center gap-4 flex-wrap">
                <StatBlock value={stats!.visitors.today} label="Today" />
                <Divider />
                <StatBlock value={stats!.visitors.active} label="Active Now" />
                <Divider />
                <StatBlock value={stats!.visitors.total} label="All-Time" />
              </div>
            </div>
          </div>
        </motion.div>

        {/* Inquiries card */}
        <motion.div {...fadeUp(0.14)}>
          <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">Admission Inquiries</p>
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-gray-900/20 border border-slate-100 dark:border-gray-700 p-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { value: stats!.inquiries.new,       label: "New",       color: "#f59e0b" },
                { value: stats!.inquiries.pending,   label: "Follow-Up", color: "#ef4444" },
                { value: stats!.inquiries.confirmed, label: "Confirmed", color: "#16a34a" },
                { value: stats!.inquiries.total,     label: "Total",     color: "#8b5cf6" },
              ].map(s => (
                <div key={s.label} className="flex flex-col items-center py-3 rounded-xl bg-slate-50 dark:bg-gray-700 border border-slate-100 dark:border-gray-600">
                  <p className="text-2xl font-black" style={{ color: s.color }}>{s.value}</p>
                  <p className="text-[11px] font-semibold text-slate-400 dark:text-slate-400 mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Complaints card */}
        <motion.div {...fadeUp(0.2)}>
          <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">Complaints</p>
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-gray-900/20 border border-slate-100 dark:border-gray-700 p-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { value: stats!.complaints.open,       label: "Open",       color: "#ef4444" },
                { value: stats!.complaints.inProgress, label: "In Progress", color: "#f59e0b" },
                { value: stats!.complaints.resolved,   label: "Resolved",   color: "#16a34a" },
                { value: stats!.complaints.total,      label: "Total",      color: "#6b7280" },
              ].map(s => (
                <div key={s.label} className="flex flex-col items-center py-3 rounded-xl bg-slate-50 dark:bg-gray-700 border border-slate-100 dark:border-gray-600">
                  <p className="text-2xl font-black" style={{ color: s.color }}>{s.value}</p>
                  <p className="text-[11px] font-semibold text-slate-400 dark:text-slate-400 mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Gate Passes card */}
        {stats!.gatePasses && (
          <motion.div {...fadeUp(0.26)}>
            <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">Gate Passes — Today</p>
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-gray-900/20 border border-slate-100 dark:border-gray-700 p-5">
              <div className="grid grid-cols-5 gap-3">
                {[
                  { value: stats!.gatePasses!.today,    label: "Total",    color: "#1e3a5f" },
                  { value: stats!.gatePasses!.pending,  label: "Pending",  color: "#d97706" },
                  { value: stats!.gatePasses!.approved, label: "Approved", color: "#059669" },
                  { value: stats!.gatePasses!.outside,  label: "Outside",  color: "#dc2626" },
                  { value: stats!.gatePasses!.returned, label: "Returned", color: "#6b7280" },
                ].map(s => (
                  <div key={s.label} className="flex flex-col items-center py-3 rounded-xl bg-slate-50 dark:bg-gray-700 border border-slate-100 dark:border-gray-600">
                    <p className="text-2xl font-black" style={{ color: s.color }}>{s.value}</p>
                    <p className="text-[11px] font-semibold text-slate-400 dark:text-slate-400 mt-0.5">{s.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

      </div>

      {/* ── RIGHT COLUMN (2/5) ─────────────────────────────── */}
      <div className="lg:col-span-2 space-y-5">

        {/* Summary card */}
        <motion.div {...fadeUp(0.1)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-gray-900/20 border border-slate-100 dark:border-gray-700 overflow-hidden">
            <div className="h-20 relative"
              style={{ background: "linear-gradient(135deg, #7c3aed 0%, #6366f1 40%, #3b82f6 100%)" }}>
              <div className="w-full h-full"
                style={{ backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.3) 1.5px, transparent 1.5px)", backgroundSize: "18px 18px" }} />
              <div className="absolute bottom-0 translate-y-1/2 left-5">
                <div className="w-16 h-16 rounded-2xl border-4 border-white dark:border-gray-800 shadow-md flex items-center justify-center z-10"
                  style={{ background: "linear-gradient(135deg, #6d28d9, #7c3aed)" }}>
                  <Shield size={24} className="text-white" />
                </div>
              </div>
            </div>
            <div className="px-5 pb-4 pt-12">
              <p className="font-bold text-slate-800 dark:text-white">Front Desk</p>
              <p className="text-xs text-slate-400 dark:text-slate-400 mt-0.5">Reception &amp; Visitor Management</p>
              <div className="flex items-center mt-4 pt-4 border-t border-slate-100 dark:border-gray-700 gap-4 flex-wrap">
                <StatBlock value={stats!.visitors.today} label="Visitors Today" />
                <Divider />
                <StatBlock value={stats!.inquiries.new} label="New Inquiries" />
                <Divider />
                <StatBlock value={stats!.complaints.open} label="Open Cases" />
              </div>
            </div>
          </div>
        </motion.div>

        {/* Quick actions */}
        <motion.div {...fadeUp(0.18)}>
          <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">Quick Actions</p>
          <div className="grid grid-cols-2 gap-3">
            <ActionTile
              icon={UserPlus}
              label="Register Visitor"
              sub="Log visitor entry"
              gradient="linear-gradient(135deg, #3b82f6, #6366f1)"
              onClick={() => onNavigate("visitors")}
            />
            <ActionTile
              icon={PhoneCall}
              label="New Inquiry"
              sub="Admission enquiry"
              gradient="linear-gradient(135deg, #f59e0b, #f97316)"
              onClick={() => onNavigate("inquiries")}
            />
            <ActionTile
              icon={AlertCircle}
              label="Log Complaint"
              sub="Record a complaint"
              gradient="linear-gradient(135deg, #ef4444, #f43f5e)"
              onClick={() => onNavigate("complaints")}
            />
            <ActionTile
              icon={ClipboardCheck}
              label="Gate Passes"
              sub="Manage exits"
              gradient="linear-gradient(135deg, #059669, #10b981)"
              onClick={() => onNavigate("gate-passes")}
            />
          </div>
        </motion.div>

        {/* Status pills */}
        <motion.div {...fadeUp(0.26)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-gray-900/20 border border-slate-100 dark:border-gray-700 p-4">
            <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">Live Status</p>
            <div className="space-y-2.5">
              {[
                { icon: UserCheck,   label: "Active visitors on campus",      value: stats!.visitors.active,                                    color: "#3b82f6", bg: "#eff6ff", darkBg: "rgba(59,130,246,0.15)" },
                { icon: Clock,       label: "Inquiries awaiting follow-up",   value: stats!.inquiries.pending,                                  color: "#f59e0b", bg: "#fffbeb", darkBg: "rgba(245,158,11,0.15)" },
                { icon: AlertCircle, label: "Complaints unresolved",          value: stats!.complaints.open + stats!.complaints.inProgress,     color: "#ef4444", bg: "#fef2f2", darkBg: "rgba(239,68,68,0.15)" },
                { icon: CheckCircle, label: "Resolved complaints",            value: stats!.complaints.resolved,                                color: "#16a34a", bg: "#f0fdf4", darkBg: "rgba(22,163,74,0.15)" },
                { icon: LogOut,      label: "Students outside campus",        value: stats!.gatePasses?.outside ?? 0,                          color: "#7c3aed", bg: "#f5f3ff", darkBg: "rgba(124,58,237,0.15)" },
              ].map(item => (
                <div key={item.label} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: item.bg }}>
                    <item.icon size={14} style={{ color: item.color }} />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-300 flex-1 leading-tight">{item.label}</p>
                  <span className="text-sm font-black" style={{ color: item.color }}>{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Quick links */}
        <motion.div {...fadeUp(0.32)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm dark:shadow-gray-900/20 border border-slate-100 dark:border-gray-700">
            <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">Navigate</p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "Visitors",    icon: Users,          section: "visitors" },
                { label: "Inquiries",   icon: UserPlus,       section: "inquiries" },
                { label: "Complaints",  icon: MessageSquare,  section: "complaints" },
                { label: "Gate Passes", icon: ClipboardCheck, section: "gate-passes" },
              ].map(a => (
                <button key={a.section} onClick={() => onNavigate(a.section)}
                  className="flex flex-col items-center gap-1.5 p-2 rounded-xl bg-slate-50 dark:bg-gray-700 border border-slate-100 dark:border-gray-600 hover:bg-violet-50 dark:hover:bg-violet-900/30 hover:border-violet-200 dark:hover:border-violet-700 cursor-pointer transition-all text-center">
                  <div className="w-7 h-7 rounded-lg bg-violet-100 dark:bg-violet-900/50 flex items-center justify-center text-violet-600 dark:text-violet-300">
                    <a.icon size={13} />
                  </div>
                  <p className="text-[9px] font-semibold text-slate-500 dark:text-slate-300 leading-tight">{a.label}</p>
                </button>
              ))}
            </div>
          </div>
        </motion.div>

      </div>
    </div>
  );
}
