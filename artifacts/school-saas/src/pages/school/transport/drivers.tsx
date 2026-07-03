import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Search, Pencil, Trash2, Users } from "lucide-react";

interface Driver {
  id: string; driver_name: string; cnic: string; mobile: string; address: string;
  license_number: string; license_expiry: string; joining_date: string;
  emergency_contact: string; vehicle_id: string; vehicle_number?: string; status: string;
}

interface Vehicle { id: string; vehicle_number: string; vehicle_name: string; }

const EMPTY: Omit<Driver, "id" | "vehicle_number"> = {
  driver_name: "", cnic: "", mobile: "", address: "", license_number: "",
  license_expiry: "", joining_date: "", emergency_contact: "", vehicle_id: "", status: "active",
};

function FL({ children }: { children: React.ReactNode }) {
  return <Label className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-300 dark:text-gray-300 mb-1 block">{children}</Label>;
}

export default function DriversPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Driver | null>(null);
  const [form, setForm] = useState<Omit<Driver, "id" | "vehicle_number">>(EMPTY);

  const { data: drivers = [], isLoading } = useQuery<Driver[]>({
    queryKey: ["transport-drivers"],
    queryFn: () => fetch("/api/transport/drivers").then(r => r.json()),
  });
  const { data: vehicles = [] } = useQuery<Vehicle[]>({
    queryKey: ["transport-vehicles"],
    queryFn: () => fetch("/api/transport/vehicles").then(r => r.json()),
  });

  const save = useMutation({
    mutationFn: async (data: any) => {
      const url = editing ? `/api/transport/drivers/${editing.id}` : "/api/transport/drivers";
      const res = await fetch(url, { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["transport-drivers"] }); qc.invalidateQueries({ queryKey: ["transport-stats"] }); setOpen(false); toast({ title: editing ? "Driver updated" : "Driver added" }); },
    onError: () => toast({ title: "Failed to save", variant: "destructive" }),
  });

  const remove = useMutation({
    mutationFn: (id: string) => fetch(`/api/transport/drivers/${id}`, { method: "DELETE" }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["transport-drivers"] }); qc.invalidateQueries({ queryKey: ["transport-stats"] }); toast({ title: "Driver deleted" }); },
  });

  const filtered = useMemo(() => drivers.filter(d =>
    !search || `${d.driver_name} ${d.cnic} ${d.mobile}`.toLowerCase().includes(search.toLowerCase())
  ), [drivers, search]);

  function openAdd() { setEditing(null); setForm(EMPTY); setOpen(true); }
  function openEdit(d: Driver) { setEditing(d); setForm({ ...d }); setOpen(true); }
  function set(k: string, val: any) { setForm(p => ({ ...p, [k]: val })); }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-gray-800 dark:text-gray-200">Drivers</h2>
          <p className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">{drivers.length} drivers registered</p>
        </div>
        <Button onClick={openAdd} size="sm" className="bg-[#1e3a5f] hover:bg-[#162d4a] gap-1.5"><Plus size={14} /> Add Driver</Button>
      </div>

      <div className="relative max-w-sm">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-300" />
        <Input placeholder="Search drivers…" value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9 text-sm" />
      </div>

      {isLoading ? (
        <div className="space-y-2">{[...Array(3)].map((_, i) => <div key={i} className="h-16 bg-gray-100 dark:bg-gray-700 animate-pulse rounded-lg" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400 dark:text-gray-300">
          <Users size={40} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">No drivers found</p>
          <Button onClick={openAdd} size="sm" variant="outline" className="mt-3 gap-1.5"><Plus size={13} /> Add First Driver</Button>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-700/50 border-b dark:border-gray-700 border-gray-100 dark:border-gray-700">
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Driver</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">CNIC</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Mobile</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">License</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Vehicle</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Status</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(d => (
                <tr key={d.id} className="border-b dark:border-gray-700 border-gray-50 hover:bg-gray-50 dark:hover:bg-gray-700/40 dark:bg-gray-700/50 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-gray-800 dark:text-gray-200">{d.driver_name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">{d.joining_date ? `Joined ${d.joining_date}` : ""}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{d.cnic || "—"}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{d.mobile || "—"}</td>
                  <td className="px-4 py-3 text-xs text-gray-700 dark:text-gray-300">{d.license_number || "—"}{d.license_expiry && <span className="text-gray-400 dark:text-gray-300 block">Exp: {d.license_expiry}</span>}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{d.vehicle_number || "Unassigned"}</td>
                  <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full font-medium ${d.status === "active" ? "bg-green-100 text-green-700" : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 dark:text-gray-300"}`}>{d.status}</span></td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(d)}><Pencil size={12} /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-red-500 hover:text-red-600" onClick={() => { if (confirm("Delete driver?")) remove.mutate(d.id); }}><Trash2 size={12} /></Button>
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
          <DialogHeader><DialogTitle>{editing ? "Edit Driver" : "Add New Driver"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3 mt-2">
            <div className="col-span-2"><FL>Driver Name *</FL><Input value={form.driver_name} onChange={e => set("driver_name", e.target.value)} className="h-9 text-sm" /></div>
            <div><FL>CNIC</FL><Input value={form.cnic} onChange={e => set("cnic", e.target.value)} className="h-9 text-sm" placeholder="XXXXX-XXXXXXX-X" /></div>
            <div><FL>Mobile</FL><Input value={form.mobile} onChange={e => set("mobile", e.target.value)} className="h-9 text-sm" /></div>
            <div><FL>License Number</FL><Input value={form.license_number} onChange={e => set("license_number", e.target.value)} className="h-9 text-sm" /></div>
            <div><FL>License Expiry</FL><Input type="date" value={form.license_expiry} onChange={e => set("license_expiry", e.target.value)} className="h-9 text-sm" /></div>
            <div><FL>Joining Date</FL><Input type="date" value={form.joining_date} onChange={e => set("joining_date", e.target.value)} className="h-9 text-sm" /></div>
            <div><FL>Emergency Contact</FL><Input value={form.emergency_contact} onChange={e => set("emergency_contact", e.target.value)} className="h-9 text-sm" /></div>
            <div><FL>Assigned Vehicle</FL>
              <Select value={form.vehicle_id || "__none__"} onValueChange={v => set("vehicle_id", v === "__none__" ? "" : v)}>
                <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select vehicle" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">— Unassigned —</SelectItem>
                  {vehicles.map(v => <SelectItem key={v.id} value={v.id}>{v.vehicle_number} {v.vehicle_name && `(${v.vehicle_name})`}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><FL>Status</FL>
              <Select value={form.status} onValueChange={v => set("status", v)}>
                <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="active">Active</SelectItem><SelectItem value="inactive">Inactive</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="col-span-2"><FL>Address</FL><Input value={form.address} onChange={e => set("address", e.target.value)} className="h-9 text-sm" /></div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
            <Button size="sm" className="bg-[#1e3a5f] hover:bg-[#162d4a]" onClick={() => save.mutate(form)} disabled={!form.driver_name || save.isPending}>
              {save.isPending ? "Saving…" : editing ? "Update" : "Add Driver"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
