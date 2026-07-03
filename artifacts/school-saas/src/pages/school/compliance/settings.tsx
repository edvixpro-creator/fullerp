import { useEffect, useState } from "react";
import { Settings, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ThresholdSetting {
  key: string;
  label: string;
  description: string;
  defaultDays: number;
}

const THRESHOLDS: ThresholdSetting[] = [
  { key: "level2_days", label: "Level 2 Escalation", description: "Days overdue before sending reminder notification", defaultDays: 3 },
  { key: "level3_days", label: "Level 3 Escalation", description: "Days overdue before notifying Principal", defaultDays: 7 },
  { key: "level4_days", label: "Level 4 Escalation", description: "Days overdue before notifying Platform Owner", defaultDays: 15 },
];

const CATEGORIES = [
  { key: "missing_gender", label: "Missing Gender", module: "Students" },
  { key: "missing_father_cnic", label: "Missing Father CNIC", module: "Students" },
  { key: "missing_photo", label: "Missing Profile Photo", module: "Students & Staff" },
  { key: "missing_designation", label: "Missing Designation", module: "Staff" },
  { key: "missing_department", label: "Missing Department", module: "Staff" },
  { key: "missing_bank", label: "Missing Bank Account", module: "Staff" },
  { key: "students_without_invoices", label: "Students Without Fee Invoices", module: "Fee" },
];

const BASE = (import.meta.env.BASE_URL ?? "").replace(/\/$/, "");

export default function ComplianceSettings() {
  const [thresholds, setThresholds] = useState<Record<string, number>>(
    Object.fromEntries(THRESHOLDS.map((t) => [t.key, t.defaultDays]))
  );
  const [ignored, setIgnored] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await fetch(`/api/compliance/settings`, { credentials: "include" });
        if (r.ok) {
          const data = await r.json();
          if (cancelled) return;
          setThresholds((prev) => ({ ...prev, ...(data.thresholds ?? {}) }));
          setIgnored(new Set<string>(data.ignoredChecks ?? []));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  function toggleIgnore(key: string) {
    setIgnored((prev) => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  }

  async function handleSave() {
    setSaving(true);
    try {
      const r = await fetch(`/api/compliance/settings`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ thresholds, ignoredChecks: Array.from(ignored) }),
      });
      if (r.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Settings className="w-5 h-5 text-[#1a2b4a]" />
        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-200">Compliance Settings</h2>
      </div>

      {/* Escalation Thresholds */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border shadow-sm dark:shadow-gray-900/20 p-5">
        <h3 className="font-semibold text-gray-800 dark:text-gray-200 mb-4">Escalation Thresholds</h3>
        <div className="space-y-4">
          {THRESHOLDS.map((t) => (
            <div key={t.key} className="flex items-center justify-between gap-4">
              <div>
                <p className="font-medium text-sm text-gray-800 dark:text-gray-200">{t.label}</p>
                <p className="text-xs text-gray-400 dark:text-gray-300">{t.description}</p>
              </div>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min={1}
                  className="w-20 text-center"
                  value={thresholds[t.key]}
                  onChange={(e) => setThresholds((prev) => ({ ...prev, [t.key]: parseInt(e.target.value) || 1 }))}
                />
                <span className="text-sm text-gray-500 dark:text-gray-300 dark:text-gray-300">days</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Ignored Categories */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border shadow-sm dark:shadow-gray-900/20 p-5">
        <h3 className="font-semibold text-gray-800 dark:text-gray-200 mb-1">Ignored Checks</h3>
        <p className="text-xs text-gray-400 dark:text-gray-300 mb-4">Disable specific compliance checks that are not relevant to your school.</p>
        <div className="space-y-3">
          {CATEGORIES.map((c) => (
            <label key={c.key} className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={ignored.has(c.key)}
                onChange={() => toggleIgnore(c.key)}
                className="w-4 h-4 accent-[#1a2b4a]"
              />
              <div>
                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{c.label}</p>
                <p className="text-xs text-gray-400 dark:text-gray-300">{c.module}</p>
              </div>
            </label>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={loading || saving} className="bg-green-600 hover:bg-green-700 text-white gap-2">
          <Save className="w-4 h-4" />
          {saving ? "Saving..." : saved ? "Saved!" : "Save Settings"}
        </Button>
      </div>
    </div>
  );
}
