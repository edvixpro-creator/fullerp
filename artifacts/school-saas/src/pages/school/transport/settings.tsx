import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Save, Bell, MapPin, CreditCard, Settings } from "lucide-react";

function SCard({ title, icon: Icon, children }: { title: string; icon: any; children: React.ReactNode }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-5">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center"><Icon size={16} className="text-blue-600" /></div>
        <h3 className="font-semibold text-gray-800 dark:text-gray-200 text-sm">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function FL({ children }: { children: React.ReactNode }) {
  return <Label className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-300 dark:text-gray-300 mb-1 block">{children}</Label>;
}

export default function TransportSettingsPage() {
  const { toast } = useToast();
  const [feeSettings, setFeeSettings] = useState({ feeType: "monthly", dueDayOfMonth: "5", lateFee: "0" });
  const [alertSettings, setAlertSettings] = useState({ pickupAlert: "enabled", dropAlert: "enabled", alertMinutes: "10" });
  const [gpsSettings, setGpsSettings] = useState({ provider: "none", apiKey: "" });

  function save() {
    toast({ title: "Settings saved", description: "Transport settings have been updated." });
  }

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <h2 className="text-base font-bold text-gray-800 dark:text-gray-200">Transport Settings</h2>
        <p className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">Configure transport fee, alerts, and GPS integration</p>
      </div>

      <SCard title="Fee Settings" icon={CreditCard}>
        <div className="grid grid-cols-2 gap-3">
          <div><FL>Fee Collection Type</FL>
            <Select value={feeSettings.feeType} onValueChange={v => setFeeSettings(p => ({ ...p, feeType: v }))}>
              <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="monthly">Monthly</SelectItem><SelectItem value="quarterly">Quarterly</SelectItem><SelectItem value="annual">Annual</SelectItem></SelectContent>
            </Select>
          </div>
          <div><FL>Due Day of Month</FL><Input type="number" min="1" max="31" value={feeSettings.dueDayOfMonth} onChange={e => setFeeSettings(p => ({ ...p, dueDayOfMonth: e.target.value }))} className="h-9 text-sm" /></div>
          <div><FL>Late Fee (PKR)</FL><Input type="number" value={feeSettings.lateFee} onChange={e => setFeeSettings(p => ({ ...p, lateFee: e.target.value }))} className="h-9 text-sm" /></div>
        </div>
      </SCard>

      <SCard title="Pickup & Drop Alerts" icon={Bell}>
        <div className="grid grid-cols-2 gap-3">
          <div><FL>Pickup Alert</FL>
            <Select value={alertSettings.pickupAlert} onValueChange={v => setAlertSettings(p => ({ ...p, pickupAlert: v }))}>
              <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="enabled">Enabled</SelectItem><SelectItem value="disabled">Disabled</SelectItem></SelectContent>
            </Select>
          </div>
          <div><FL>Drop Alert</FL>
            <Select value={alertSettings.dropAlert} onValueChange={v => setAlertSettings(p => ({ ...p, dropAlert: v }))}>
              <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="enabled">Enabled</SelectItem><SelectItem value="disabled">Disabled</SelectItem></SelectContent>
            </Select>
          </div>
          <div><FL>Alert Before (minutes)</FL><Input type="number" value={alertSettings.alertMinutes} onChange={e => setAlertSettings(p => ({ ...p, alertMinutes: e.target.value }))} className="h-9 text-sm" /></div>
        </div>
      </SCard>

      <SCard title="GPS Tracking" icon={MapPin}>
        <div className="grid grid-cols-2 gap-3">
          <div><FL>GPS Provider</FL>
            <Select value={gpsSettings.provider} onValueChange={v => setGpsSettings(p => ({ ...p, provider: v }))}>
              <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                <SelectItem value="google_maps">Google Maps</SelectItem>
                <SelectItem value="custom">Custom Provider</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {gpsSettings.provider !== "none" && (
            <div><FL>API Key</FL><Input type="password" value={gpsSettings.apiKey} onChange={e => setGpsSettings(p => ({ ...p, apiKey: e.target.value }))} className="h-9 text-sm" placeholder="Enter API key" /></div>
          )}
        </div>
        {gpsSettings.provider === "none" && (
          <p className="text-xs text-gray-400 dark:text-gray-300 mt-3">GPS tracking is a premium feature. Contact support to enable live vehicle tracking.</p>
        )}
      </SCard>

      <div className="flex justify-end">
        <Button onClick={save} className="bg-[#1e3a5f] hover:bg-[#162d4a] gap-2"><Save size={14} /> Save Settings</Button>
      </div>
    </div>
  );
}
