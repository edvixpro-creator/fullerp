import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Plus, Search, Pencil, Trash2, Bus } from "lucide-react";

interface Vehicle {
  id: string; vehicle_number: string; vehicle_name: string; vehicle_type: string;
  registration_number: string; model: string; seating_capacity: number; fuel_type: string;
  insurance_expiry: string; fitness_expiry: string; status: string; notes: string;
}

const EMPTY: Omit<Vehicle, "id"> = {
  vehicle_number: "", vehicle_name: "", vehicle_type: "Bus", registration_number: "",
  model: "", seating_capacity: 0, fuel_type: "Diesel", insurance_expiry: "",
  fitness_expiry: "", status: "active", notes: "",
};

const STATUS_COLOR: Record<string, string> = { active: "bg-green-100 text-green-700", inactive: "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 dark:text-gray-300", maintenance: "bg-yellow-100 text-yellow-700" };

function FL({ children }: { children: React.ReactNode }) {
  return <Label className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-300 dark:text-gray-300 mb-1 block">{children}</Label>;
}

export default function VehiclesPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [form, setForm] = useState<Omit<Vehicle, "id">>(EMPTY);

  const { data: vehicles = [], isLoading } = useQuery<Vehicle[]>({
    queryKey: ["transport-vehicles"],
    queryFn: () => fetch("/api/transport/vehicles").then(r => r.json()),
  });

  const save = useMutation({
    mutationFn: async (data: any) => {
      const url = editing ? `/api/transport/vehicles/${editing.id}` : "/api/transport/vehicles";
      const res = await fetch(url, { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["transport-vehicles"] }); qc.invalidateQueries({ queryKey: ["transport-stats"] }); setOpen(false); toast({ title: editing ? "Vehicle updated" : "Vehicle added" }); },
    onError: () => toast({ title: "Failed to save", variant: "destructive" }),
  });

  const remove = useMutation({
    mutationFn: (id: string) => fetch(`/api/transport/vehicles/${id}`, { method: "DELETE" }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["transport-vehicles"] }); qc.invalidateQueries({ queryKey: ["transport-stats"] }); toast({ title: "Vehicle deleted" }); },
  });

  const filtered = useMemo(() => vehicles.filter(v =>
    (filterStatus === "all" || v.status === filterStatus) &&
    (!search || `${v.vehicle_number} ${v.vehicle_name} ${v.model}`.toLowerCase().includes(search.toLowerCase()))
  ), [vehicles, search, filterStatus]);

  function openAdd() { setEditing(null); setForm(EMPTY); setOpen(true); }
  function openEdit(v: Vehicle) { setEditing(v); setForm({ ...v }); setOpen(true); }
  function set(k: string, val: any) { setForm(p => ({ ...p, [k]: val })); }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-gray-800 dark:text-gray-200">Vehicles</h2>
          <p className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">{vehicles.length} total vehicles</p>
        </div>
        <Button onClick={openAdd} size="sm" className="bg-[#1e3a5f] hover:bg-[#162d4a] gap-1.5"><Plus size={14} /> Add Vehicle</Button>
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-300" />
          <Input placeholder="Search vehicles…" value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9 text-sm" />
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="h-9 w-36 text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
            <SelectItem value="maintenance">In Maintenance</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-2">{[...Array(3)].map((_, i) => <div key={i} className="h-16 bg-gray-100 dark:bg-gray-700 animate-pulse rounded-lg" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400 dark:text-gray-300">
          <Bus size={40} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">No vehicles found</p>
          <Button onClick={openAdd} size="sm" variant="outline" className="mt-3 gap-1.5"><Plus size={13} /> Add First Vehicle</Button>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-700/50 border-b dark:border-gray-700 border-gray-100 dark:border-gray-700">
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Vehicle</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Type</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Reg No.</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Capacity</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Insurance</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Status</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(v => (
                <tr key={v.id} className="border-b dark:border-gray-700 border-gray-50 hover:bg-gray-50 dark:hover:bg-gray-700/40 dark:bg-gray-700/50 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-gray-800 dark:text-gray-200">{v.vehicle_number}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">{v.vehicle_name} {v.model && `· ${v.model}`}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{v.vehicle_type}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{v.registration_number || "—"}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{v.seating_capacity} seats</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300 text-xs">{v.insurance_expiry || "—"}</td>
                  <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLOR[v.status] ?? "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 dark:text-gray-300"}`}>{v.status}</span></td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(v)}><Pencil size={12} /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-red-500 hover:text-red-600" onClick={() => { if (confirm("Delete vehicle?")) remove.mutate(v.id); }}><Trash2 size={12} /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Edit Vehicle" : "Add New Vehicle"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3 mt-2">
            <div><FL>Vehicle Number *</FL><Input value={form.vehicle_number} onChange={e => set("vehicle_number", e.target.value)} className="h-9 text-sm" placeholder="e.g. LEA-1234" /></div>
            <div><FL>Vehicle Name</FL><Input value={form.vehicle_name} onChange={e => set("vehicle_name", e.target.value)} className="h-9 text-sm" placeholder="e.g. School Bus 1" /></div>
            <div><FL>Type</FL>
              <Select value={form.vehicle_type} onValueChange={v => set("vehicle_type", v)}>
                <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="Bus">Bus</SelectItem><SelectItem value="Van">Van</SelectItem><SelectItem value="Coaster">Coaster</SelectItem><SelectItem value="Other">Other</SelectItem></SelectContent>
              </Select>
            </div>
            <div><FL>Registration Number</FL><Input value={form.registration_number} onChange={e => set("registration_number", e.target.value)} className="h-9 text-sm" /></div>
            <div><FL>Model</FL><Input value={form.model} onChange={e => set("model", e.target.value)} className="h-9 text-sm" placeholder="e.g. Toyota Coaster 2020" /></div>
            <div><FL>Seating Capacity</FL><Input type="number" value={form.seating_capacity} onChange={e => set("seating_capacity", e.target.value)} className="h-9 text-sm" /></div>
            <div><FL>Fuel Type</FL>
              <Select value={form.fuel_type} onValueChange={v => set("fuel_type", v)}>
                <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="Diesel">Diesel</SelectItem><SelectItem value="Petrol">Petrol</SelectItem><SelectItem value="CNG">CNG</SelectItem><SelectItem value="Electric">Electric</SelectItem></SelectContent>
              </Select>
            </div>
            <div><FL>Status</FL>
              <Select value={form.status} onValueChange={v => set("status", v)}>
                <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="active">Active</SelectItem><SelectItem value="inactive">Inactive</SelectItem><SelectItem value="maintenance">In Maintenance</SelectItem></SelectContent>
              </Select>
            </div>
            <div><FL>Insurance Expiry</FL><Input type="date" value={form.insurance_expiry} onChange={e => set("insurance_expiry", e.target.value)} className="h-9 text-sm" /></div>
            <div><FL>Fitness Certificate Expiry</FL><Input type="date" value={form.fitness_expiry} onChange={e => set("fitness_expiry", e.target.value)} className="h-9 text-sm" /></div>
            <div><FL>Engine Number</FL><Input value={(form as any).engine_number || ""} onChange={e => set("engine_number", e.target.value)} className="h-9 text-sm" /></div>
            <div><FL>Chassis Number</FL><Input value={(form as any).chassis_number || ""} onChange={e => set("chassis_number", e.target.value)} className="h-9 text-sm" /></div>
            <div className="col-span-2"><FL>Notes</FL><Input value={form.notes} onChange={e => set("notes", e.target.value)} className="h-9 text-sm" /></div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
            <Button size="sm" className="bg-[#1e3a5f] hover:bg-[#162d4a]" onClick={() => save.mutate(form)} disabled={!form.vehicle_number || save.isPending}>
              {save.isPending ? "Saving…" : editing ? "Update" : "Add Vehicle"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
