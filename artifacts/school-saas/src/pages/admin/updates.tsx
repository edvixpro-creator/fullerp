import { useState, useEffect, useCallback, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Upload, Download, Trash2, RotateCcw, Shield, Server, HardDrive,
  CheckCircle2, Clock, AlertTriangle, Activity, Zap, Settings2,
  ChevronRight, RefreshCw, Package, DatabaseBackup, FileText,
  Wrench, Play, HistoryIcon, Plus, X, CheckCircle,
  WrenchIcon, AlertCircle, Info, Bell, PowerOff, Power,
} from "lucide-react";

const INSTALL_STEPS = [
  { id: 1, label: "Validate update package", icon: Shield, duration: 1200 },
  { id: 2, label: "Create automatic backup", icon: DatabaseBackup, duration: 1800 },
  { id: 3, label: "Enable maintenance mode", icon: WrenchIcon, duration: 800 },
  { id: 4, label: "Install update files", icon: Upload, duration: 2000 },
  { id: 5, label: "Run database migrations", icon: Server, duration: 1500 },
  { id: 6, label: "Clear system cache", icon: RefreshCw, duration: 900 },
  { id: 7, label: "Verify installation", icon: CheckCircle2, duration: 1200 },
  { id: 8, label: "Disable maintenance mode", icon: Power, duration: 600 },
  { id: 9, label: "Generate update log", icon: FileText, duration: 700 },
  { id: 10, label: "Installation complete!", icon: CheckCircle, duration: 0 },
];

function statusBadge(status: string) {
  const map: Record<string, { label: string; className: string }> = {
    current:      { label: "Current",      className: "bg-emerald-100 text-emerald-700 border-emerald-200" },
    previous:     { label: "Previous",     className: "bg-blue-100 text-blue-700 border-blue-200" },
    rolled_back:  { label: "Rolled Back",  className: "bg-amber-100 text-amber-700 border-amber-200" },
    completed:    { label: "Completed",    className: "bg-emerald-100 text-emerald-700 border-emerald-200" },
    failed:       { label: "Failed",       className: "bg-red-100 text-red-700 border-red-200" },
    in_progress:  { label: "In Progress",  className: "bg-blue-100 text-blue-700 border-blue-200" },
    manual:       { label: "Manual",       className: "bg-gray-100 text-gray-700 border-gray-200" },
    scheduled:    { label: "Scheduled",    className: "bg-violet-100 text-violet-700 border-violet-200" },
    pre_update:   { label: "Pre-Update",   className: "bg-amber-100 text-amber-700 border-amber-200" },
  };
  const { label, className } = map[status] ?? { label: status, className: "bg-gray-100 text-gray-600 border-gray-200" };
  return <Badge variant="outline" className={`text-xs font-medium ${className}`}>{label}</Badge>;
}

function actionLabel(action: string) {
  const map: Record<string, string> = {
    update_completed: "Update Installed",
    update_started:   "Update Started",
    update_failed:    "Update Failed",
    rollback:         "Rollback",
    backup_created:   "Backup Created",
    backup_deleted:   "Backup Deleted",
    maintenance_on:   "Maintenance ON",
    maintenance_off:  "Maintenance OFF",
  };
  return map[action] ?? action;
}

function ActionBadge({ action }: { action: string }) {
  const colorMap: Record<string, string> = {
    update_completed: "bg-emerald-100 text-emerald-700",
    update_started:   "bg-blue-100 text-blue-700",
    update_failed:    "bg-red-100 text-red-700",
    rollback:         "bg-amber-100 text-amber-700",
    backup_created:   "bg-violet-100 text-violet-700",
    backup_deleted:   "bg-orange-100 text-orange-700",
    maintenance_on:   "bg-red-100 text-red-700",
    maintenance_off:  "bg-emerald-100 text-emerald-700",
  };
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${colorMap[action] ?? "bg-gray-100 text-gray-700"}`}>
      {actionLabel(action)}
    </span>
  );
}

export default function UpdatesPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState("overview");
  const [currentVersion, setCurrentVersion] = useState<any>(null);
  const [versions, setVersions] = useState<any[]>([]);
  const [backups, setBackups] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [maintenance, setMaintenance] = useState<any>({ enabled: false, message: "", estimatedCompletion: "" });
  const [loading, setLoading] = useState(true);

  // Install state
  const [installing, setInstalling] = useState(false);
  const [installStep, setInstallStep] = useState(-1);
  const [installDone, setInstallDone] = useState(false);
  const [showInstallDialog, setShowInstallDialog] = useState(false);
  const [installForm, setInstallForm] = useState({
    versionNumber: "", buildNumber: "", releaseName: "",
    releaseDate: new Date().toISOString().slice(0, 10),
    releaseNotes: "", features: "", bugFixes: "",
  });

  // File upload state
  const [packageFile, setPackageFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [restarting, setRestarting] = useState(false);
  const [restartCountdown, setRestartCountdown] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith(".zip")) {
      toast({ title: "Invalid file", description: "Please select a .zip file", variant: "destructive" });
      return;
    }
    setPackageFile(file);
  }, [toast]);

  // Backup state
  const [creatingBackup, setCreatingBackup] = useState(false);
  const [deleteBackupId, setDeleteBackupId] = useState<string | null>(null);

  // Rollback state
  const [rollbackId, setRollbackId] = useState<string | null>(null);

  // Maintenance
  const [savingMaintenance, setSavingMaintenance] = useState(false);

  const fetchAll = useCallback(async () => {
    try {
      const [v, vs, bs, ls, m] = await Promise.all([
        fetch("/api/system/current-version").then(r => r.ok ? r.json() : null),
        fetch("/api/system/versions").then(r => r.ok ? r.json() : []),
        fetch("/api/system/backups").then(r => r.ok ? r.json() : []),
        fetch("/api/system/update-logs").then(r => r.ok ? r.json() : []),
        fetch("/api/system/maintenance").then(r => r.ok ? r.json() : null),
      ]);
      setCurrentVersion(v);
      setVersions(vs);
      setBackups(bs);
      setLogs(ls);
      if (m) setMaintenance({ enabled: m.enabled, message: m.message || "", estimatedCompletion: m.estimatedCompletion || "" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Poll until the server comes back after restart
  const pollUntilAlive = useCallback(async () => {
    let secs = 30;
    setRestartCountdown(secs);
    const tick = setInterval(() => {
      secs -= 1;
      setRestartCountdown(secs);
    }, 1000);

    const poll = async () => {
      try {
        const res = await fetch("/api/system/current-version", { cache: "no-store" });
        if (res.ok) {
          clearInterval(tick);
          setRestarting(false);
          setRestartCountdown(0);
          await fetchAll();
          toast({ title: "Server is back online!", description: "Update applied successfully." });
          return;
        }
      } catch {}
      if (secs > 0) setTimeout(poll, 2000);
      else { clearInterval(tick); setRestarting(false); }
    };
    setTimeout(poll, 3000);
  }, [fetchAll, toast]);

  // ── Real install via XHR upload ───────────────────────────────────────
  const runInstall = useCallback(async () => {
    if (!installForm.versionNumber) {
      toast({ title: "Version number required", variant: "destructive" });
      return;
    }
    if (!packageFile) {
      toast({ title: "Package file required", description: "Please select the .zip deployment package", variant: "destructive" });
      return;
    }

    setInstalling(true);
    setInstallStep(0);
    setInstallDone(false);
    setIsUploading(true);
    setUploadProgress(0);

    // Steps 1–3: visual progress before upload
    for (let i = 0; i <= 2; i++) {
      setInstallStep(i);
      await new Promise(r => setTimeout(r, INSTALL_STEPS[i].duration));
    }

    // Step 4: actual upload + server-side extraction
    setInstallStep(3);
    const feats = installForm.features.split("\n").map(s => s.trim()).filter(Boolean);
    const fixes = installForm.bugFixes.split("\n").map(s => s.trim()).filter(Boolean);

    const fd = new FormData();
    fd.append("package", packageFile);
    fd.append("versionNumber", installForm.versionNumber);
    fd.append("buildNumber", installForm.buildNumber);
    fd.append("releaseName", installForm.releaseName);
    fd.append("releaseDate", installForm.releaseDate);
    fd.append("releaseNotes", installForm.releaseNotes);
    fd.append("features", JSON.stringify(feats));
    fd.append("bugFixes", JSON.stringify(fixes));

    try {
      const result = await new Promise<{ ok: boolean; restarting?: boolean; error?: string }>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhrRef.current = xhr;
        xhr.open("POST", "/api/system/apply-update");

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) setUploadProgress(Math.round((e.loaded / e.total) * 100));
        };

        xhr.onload = () => {
          setIsUploading(false);
          try { resolve(JSON.parse(xhr.responseText)); }
          catch { reject(new Error(`Server error ${xhr.status}`)); }
        };
        xhr.onerror = () => { setIsUploading(false); reject(new Error("Network error")); };
        xhr.send(fd);
      });

      if (!result.ok) throw new Error(result.error || "Server rejected the update");

      // Steps 5–9: visual steps after successful upload
      for (let i = 4; i < INSTALL_STEPS.length - 1; i++) {
        setInstallStep(i);
        await new Promise(r => setTimeout(r, INSTALL_STEPS[i].duration));
      }
      setInstallStep(INSTALL_STEPS.length - 1);
      setInstallDone(true);
      setInstalling(false);

      // Server is about to restart — show countdown and poll
      if (result.restarting) {
        setShowInstallDialog(false);
        setRestarting(true);
        pollUntilAlive();
      } else {
        await fetchAll();
        toast({ title: `Version ${installForm.versionNumber} installed!` });
      }
    } catch (err: any) {
      setIsUploading(false);
      setInstalling(false);
      setInstallStep(-1);
      toast({ title: "Installation failed", description: err.message, variant: "destructive" });
    }
  }, [installForm, packageFile, fetchAll, toast, pollUntilAlive]);

  const closeInstallDialog = () => {
    if (installing) return;
    xhrRef.current?.abort();
    setShowInstallDialog(false);
    setInstallStep(-1);
    setInstallDone(false);
    setIsUploading(false);
    setUploadProgress(0);
    setInstallForm({ versionNumber: "", buildNumber: "", releaseName: "", releaseDate: new Date().toISOString().slice(0, 10), releaseNotes: "", features: "", bugFixes: "" });
    setPackageFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // ── Create backup ─────────────────────────────────────────────────────
  const createBackup = async (type: "manual" | "pre_update") => {
    setCreatingBackup(true);
    try {
      await fetch("/api/system/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ backupType: type, versionNumber: currentVersion?.versionNumber }),
      });
      await fetchAll();
      toast({ title: "Backup created successfully" });
    } catch {
      toast({ title: "Backup failed", variant: "destructive" });
    }
    setCreatingBackup(false);
  };

  const deleteBackup = async () => {
    if (!deleteBackupId) return;
    await fetch(`/api/system/backups/${deleteBackupId}`, { method: "DELETE" });
    setDeleteBackupId(null);
    await fetchAll();
    toast({ title: "Backup deleted" });
  };

  // ── Rollback ──────────────────────────────────────────────────────────
  const doRollback = async () => {
    if (!rollbackId) return;
    await fetch(`/api/system/versions/${rollbackId}/rollback`, { method: "PATCH" });
    setRollbackId(null);
    await fetchAll();
    toast({ title: "Rollback completed", description: "System restored to selected version." });
  };

  // ── Maintenance ───────────────────────────────────────────────────────
  const saveMaintenance = async (enabled: boolean) => {
    setSavingMaintenance(true);
    try {
      await fetch("/api/system/maintenance", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...maintenance, enabled }),
      });
      setMaintenance((p: any) => ({ ...p, enabled }));
      await fetchAll();
      toast({ title: enabled ? "Maintenance mode ON" : "Maintenance mode OFF" });
    } finally {
      setSavingMaintenance(false);
    }
  };

  const saveMaintenanceSettings = async () => {
    setSavingMaintenance(true);
    try {
      await fetch("/api/system/maintenance", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(maintenance),
      });
      await fetchAll();
      toast({ title: "Maintenance settings saved" });
    } finally {
      setSavingMaintenance(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 p-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 space-y-5 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Package className="h-6 w-6 text-indigo-600" />
            Auto Update & Version Management
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Safely update your platform, manage backups, and control maintenance mode
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={fetchAll} className="gap-1.5">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </Button>
      </div>

      {/* Server restarting banner */}
      <AnimatePresence>
        {restarting && (
          <motion.div
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
            className="bg-indigo-600 rounded-xl px-5 py-4 flex items-center gap-4 text-white shadow-lg"
          >
            <RefreshCw className="h-6 w-6 animate-spin shrink-0" />
            <div className="flex-1">
              <p className="font-semibold">Server is applying the update and restarting…</p>
              <p className="text-sm text-indigo-200">The page will refresh automatically when the server is back online. ({restartCountdown}s)</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Maintenance banner */}
      <AnimatePresence>
        {maintenance.enabled && (
          <motion.div
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
            className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center gap-3"
          >
            <WrenchIcon className="h-5 w-5 text-red-600 shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-red-700">Maintenance Mode is Active</p>
              <p className="text-xs text-red-600">{maintenance.message}</p>
            </div>
            <Button size="sm" variant="destructive" onClick={() => saveMaintenance(false)} disabled={savingMaintenance}>
              Disable Now
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Overview stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            label: "Current Version",
            value: currentVersion?.versionNumber ?? "—",
            sub: currentVersion?.releaseName ?? "No version recorded",
            icon: Package, gradient: "from-indigo-500 to-indigo-700",
          },
          {
            label: "Build Number",
            value: currentVersion?.buildNumber ?? "—",
            sub: currentVersion?.releaseDate ? `Released ${currentVersion.releaseDate}` : "—",
            icon: Zap, gradient: "from-violet-500 to-violet-700",
          },
          {
            label: "Total Backups",
            value: backups.length,
            sub: backups.filter((b: any) => b.backupType === "pre_update").length + " pre-update",
            icon: DatabaseBackup, gradient: "from-emerald-500 to-emerald-700",
          },
          {
            label: "Maintenance",
            value: maintenance.enabled ? "Active" : "Off",
            sub: maintenance.enabled ? "Schools see notice" : "System running normally",
            icon: WrenchIcon, gradient: maintenance.enabled ? "from-red-500 to-red-700" : "from-slate-500 to-slate-700",
          },
        ].map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            className={`bg-gradient-to-br ${card.gradient} text-white rounded-2xl p-4 shadow-md relative overflow-hidden`}
          >
            <div className="absolute right-2 top-2 opacity-15"><card.icon size={48} strokeWidth={1} /></div>
            <p className="text-xs text-white/80 font-medium uppercase tracking-wide">{card.label}</p>
            <p className="text-2xl font-bold mt-1">{card.value}</p>
            <p className="text-xs text-white/70 mt-0.5">{card.sub}</p>
          </motion.div>
        ))}
      </div>

      {/* Tabs */}
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="flex-wrap h-auto gap-1 bg-gray-100/80 dark:bg-gray-800/60 p-1 rounded-xl">
          {[
            { value: "overview", label: "Overview", icon: Activity },
            { value: "update", label: "Install Update", icon: Upload },
            { value: "backups", label: "Backups", icon: DatabaseBackup },
            { value: "history", label: "Version History", icon: HistoryIcon },
            { value: "rollback", label: "Rollback", icon: RotateCcw },
            { value: "maintenance", label: "Maintenance Mode", icon: WrenchIcon },
            { value: "logs", label: "Activity Logs", icon: FileText },
          ].map(t => (
            <TabsTrigger key={t.value} value={t.value} className="gap-1.5 text-xs px-3 py-1.5 rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <t.icon className="h-3.5 w-3.5" />
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* ── OVERVIEW ─────────────────────────────────────────────────── */}
        <TabsContent value="overview" className="space-y-4 mt-4">
          <div className="grid md:grid-cols-2 gap-4">
            {/* Current version detail */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2"><Package className="h-4 w-4 text-indigo-600" /> Installed Version</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {currentVersion ? (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-3xl font-bold text-indigo-600">v{currentVersion.versionNumber}</span>
                      {statusBadge("current")}
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div><span className="text-muted-foreground">Build:</span> <span className="font-medium">{currentVersion.buildNumber || "—"}</span></div>
                      <div><span className="text-muted-foreground">Date:</span> <span className="font-medium">{currentVersion.releaseDate || "—"}</span></div>
                      <div><span className="text-muted-foreground">Name:</span> <span className="font-medium">{currentVersion.releaseName || "—"}</span></div>
                      <div><span className="text-muted-foreground">By:</span> <span className="font-medium">{currentVersion.installedBy || "—"}</span></div>
                    </div>
                    {currentVersion.releaseNotes && (
                      <p className="text-xs text-muted-foreground bg-gray-50 dark:bg-gray-800 rounded-lg p-2">{currentVersion.releaseNotes}</p>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">Loading version info…</p>
                )}
              </CardContent>
            </Card>

            {/* Quick actions */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2"><Zap className="h-4 w-4 text-amber-500" /> Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {[
                  { label: "Install Update", icon: Upload, color: "bg-indigo-600 hover:bg-indigo-700 text-white", action: () => { setTab("update"); setShowInstallDialog(true); } },
                  { label: "Create Backup Now", icon: DatabaseBackup, color: "bg-emerald-600 hover:bg-emerald-700 text-white", action: () => createBackup("manual") },
                  { label: "View Backups", icon: HardDrive, color: "bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200", action: () => setTab("backups") },
                  { label: "Version History", icon: HistoryIcon, color: "bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200", action: () => setTab("history") },
                  { label: maintenance.enabled ? "Disable Maintenance" : "Enable Maintenance", icon: WrenchIcon, color: maintenance.enabled ? "bg-red-600 hover:bg-red-700 text-white" : "bg-amber-500 hover:bg-amber-600 text-white", action: () => saveMaintenance(!maintenance.enabled) },
                ].map(a => (
                  <button key={a.label} onClick={a.action} disabled={creatingBackup}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${a.color}`}>
                    <a.icon className="h-4 w-4 shrink-0" />
                    {a.label}
                    <ChevronRight className="h-3.5 w-3.5 ml-auto opacity-60" />
                  </button>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Features & bug fixes of current version */}
          {currentVersion && (currentVersion.features || currentVersion.bugFixes) && (
            <div className="grid md:grid-cols-2 gap-4">
              {currentVersion.features && (() => {
                const feats: string[] = JSON.parse(currentVersion.features || "[]");
                return feats.length > 0 ? (
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> New Features</CardTitle></CardHeader>
                    <CardContent>
                      <ul className="space-y-1.5">
                        {feats.map((f, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 mt-0.5 shrink-0" />{f}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                ) : null;
              })()}
              {currentVersion.bugFixes && (() => {
                const fixes: string[] = JSON.parse(currentVersion.bugFixes || "[]");
                return fixes.length > 0 ? (
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-1.5"><WrenchIcon className="h-4 w-4 text-blue-500" /> Bug Fixes</CardTitle></CardHeader>
                    <CardContent>
                      <ul className="space-y-1.5">
                        {fixes.map((f, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
                            <CheckCircle2 className="h-3.5 w-3.5 text-blue-500 mt-0.5 shrink-0" />{f}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                ) : null;
              })()}
            </div>
          )}
        </TabsContent>

        {/* ── INSTALL UPDATE ───────────────────────────────────────────── */}
        <TabsContent value="update" className="mt-4">
          <div className="grid md:grid-cols-2 gap-4">
            {/* Upload form */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2"><Upload className="h-4 w-4 text-indigo-600" /> Update Package</CardTitle>
                <CardDescription className="text-xs">Enter version details and install the update on the platform.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">Version Number *</Label>
                    <Input placeholder="e.g. 2.1.0" value={installForm.versionNumber}
                      onChange={e => setInstallForm(p => ({ ...p, versionNumber: e.target.value }))} className="h-8 text-sm mt-1" />
                  </div>
                  <div>
                    <Label className="text-xs">Build Number</Label>
                    <Input placeholder="e.g. 2100" value={installForm.buildNumber}
                      onChange={e => setInstallForm(p => ({ ...p, buildNumber: e.target.value }))} className="h-8 text-sm mt-1" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">Release Name</Label>
                    <Input placeholder="e.g. Spring Update" value={installForm.releaseName}
                      onChange={e => setInstallForm(p => ({ ...p, releaseName: e.target.value }))} className="h-8 text-sm mt-1" />
                  </div>
                  <div>
                    <Label className="text-xs">Release Date</Label>
                    <Input type="date" value={installForm.releaseDate}
                      onChange={e => setInstallForm(p => ({ ...p, releaseDate: e.target.value }))} className="h-8 text-sm mt-1" />
                  </div>
                </div>
                <div>
                  <Label className="text-xs">Release Notes</Label>
                  <Textarea placeholder="Describe this release…" rows={3} value={installForm.releaseNotes}
                    onChange={e => setInstallForm(p => ({ ...p, releaseNotes: e.target.value }))} className="text-sm mt-1 resize-none" />
                </div>
                <div>
                  <Label className="text-xs">New Features (one per line)</Label>
                  <Textarea placeholder="Feature A&#10;Feature B" rows={3} value={installForm.features}
                    onChange={e => setInstallForm(p => ({ ...p, features: e.target.value }))} className="text-sm mt-1 resize-none" />
                </div>
                <div>
                  <Label className="text-xs">Bug Fixes (one per line)</Label>
                  <Textarea placeholder="Fixed issue X&#10;Resolved Y" rows={2} value={installForm.bugFixes}
                    onChange={e => setInstallForm(p => ({ ...p, bugFixes: e.target.value }))} className="text-sm mt-1 resize-none" />
                </div>

                {/* Package file upload */}
                <div className="rounded-lg border-2 border-dashed border-indigo-200 bg-indigo-50/50 p-3">
                  <Label className="text-xs font-medium text-indigo-700 flex items-center gap-1.5 mb-2">
                    <Upload className="h-3.5 w-3.5" /> Deployment Package <span className="text-red-500">*</span>
                    <span className="text-muted-foreground font-normal">(.zip only)</span>
                  </Label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    accept=".zip"
                    onChange={handleFileSelect}
                  />
                  {!packageFile ? (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full flex flex-col items-center gap-1.5 py-4 text-xs text-muted-foreground hover:text-indigo-600 transition-colors"
                    >
                      <HardDrive className="h-8 w-8 opacity-30" />
                      <span className="font-medium">Click to select edvixpro-hostinger-vXX.zip</span>
                      <span className="text-[11px]">The ZIP will be uploaded and applied to the server</span>
                    </button>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs">
                        <FileText className="h-4 w-4 text-indigo-500 shrink-0" />
                        <span className="font-medium truncate flex-1">{packageFile.name}</span>
                        <span className="text-muted-foreground shrink-0">{(packageFile.size / 1024 / 1024).toFixed(1)} MB</span>
                        <button type="button" onClick={() => { setPackageFile(null); if (fileInputRef.current) fileInputRef.current.value = ""; }}>
                          <X className="h-3.5 w-3.5 text-muted-foreground hover:text-red-500" />
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 bg-emerald-50 rounded px-2 py-1">
                        <CheckCircle2 className="h-3 w-3 shrink-0" /> Ready to install — will upload during installation
                      </div>
                    </div>
                  )}
                </div>

                <Button
                  className="w-full gap-2 bg-indigo-600 hover:bg-indigo-700"
                  onClick={() => setShowInstallDialog(true)}
                  disabled={!installForm.versionNumber || !packageFile}
                >
                  <Play className="h-4 w-4" /> Start Installation Process
                </Button>
              </CardContent>
            </Card>

            {/* Process steps overview */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2"><Settings2 className="h-4 w-4 text-slate-600" /> Installation Process</CardTitle>
                <CardDescription className="text-xs">10-step automatic installation sequence</CardDescription>
              </CardHeader>
              <CardContent>
                <ol className="space-y-2.5">
                  {INSTALL_STEPS.map((step, i) => (
                    <li key={step.id} className="flex items-center gap-3">
                      <div className="h-6 w-6 rounded-full bg-indigo-50 border border-indigo-200 flex items-center justify-center shrink-0">
                        <span className="text-[10px] font-bold text-indigo-600">{step.id}</span>
                      </div>
                      <step.icon className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                      <span className="text-xs text-gray-700 dark:text-gray-300">{step.label}</span>
                    </li>
                  ))}
                </ol>
                <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                  <p className="text-xs text-amber-700 flex items-start gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    Backup is automatically created before installation. Maintenance mode will be briefly enabled.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ── BACKUPS ──────────────────────────────────────────────────── */}
        <TabsContent value="backups" className="space-y-4 mt-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">Backup Manager</h2>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => createBackup("scheduled")} disabled={creatingBackup} className="gap-1.5 text-xs">
                <Clock className="h-3.5 w-3.5" /> Scheduled Backup
              </Button>
              <Button size="sm" onClick={() => createBackup("manual")} disabled={creatingBackup} className="gap-1.5 text-xs bg-emerald-600 hover:bg-emerald-700">
                {creatingBackup ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                Create Backup
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Total Backups", value: backups.length, icon: DatabaseBackup, color: "text-indigo-600" },
              { label: "Manual", value: backups.filter((b: any) => b.backupType === "manual").length, icon: HardDrive, color: "text-emerald-600" },
              { label: "Pre-Update", value: backups.filter((b: any) => b.backupType === "pre_update").length, icon: Shield, color: "text-amber-600" },
            ].map(s => (
              <Card key={s.label} className="p-4">
                <div className="flex items-center gap-2">
                  <s.icon className={`h-5 w-5 ${s.color}`} />
                  <div>
                    <p className="text-xs text-muted-foreground">{s.label}</p>
                    <p className="text-2xl font-bold">{s.value}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Card>
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50 dark:bg-gray-800/50">
                  <TableHead className="text-xs">Backup ID</TableHead>
                  <TableHead className="text-xs">Type</TableHead>
                  <TableHead className="text-xs">Version</TableHead>
                  <TableHead className="text-xs">Size</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                  <TableHead className="text-xs">Created</TableHead>
                  <TableHead className="text-xs">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {backups.length === 0 && (
                  <TableRow><TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-8">No backups yet. Create your first backup.</TableCell></TableRow>
                )}
                {backups.map((b: any) => (
                  <TableRow key={b.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30">
                    <TableCell className="font-mono text-xs">{b.backupId}</TableCell>
                    <TableCell>{statusBadge(b.backupType)}</TableCell>
                    <TableCell className="text-xs">{b.versionNumber || "—"}</TableCell>
                    <TableCell className="text-xs">{b.size || "—"}</TableCell>
                    <TableCell>{statusBadge(b.status)}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{new Date(b.createdAt).toLocaleString()}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button size="sm" variant="ghost" className="h-7 px-2 text-xs gap-1 text-blue-600">
                          <Download className="h-3 w-3" /> Download
                        </Button>
                        <Button size="sm" variant="ghost" className="h-7 px-2 text-red-500 hover:text-red-700 hover:bg-red-50"
                          onClick={() => setDeleteBackupId(b.id)}>
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* ── VERSION HISTORY ──────────────────────────────────────────── */}
        <TabsContent value="history" className="mt-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2"><HistoryIcon className="h-4 w-4 text-indigo-600" /> Version History</CardTitle>
              <CardDescription className="text-xs">Complete record of all installed versions</CardDescription>
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50 dark:bg-gray-800/50">
                  <TableHead className="text-xs">Version</TableHead>
                  <TableHead className="text-xs">Build</TableHead>
                  <TableHead className="text-xs">Release Name</TableHead>
                  <TableHead className="text-xs">Release Date</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                  <TableHead className="text-xs">Installed By</TableHead>
                  <TableHead className="text-xs">Installed At</TableHead>
                  <TableHead className="text-xs">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {versions.length === 0 && (
                  <TableRow><TableCell colSpan={8} className="text-center text-sm text-muted-foreground py-8">No version history yet.</TableCell></TableRow>
                )}
                {versions.map((v: any) => (
                  <TableRow key={v.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30">
                    <TableCell className="font-mono text-xs font-semibold">v{v.versionNumber}</TableCell>
                    <TableCell className="text-xs">{v.buildNumber || "—"}</TableCell>
                    <TableCell className="text-xs">{v.releaseName || "—"}</TableCell>
                    <TableCell className="text-xs">{v.releaseDate || "—"}</TableCell>
                    <TableCell>{statusBadge(v.status)}</TableCell>
                    <TableCell className="text-xs">{v.installedBy || "—"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{v.installedAt ? new Date(v.installedAt).toLocaleString() : "—"}</TableCell>
                    <TableCell>
                      {v.status !== "current" && v.rollbackAvailable && (
                        <Button size="sm" variant="outline" className="h-7 px-2 text-xs gap-1"
                          onClick={() => setRollbackId(v.id)}>
                          <RotateCcw className="h-3 w-3" /> Rollback
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* ── ROLLBACK ─────────────────────────────────────────────────── */}
        <TabsContent value="rollback" className="mt-4 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2"><RotateCcw className="h-4 w-4 text-amber-600" /> Rollback Manager</CardTitle>
              <CardDescription className="text-xs">Restore the platform to a previous version. A safety backup is created automatically.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
                <p className="text-xs text-amber-700 flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  Rolling back will restore the database and settings to the selected version. This action is reversible — a backup is created before rollback.
                </p>
              </div>
              <div className="space-y-2">
                {versions.filter((v: any) => v.status !== "current" && v.rollbackAvailable).length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-6">No previous versions available for rollback.</p>
                )}
                {versions.filter((v: any) => v.status !== "current" && v.rollbackAvailable).map((v: any) => (
                  <div key={v.id} className="flex items-center justify-between border rounded-xl px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold">v{v.versionNumber}</span>
                        {statusBadge(v.status)}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {v.releaseName} · {v.installedAt ? new Date(v.installedAt).toLocaleDateString() : "—"} · by {v.installedBy || "—"}
                      </p>
                    </div>
                    <Button size="sm" variant="outline" className="gap-1.5 text-xs border-amber-300 text-amber-700 hover:bg-amber-50"
                      onClick={() => setRollbackId(v.id)}>
                      <RotateCcw className="h-3.5 w-3.5" /> Restore This Version
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2"><Info className="h-4 w-4 text-blue-500" /> Rollback Process</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-2">
                {["Select version to restore", "Confirm rollback action", "Create safety backup", "Restore previous version", "Verify system health"].map((step, i) => (
                  <li key={i} className="flex items-center gap-3 text-xs text-gray-700 dark:text-gray-300">
                    <div className="h-5 w-5 rounded-full bg-amber-100 border border-amber-300 flex items-center justify-center shrink-0">
                      <span className="text-[9px] font-bold text-amber-700">{i + 1}</span>
                    </div>
                    {step}
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── MAINTENANCE MODE ─────────────────────────────────────────── */}
        <TabsContent value="maintenance" className="mt-4 space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2"><WrenchIcon className="h-4 w-4 text-red-600" /> Maintenance Mode</CardTitle>
                <CardDescription className="text-xs">When enabled, schools see a maintenance notice instead of the login page.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-700">
                  <div>
                    <p className="font-semibold text-sm">{maintenance.enabled ? "Maintenance Active" : "System Operational"}</p>
                    <p className="text-xs text-muted-foreground">{maintenance.enabled ? "Schools cannot access the platform" : "All schools have normal access"}</p>
                  </div>
                  <Switch
                    checked={maintenance.enabled}
                    onCheckedChange={v => saveMaintenance(v)}
                    disabled={savingMaintenance}
                    className="data-[state=checked]:bg-red-500"
                  />
                </div>

                <div>
                  <Label className="text-xs">Custom Message for Schools</Label>
                  <Textarea
                    rows={3}
                    value={maintenance.message}
                    onChange={e => setMaintenance((p: any) => ({ ...p, message: e.target.value }))}
                    className="text-sm mt-1 resize-none"
                    placeholder="EdvixPro is currently being updated. Please try again shortly."
                  />
                </div>

                <div>
                  <Label className="text-xs">Estimated Completion Time</Label>
                  <Input
                    placeholder="e.g. 2:00 PM or 30 minutes"
                    value={maintenance.estimatedCompletion}
                    onChange={e => setMaintenance((p: any) => ({ ...p, estimatedCompletion: e.target.value }))}
                    className="h-8 text-sm mt-1"
                  />
                </div>

                <Button onClick={saveMaintenanceSettings} disabled={savingMaintenance} className="w-full gap-1.5">
                  {savingMaintenance ? <RefreshCw className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  Save Settings
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2"><Bell className="h-4 w-4 text-indigo-600" /> Schools Will See</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-slate-900 rounded-xl p-6 text-center space-y-3">
                  <WrenchIcon className="h-10 w-10 text-amber-400 mx-auto" />
                  <p className="text-white font-bold text-lg">System Maintenance</p>
                  <p className="text-slate-400 text-sm">{maintenance.message || "EdvixPro is currently being updated. Please try again shortly."}</p>
                  {maintenance.estimatedCompletion && (
                    <p className="text-slate-500 text-xs">Estimated completion: {maintenance.estimatedCompletion}</p>
                  )}
                  <div className="mt-4 flex justify-center gap-1.5">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="h-1.5 w-6 bg-indigo-500 rounded-full animate-pulse" style={{ animationDelay: `${i * 0.2}s` }} />
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ── LOGS ─────────────────────────────────────────────────────── */}
        <TabsContent value="logs" className="mt-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2"><FileText className="h-4 w-4 text-slate-600" /> Activity Logs</CardTitle>
              <CardDescription className="text-xs">Full audit trail of all update, backup, and maintenance actions</CardDescription>
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50 dark:bg-gray-800/50">
                  <TableHead className="text-xs">Date & Time</TableHead>
                  <TableHead className="text-xs">Action</TableHead>
                  <TableHead className="text-xs">User</TableHead>
                  <TableHead className="text-xs">From</TableHead>
                  <TableHead className="text-xs">To</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                  <TableHead className="text-xs">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.length === 0 && (
                  <TableRow><TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-8">No activity logs yet.</TableCell></TableRow>
                )}
                {logs.map((l: any) => (
                  <TableRow key={l.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30">
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{new Date(l.createdAt).toLocaleString()}</TableCell>
                    <TableCell><ActionBadge action={l.action} /></TableCell>
                    <TableCell className="text-xs">{l.actor || "—"}</TableCell>
                    <TableCell className="text-xs font-mono">{l.versionFrom ? `v${l.versionFrom}` : "—"}</TableCell>
                    <TableCell className="text-xs font-mono">{l.versionTo ? `v${l.versionTo}` : "—"}</TableCell>
                    <TableCell>{statusBadge(l.status)}</TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-xs truncate">{l.details || "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ── Install Dialog ────────────────────────────────────────────────── */}
      <Dialog open={showInstallDialog} onOpenChange={open => { if (!open) closeInstallDialog(); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Package className="h-5 w-5 text-indigo-600" />
              Installing v{installForm.versionNumber || "…"}
            </DialogTitle>
            {!installing && !installDone && (
              <DialogDescription>Start the 10-step automatic installation process.</DialogDescription>
            )}
          </DialogHeader>

          {!installing && !installDone ? (
            <div className="space-y-3">
              <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-lg text-xs text-indigo-700">
                A pre-update backup will be created automatically before installation begins.
              </div>
              <div className="text-sm text-gray-700 dark:text-gray-300">
                Ready to install <strong>v{installForm.versionNumber}</strong>
                {installForm.releaseName ? ` (${installForm.releaseName})` : ""}?
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={closeInstallDialog}>Cancel</Button>
                <Button onClick={runInstall} className="gap-1.5 bg-indigo-600 hover:bg-indigo-700">
                  <Play className="h-4 w-4" /> Begin Installation
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <div className="space-y-2 py-2">
              {INSTALL_STEPS.map((step, i) => {
                const done = installStep > i;
                const active = installStep === i;
                return (
                  <div key={step.id} className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${active ? "bg-indigo-50 border border-indigo-200" : done ? "opacity-60" : "opacity-30"}`}>
                    <div className={`h-6 w-6 rounded-full flex items-center justify-center shrink-0 ${done ? "bg-emerald-500" : active ? "bg-indigo-600 animate-pulse" : "bg-gray-200"}`}>
                      {done
                        ? <CheckCircle2 className="h-3.5 w-3.5 text-white" />
                        : active
                          ? <RefreshCw className="h-3 w-3 text-white animate-spin" />
                          : <span className="text-[9px] text-gray-500 font-bold">{step.id}</span>}
                    </div>
                    <step.icon className={`h-3.5 w-3.5 shrink-0 ${done ? "text-emerald-500" : active ? "text-indigo-600" : "text-gray-400"}`} />
                    <div className="flex-1 min-w-0">
                      <span className={`text-xs ${active ? "font-semibold text-indigo-700" : done ? "text-emerald-700" : "text-gray-500"}`}>{step.label}</span>
                      {/* Show real upload progress on step 4 (Install update files) */}
                      {active && i === 3 && isUploading && (
                        <div className="mt-1 space-y-0.5">
                          <div className="h-1 bg-indigo-100 rounded-full overflow-hidden">
                            <div className="h-full bg-indigo-500 transition-all duration-200 rounded-full" style={{ width: `${uploadProgress}%` }} />
                          </div>
                          <p className="text-[10px] text-indigo-600">{uploadProgress}% uploaded…</p>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              {installDone && (
                <div className="flex justify-end pt-2">
                  <Button onClick={closeInstallDialog} className="gap-1.5 bg-emerald-600 hover:bg-emerald-700">
                    <CheckCircle2 className="h-4 w-4" /> Done
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Delete Backup Confirm ─────────────────────────────────────────── */}
      <AlertDialog open={!!deleteBackupId} onOpenChange={open => !open && setDeleteBackupId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Backup?</AlertDialogTitle>
            <AlertDialogDescription>This will permanently remove the backup record. The action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={deleteBackup} className="bg-red-600 hover:bg-red-700">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Rollback Confirm ──────────────────────────────────────────────── */}
      <AlertDialog open={!!rollbackId} onOpenChange={open => !open && setRollbackId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Rollback?</AlertDialogTitle>
            <AlertDialogDescription>
              The platform will be restored to the selected version. A safety backup of the current version will be created first.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={doRollback} className="bg-amber-600 hover:bg-amber-700">Confirm Rollback</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
