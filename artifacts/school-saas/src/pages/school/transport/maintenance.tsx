import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Search, Pencil, Trash2, Wrench } from "lucide-react";

interface MaintenanceRecord {
  id: string; vehicle_id: string; maintenance_type: string; description: string;
  cost: number; maintenance_date: string; next_service_date: string;
  done_by: string; status: string;
  vehicle_number?: string; vehicle_name?: string;
}

interface Vehicle { id: string; vehicle_number: string; vehicle_name: string; }

const TYPES = ["Oil Change", "Tyre Replacement", "Battery Change", "Brake Service", "Engine Repair", "Body Work", "Electrical Repair", "Service", "Other"];

const EMPTY: Omit<MaintenanceRecord, "id" | "vehicle_number" | "vehicle_name"> = {
  vehicle_id: "", maintenance_type: "Service", description: "", cost: 0,
  maintenance_date: "", next_service_date: "", done_by: "", status: "completed",
};

function FL({ children }: { children: React.ReactNode }) {
  return <Label className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-300 dark:text-gray-300 mb-1 block">{children}</Label>;
}

export default function MaintenancePage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [filterVehicle, setFilterVehicle] = useState("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<MaintenanceRecord | null>(null);
  const [form, setForm] = useState<Omit<MaintenanceRecord, "id" | "vehicle_number" | "vehicle_name">>(EMPTY);

  const { data: records = [], isLoading } = useQuery<MaintenanceRecord[]>({
    queryKey: ["transport-maintenance"],
    queryFn: () => fetch("/api/transport/maintenance").then(r => r.json()),
  });
  const { data: vehicles = [] } = useQuery<Vehicle[]>({
    queryKey: ["transport-vehicles"],
    queryFn: () => fetch("/api/transport/vehicles").then(r => r.json()),
  });

  const save = useMutation({
    mutationFn: async (data: any) => {
      const url = editing ? `/api/transport/maintenance/${editing.id}` : "/api/transport/maintenance";
      const res = await fetch(url, { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["transport-maintenance"] }); qc.invalidateQueries({ queryKey: ["transport-stats"] }); setOpen(false); toast({ title: editing ? "Record updated" : "Record added" }); },
    onError: () => toast({ title: "Failed to save", variant: "destructive" }),
  });

  const remove = useMutation({
    mutationFn: (id: string) => fetch(`/api/transport/maintenance/${id}`, { method: "DELETE" }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["transport-maintenance"] }); toast({ title: "Record deleted" }); },
  });

  const filtered = useMemo(() => records.filter(r =>
    (filterVehicle === "all" || r.vehicle_id === filterVehicle) &&
    (!search || `${r.maintenance_type} ${r.vehicle_number} ${r.done_by}`.toLowerCase().includes(search.toLowerCase()))
  ), [records, search, filterVehicle]);

  function openAdd() { setEditing(null); setForm(EMPTY); setOpen(true); }
  function openEdit(r: MaintenanceRecord) { setEditing(r); setForm({ ...r }); setOpen(true); }
  function set(k: string, val: any) { setForm(p => ({ ...p, [k]: val })); }

  const totalCost = filtered.reduce((s, r) => s + Number(r.cost), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-gray-800 dark:text-gray-200">Maintenance Records</h2>
          <p className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">{records.length} records · Total Cost: PKR {totalCost.toLocaleString()}</p>
        </div>
        <Button onClick={openAdd} size="sm" className="bg-[#1e3a5f] hover:bg-[#162d4a] gap-1.5"><Plus size={14} /> Add Record</Button>
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-300" />
          <Input placeholder="Search records…" value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9 text-sm" />
        </div>
        <Select value={filterVehicle} onValueChange={setFilterVehicle}>
          <SelectTrigger className="h-9 w-44 text-sm"><SelectValue placeholder="All vehicles" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Vehicles</SelectItem>
            {vehicles.map(v => <SelectItem key={v.id} value={v.id}>{v.vehicle_number}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-2">{[...Array(3)].map((_, i) => <div key={i} className="h-16 bg-gray-100 dark:bg-gray-700 animate-pulse rounded-lg" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400 dark:text-gray-300">
          <Wrench size={40} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">No maintenance records</p>
          <Button onClick={openAdd} size="sm" variant="outline" className="mt-3 gap-1.5"><Plus size={13} /> Add First Record</Button>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-700/50 border-b dark:border-gray-700 border-gray-100 dark:border-gray-700">
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Vehicle</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Type</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Date</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Next Service</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Cost</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Done By</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Status</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(r => (
                <tr key={r.id} className="border-b dark:border-gray-700 border-gray-50 hover:bg-gray-50 dark:hover:bg-gray-700/40 dark:bg-gray-700/50 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-800 dark:text-gray-200">{r.vehicle_number || "—"}</p>
                    {r.vehicle_name && <p className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">{r.vehicle_name}</p>}
                  </td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{r.maintenance_type}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300 text-xs">{r.maintenance_date || "—"}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300 text-xs">{r.next_service_date || "—"}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">PKR {Number(r.cost).toLocaleString()}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300 text-xs">{r.done_by || "—"}</td>
                  <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full font-medium ${r.status === "completed" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>{r.status}</span></td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(r)}><Pencil size={12} /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-red-500 hover:text-red-600" onClick={() => { if (confirm("Delete record?")) remove.mutate(r.id); }}><Trash2 size={12} /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Edit Record" : "Add Maintenance Record"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3 mt-2">
            <div className="col-span-2"><FL>Vehicle *</FL>
              <Select value={form.vehicle_id || "__none__"} onValueChange={v => set("vehicle_id", v === "__none__" ? "" : v)}>
                <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select vehicle" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">— Select —</SelectItem>
                  {vehicles.map(v => <SelectItem key={v.id} value={v.id}>{v.vehicle_number} {v.vehicle_name && `(${v.vehicle_name})`}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><FL>Maintenance Type</FL>
              <Select value={form.maintenance_type} onValueChange={v => set("maintenance_type", v)}>
                <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>{TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><FL>Status</FL>
              <Select value={form.status} onValueChange={v => set("status", v)}>
                <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="completed">Completed</SelectItem><SelectItem value="pending">Pending</SelectItem><SelectItem value="in_progress">In Progress</SelectItem></SelectContent>
              </Select>
            </div>
            <div><FL>Date</FL><Input type="date" value={form.maintenance_date} onChange={e => set("maintenance_date", e.target.value)} className="h-9 text-sm" /></div>
            <div><FL>Next Service Date</FL><Input type="date" value={form.next_service_date} onChange={e => set("next_service_date", e.target.value)} className="h-9 text-sm" /></div>
            <div><FL>Cost (PKR)</FL><Input type="number" value={form.cost} onChange={e => set("cost", e.target.value)} className="h-9 text-sm" /></div>
            <div><FL>Done By</FL><Input value={form.done_by} onChange={e => set("done_by", e.target.value)} className="h-9 text-sm" placeholder="Mechanic / Workshop" /></div>
            <div className="col-span-2"><FL>Description</FL><Input value={form.description} onChange={e => set("description", e.target.value)} className="h-9 text-sm" /></div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
            <Button size="sm" className="bg-[#1e3a5f] hover:bg-[#162d4a]" onClick={() => save.mutate(form)} disabled={!form.vehicle_id || save.isPending}>
              {save.isPending ? "Saving…" : editing ? "Update" : "Add Record"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
