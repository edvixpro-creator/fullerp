import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useListDefaulters, useListStudents, useListClasses } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  MessageSquare, Mail, Smartphone, Bell, Send, Clock, Settings,
  CheckCircle2, AlertCircle, Loader2, RefreshCw, Users,
} from "lucide-react";

const TEMPLATES = {
  sms_reminder: `Dear Parent, Rs {amount} fee for {student} (Class {class}) is due on {due_date}. Please pay at school or via online portal.`,
  sms_overdue: `URGENT: Rs {amount} fee for {student} is overdue by {days} days. Late fine of Rs {fine} applies. Contact accounts immediately.`,
  whatsapp_reminder: `🎓 *Fee Reminder*\n\nDear {guardian},\n\nThis is a reminder that the following fee is due:\n\n👤 *Student:* {student}\n📚 *Class:* {class}\n💰 *Amount:* Rs {amount}\n📅 *Due Date:* {due_date}\n\nPlease ensure timely payment to avoid late fines.\n\nRegards,\nAccounts Department`,
  email_reminder: `Dear {guardian},\n\nThis is a gentle reminder that the fee for {student} (Class {class}) amounting to Rs {amount} is due on {due_date}.\n\nKindly make the payment at the school accounts office.\n\nFor any queries, please contact the accounts department.\n\nBest regards,\nAccounts Department`,
};

type ChannelSettings = {
  sms: { provider: string; apiKey: string; senderId: string; enabled: boolean };
  whatsapp: { token: string; phone: string; enabled: boolean };
  email: { smtp: string; port: string; user: string; pass: string; from: string; enabled: boolean };
};

type FeeNotifLog = {
  id: string;
  channel: string;
  audience: string;
  message: string;
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  status: string;
  note: string | null;
  createdAt: string;
};

const defaultSettings: ChannelSettings = {
  sms: { provider: "twilio", apiKey: "", senderId: "", enabled: false },
  whatsapp: { token: "", phone: "", enabled: false },
  email: { smtp: "", port: "587", user: "", pass: "", from: "", enabled: false },
};

export default function NotificationsPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [audience, setAudience] = useState("defaulters");
  const [classId, setClassId] = useState("");
  const [channel, setChannel] = useState("whatsapp");
  const [templateKey, setTemplateKey] = useState("whatsapp_reminder");
  const [customMessage, setCustomMessage] = useState(TEMPLATES.whatsapp_reminder);
  const [settings, setSettings] = useState<ChannelSettings>(defaultSettings);
  const [savingChannel, setSavingChannel] = useState<string | null>(null);

  const { data: defaulters = [] } = useListDefaulters({});
  const { data: students = [] } = useListStudents({});
  const { data: classes = [] } = useListClasses();

  const recipientCount =
    audience === "defaulters" ? defaulters.length :
    audience === "all" ? students.length :
    audience === "class" ? students.filter((s: any) => s.classId === classId).length : 0;

  // Load channel settings
  const { data: settingsData, isLoading: loadingSettings } = useQuery({
    queryKey: ["notif-channel-settings"],
    queryFn: async () => {
      const r = await fetch("/api/comms/notif-channel-settings");
      if (!r.ok) throw new Error("Failed to load settings");
      return r.json() as Promise<Record<string, any>>;
    },
  });

  useEffect(() => {
    if (settingsData) {
      setSettings((prev) => ({
        sms: { ...prev.sms, ...(settingsData.sms?.config ?? {}), enabled: settingsData.sms?.enabled ?? false },
        whatsapp: { ...prev.whatsapp, ...(settingsData.whatsapp?.config ?? {}), enabled: settingsData.whatsapp?.enabled ?? false },
        email: { ...prev.email, ...(settingsData.email?.config ?? {}), enabled: settingsData.email?.enabled ?? false },
      }));
    }
  }, [settingsData]);

  // Load notification logs
  const { data: logsData, isLoading: loadingLogs, refetch: refetchLogs } = useQuery({
    queryKey: ["fee-notif-logs"],
    queryFn: async () => {
      const r = await fetch("/api/comms/fee-notifications/logs");
      if (!r.ok) throw new Error("Failed to load logs");
      return r.json() as Promise<{ logs: FeeNotifLog[] }>;
    },
  });
  const logs = logsData?.logs ?? [];

  const saveChannelSettings = async (ch: string) => {
    setSavingChannel(ch);
    try {
      const cfg = ch === "sms" ? settings.sms : ch === "whatsapp" ? settings.whatsapp : settings.email;
      const { enabled, ...config } = cfg as any;
      const r = await fetch(`/api/comms/notif-channel-settings/${ch}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: (cfg as any).provider ?? null, config, enabled }),
      });
      if (!r.ok) throw new Error("Save failed");
      qc.invalidateQueries({ queryKey: ["notif-channel-settings"] });
      toast({ title: "Settings saved", description: `${ch.toUpperCase()} channel configuration saved.` });
    } catch {
      toast({ title: "Save failed", variant: "destructive" });
    } finally {
      setSavingChannel(null);
    }
  };

  const { mutate: sendNotification, isPending: sending } = useMutation({
    mutationFn: async () => {
      const r = await fetch("/api/comms/fee-notifications/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, audience, classId: audience === "class" ? classId : undefined, message: customMessage }),
      });
      if (!r.ok) {
        const body = await r.json().catch(() => ({}));
        throw new Error(body.error ?? "Send failed");
      }
      return r.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Notification dispatched",
        description: `${data.sentCount ?? 0} sent, ${data.failedCount ?? 0} failed out of ${data.recipientCount} recipient(s).`,
      });
      refetchLogs();
    },
    onError: (e: Error) => toast({ title: "Send failed", description: e.message, variant: "destructive" }),
  });

  const handleTemplateSelect = (key: string) => {
    setTemplateKey(key);
    setCustomMessage(TEMPLATES[key as keyof typeof TEMPLATES] || "");
  };

  const statusBadge = (s: string) =>
    s === "sent" ? "bg-emerald-100 text-emerald-700" :
    s === "partial" ? "bg-amber-100 text-amber-700" :
    s === "failed" ? "bg-red-100 text-red-700" :
    "bg-gray-100 text-gray-600";

  const chIcon = (ch: string) =>
    ch === "sms" ? <Smartphone className="w-4 h-4 text-blue-600" /> :
    ch === "whatsapp" ? <MessageSquare className="w-4 h-4 text-green-600" /> :
    <Mail className="w-4 h-4 text-purple-600" />;

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Fee Notifications</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
          Send SMS, WhatsApp, and email notifications to parents and guardians
        </p>
      </div>

      <Tabs defaultValue="send">
        <TabsList>
          <TabsTrigger value="send"><Send className="w-4 h-4 mr-1.5" />Send Notification</TabsTrigger>
          <TabsTrigger value="history"><Clock className="w-4 h-4 mr-1.5" />Notification Log</TabsTrigger>
          <TabsTrigger value="settings"><Settings className="w-4 h-4 mr-1.5" />Channel Settings</TabsTrigger>
        </TabsList>

        {/* ── Send Tab ── */}
        <TabsContent value="send" className="mt-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-5">

              {/* Channel */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">Notification Channel</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-3">
                    {[
                      { id: "sms", label: "SMS", icon: Smartphone, color: "text-blue-600", enabled: settings.sms.enabled },
                      { id: "whatsapp", label: "WhatsApp", icon: MessageSquare, color: "text-green-600", enabled: settings.whatsapp.enabled },
                      { id: "email", label: "Email", icon: Mail, color: "text-purple-600", enabled: settings.email.enabled },
                    ].map((ch) => (
                      <button
                        key={ch.id}
                        onClick={() => setChannel(ch.id)}
                        className={`flex-1 flex flex-col items-center gap-2 py-3 rounded-lg border transition-colors ${
                          channel === ch.id
                            ? "border-blue-500 bg-blue-50"
                            : "border-gray-200 dark:border-gray-700 hover:border-gray-300"
                        }`}
                      >
                        <ch.icon className={`w-5 h-5 ${ch.color}`} />
                        <span className="text-sm font-medium">{ch.label}</span>
                        {!ch.enabled && (
                          <span className="text-[10px] text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">Not configured</span>
                        )}
                      </button>
                    ))}
                  </div>
                  {!(settings as any)[channel]?.enabled && (
                    <p className="mt-2 text-xs text-amber-600 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5" />
                      Configure and enable this channel in the Settings tab before sending.
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Audience */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">Recipients</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Select value={audience} onValueChange={setAudience}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="defaulters">Defaulters only ({defaulters.length})</SelectItem>
                      <SelectItem value="all">All parents ({students.length})</SelectItem>
                      <SelectItem value="class">Specific class</SelectItem>
                    </SelectContent>
                  </Select>
                  {audience === "class" && (
                    <Select value={classId} onValueChange={setClassId}>
                      <SelectTrigger><SelectValue placeholder="Select class…" /></SelectTrigger>
                      <SelectContent>
                        {(classes as any[]).map((c: any) => (
                          <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </CardContent>
              </Card>

              {/* Template + Message */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">Message</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Template</Label>
                    <Select value={templateKey} onValueChange={handleTemplateSelect}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sms_reminder">SMS – Fee Reminder</SelectItem>
                        <SelectItem value="sms_overdue">SMS – Overdue Notice</SelectItem>
                        <SelectItem value="whatsapp_reminder">WhatsApp – Fee Reminder</SelectItem>
                        <SelectItem value="email_reminder">Email – Fee Reminder</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Message Body</Label>
                    <Textarea
                      value={customMessage}
                      onChange={(e) => setCustomMessage(e.target.value)}
                      rows={7}
                      className="text-sm font-mono"
                    />
                    <p className="text-xs text-gray-400 dark:text-gray-500">
                      Variables: {"{student}"} {"{guardian}"} {"{class}"} {"{amount}"} {"{due_date}"} {"{days}"} {"{fine}"}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right: Summary + Send */}
            <div className="space-y-4">
              <Card className="border-blue-200 bg-blue-50 dark:bg-blue-950/20 dark:border-blue-800">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold text-blue-700">Send Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-300">Channel</span>
                    <Badge variant="outline" className="capitalize">{channel}</Badge>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-300">Recipients</span>
                    <span className="font-bold text-blue-700">{recipientCount}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-300">Audience</span>
                    <span className="capitalize">{audience.replace("-", " ")}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-300">Channel active</span>
                    {(settings as any)[channel]?.enabled
                      ? <span className="text-emerald-600 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" />Yes</span>
                      : <span className="text-amber-600 flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" />Not configured</span>
                    }
                  </div>
                </CardContent>
              </Card>

              <Button
                onClick={() => sendNotification()}
                disabled={sending || recipientCount === 0}
                className="w-full bg-blue-600 hover:bg-blue-700"
              >
                {sending ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Sending…</>
                ) : (
                  <><Send className="w-4 h-4 mr-2" />Send to {recipientCount} Recipient{recipientCount !== 1 ? "s" : ""}</>
                )}
              </Button>

              {/* Recent Log */}
              {logs.length > 0 && (
                <Card>
                  <CardContent className="pt-4 pb-3 space-y-2">
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-semibold uppercase tracking-wide">Recent Activity</p>
                    {logs.slice(0, 3).map((log) => (
                      <div key={log.id} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {chIcon(log.channel)}
                          <span className="text-xs">{log.recipientCount} sent</span>
                        </div>
                        <span className="text-xs text-gray-400">{new Date(log.createdAt).toLocaleDateString()}</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>

        {/* ── Log Tab ── */}
        <TabsContent value="history" className="mt-4">
          <Card>
            <CardHeader className="flex-row items-center justify-between pb-2">
              <CardTitle className="text-base">Notification History</CardTitle>
              <Button size="sm" variant="outline" onClick={() => refetchLogs()} disabled={loadingLogs}>
                <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loadingLogs ? "animate-spin" : ""}`} />Refresh
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              {loadingLogs ? (
                <div className="flex items-center justify-center py-12 text-gray-400">
                  <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading…
                </div>
              ) : logs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-gray-400 gap-2">
                  <Bell className="w-8 h-8" />
                  <p className="text-sm">No notifications sent yet</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100 dark:divide-gray-800">
                  {logs.map((log) => (
                    <div key={log.id} className="flex items-center gap-4 px-5 py-4">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        log.channel === "sms" ? "bg-blue-100" :
                        log.channel === "whatsapp" ? "bg-green-100" : "bg-purple-100"
                      }`}>
                        {chIcon(log.channel)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium capitalize">{log.channel} – {log.audience}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{log.message}</p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {log.sentCount}/{log.recipientCount} delivered · {new Date(log.createdAt).toLocaleString()}
                        </p>
                        {log.note && <p className="text-xs text-amber-600 mt-0.5">{log.note}</p>}
                      </div>
                      <Badge className={statusBadge(log.status)}>{log.status}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Settings Tab ── */}
        <TabsContent value="settings" className="mt-4">
          {loadingSettings ? (
            <div className="flex items-center justify-center py-12 text-gray-400">
              <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading settings…
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

              {/* SMS */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <Smartphone className="w-4 h-4 text-blue-600" />SMS
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500">Enabled</span>
                      <Switch
                        checked={settings.sms.enabled}
                        onCheckedChange={(v) => setSettings((p) => ({ ...p, sms: { ...p.sms, enabled: v } }))}
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Provider</Label>
                    <Select value={settings.sms.provider} onValueChange={(v) => setSettings((p) => ({ ...p, sms: { ...p.sms, provider: v } }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="twilio">Twilio</SelectItem>
                        <SelectItem value="jazz">JazzCash SMS</SelectItem>
                        <SelectItem value="zong">Zong Bulk SMS</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">API Key</Label>
                    <Input type="password" placeholder="sk_XXXX" value={settings.sms.apiKey} onChange={(e) => setSettings((p) => ({ ...p, sms: { ...p.sms, apiKey: e.target.value } }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Sender ID</Label>
                    <Input placeholder="EDVIXPRO" value={settings.sms.senderId} onChange={(e) => setSettings((p) => ({ ...p, sms: { ...p.sms, senderId: e.target.value } }))} />
                  </div>
                  <Button size="sm" className="w-full" onClick={() => saveChannelSettings("sms")} disabled={savingChannel === "sms"}>
                    {savingChannel === "sms" ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : null}
                    Save SMS Config
                  </Button>
                </CardContent>
              </Card>

              {/* WhatsApp */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-green-600" />WhatsApp
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500">Enabled</span>
                      <Switch
                        checked={settings.whatsapp.enabled}
                        onCheckedChange={(v) => setSettings((p) => ({ ...p, whatsapp: { ...p.whatsapp, enabled: v } }))}
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Access Token</Label>
                    <Input type="password" placeholder="EAAxxxx…" value={settings.whatsapp.token} onChange={(e) => setSettings((p) => ({ ...p, whatsapp: { ...p.whatsapp, token: e.target.value } }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Phone Number ID</Label>
                    <Input placeholder="12345678900" value={settings.whatsapp.phone} onChange={(e) => setSettings((p) => ({ ...p, whatsapp: { ...p.whatsapp, phone: e.target.value } }))} />
                  </div>
                  <Button size="sm" className="w-full" onClick={() => saveChannelSettings("whatsapp")} disabled={savingChannel === "whatsapp"}>
                    {savingChannel === "whatsapp" ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : null}
                    Save WhatsApp Config
                  </Button>
                </CardContent>
              </Card>

              {/* Email */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <Mail className="w-4 h-4 text-purple-600" />Email (SMTP)
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500">Enabled</span>
                      <Switch
                        checked={settings.email.enabled}
                        onCheckedChange={(v) => setSettings((p) => ({ ...p, email: { ...p.email, enabled: v } }))}
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">SMTP Host</Label>
                    <Input placeholder="smtp.gmail.com" value={settings.email.smtp} onChange={(e) => setSettings((p) => ({ ...p, email: { ...p.email, smtp: e.target.value } }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Port</Label>
                    <Input placeholder="587" value={settings.email.port} onChange={(e) => setSettings((p) => ({ ...p, email: { ...p.email, port: e.target.value } }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Username</Label>
                    <Input placeholder="accounts@school.edu" value={settings.email.user} onChange={(e) => setSettings((p) => ({ ...p, email: { ...p.email, user: e.target.value } }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Password / App Password</Label>
                    <Input type="password" placeholder="App password" value={settings.email.pass} onChange={(e) => setSettings((p) => ({ ...p, email: { ...p.email, pass: e.target.value } }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">From Address</Label>
                    <Input placeholder="accounts@school.edu" value={settings.email.from} onChange={(e) => setSettings((p) => ({ ...p, email: { ...p.email, from: e.target.value } }))} />
                  </div>
                  <Button size="sm" className="w-full" onClick={() => saveChannelSettings("email")} disabled={savingChannel === "email"}>
                    {savingChannel === "email" ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : null}
                    Save Email Config
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
