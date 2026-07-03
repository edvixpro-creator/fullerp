import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Search, Pencil, Trash2, Map, MapPin } from "lucide-react";

interface Route {
  id: string; route_name: string; route_code: string; starting_point: string;
  ending_point: string; total_distance: string; estimated_time: string;
  vehicle_id: string; driver_id: string; status: string;
  vehicle_number?: string; driver_name?: string; stop_count?: number;
}

interface Vehicle { id: string; vehicle_number: string; vehicle_name: string; }
interface Driver { id: string; driver_name: string; }

const EMPTY: Omit<Route, "id" | "vehicle_number" | "driver_name" | "stop_count"> = {
  route_name: "", route_code: "", starting_point: "", ending_point: "",
  total_distance: "", estimated_time: "", vehicle_id: "", driver_id: "", status: "active",
};

function FL({ children }: { children: React.ReactNode }) {
  return <Label className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-300 dark:text-gray-300 mb-1 block">{children}</Label>;
}

export default function RoutesPage({ onNavigate }: { onNavigate?: (s: string) => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Route | null>(null);
  const [form, setForm] = useState<Omit<Route, "id" | "vehicle_number" | "driver_name" | "stop_count">>(EMPTY);

  const { data: routes = [], isLoading } = useQuery<Route[]>({
    queryKey: ["transport-routes"],
    queryFn: () => fetch("/api/transport/routes").then(r => r.json()),
  });
  const { data: vehicles = [] } = useQuery<Vehicle[]>({
    queryKey: ["transport-vehicles"],
    queryFn: () => fetch("/api/transport/vehicles").then(r => r.json()),
  });
  const { data: drivers = [] } = useQuery<Driver[]>({
    queryKey: ["transport-drivers"],
    queryFn: () => fetch("/api/transport/drivers").then(r => r.json()),
  });

  const save = useMutation({
    mutationFn: async (data: any) => {
      const url = editing ? `/api/transport/routes/${editing.id}` : "/api/transport/routes";
      const res = await fetch(url, { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["transport-routes"] }); qc.invalidateQueries({ queryKey: ["transport-stats"] }); setOpen(false); toast({ title: editing ? "Route updated" : "Route added" }); },
    onError: () => toast({ title: "Failed to save", variant: "destructive" }),
  });

  const remove = useMutation({
    mutationFn: (id: string) => fetch(`/api/transport/routes/${id}`, { method: "DELETE" }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["transport-routes"] }); qc.invalidateQueries({ queryKey: ["transport-stats"] }); toast({ title: "Route deleted" }); },
  });

  const filtered = useMemo(() => routes.filter(r =>
    !search || `${r.route_name} ${r.route_code} ${r.starting_point} ${r.ending_point}`.toLowerCase().includes(search.toLowerCase())
  ), [routes, search]);

  function openAdd() { setEditing(null); setForm(EMPTY); setOpen(true); }
  function openEdit(r: Route) { setEditing(r); setForm({ ...r }); setOpen(true); }
  function set(k: string, val: any) { setForm(p => ({ ...p, [k]: val })); }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-gray-800 dark:text-gray-200">Routes</h2>
          <p className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">{routes.length} routes configured</p>
        </div>
        <Button onClick={openAdd} size="sm" className="bg-[#1e3a5f] hover:bg-[#162d4a] gap-1.5"><Plus size={14} /> Add Route</Button>
      </div>

      <div className="relative max-w-sm">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-300" />
        <Input placeholder="Search routes…" value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9 text-sm" />
      </div>

      {isLoading ? (
        <div className="space-y-2">{[...Array(3)].map((_, i) => <div key={i} className="h-16 bg-gray-100 dark:bg-gray-700 animate-pulse rounded-lg" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400 dark:text-gray-300">
          <Map size={40} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">No routes found</p>
          <Button onClick={openAdd} size="sm" variant="outline" className="mt-3 gap-1.5"><Plus size={13} /> Add First Route</Button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(r => (
            <div key={r.id} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-4 flex items-start justify-between shadow-sm dark:shadow-gray-900/20 hover:shadow-md transition-shadow">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-semibold text-gray-800 dark:text-gray-200">{r.route_name}</p>
                  {r.route_code && <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded">{r.route_code}</span>}
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${r.status === "active" ? "bg-green-100 text-green-700" : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 dark:text-gray-300"}`}>{r.status}</span>
                </div>
                <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300 mb-2">
                  <span>{r.starting_point || "—"}</span>
                  <span>→</span>
                  <span>{r.ending_point || "—"}</span>
                  {r.total_distance && <span className="ml-2">· {r.total_distance}</span>}
                  {r.estimated_time && <span>· {r.estimated_time}</span>}
                </div>
                <div className="flex gap-4 text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">
                  {r.vehicle_number && <span>🚌 {r.vehicle_number}</span>}
                  {r.driver_name && <span>👤 {r.driver_name}</span>}
                  {r.stop_count !== undefined && (
                    <button onClick={() => onNavigate?.("stops")} className="flex items-center gap-1 text-blue-600 hover:underline">
                      <MapPin size={11} /> {r.stop_count} stops
                    </button>
                  )}
                </div>
              </div>
              <div className="flex gap-1 ml-4">
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(r)}><Pencil size={12} /></Button>
                <Button size="icon" variant="ghost" className="h-7 w-7 text-red-500 hover:text-red-600" onClick={() => { if (confirm("Delete route?")) remove.mutate(r.id); }}><Trash2 size={12} /></Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Edit Route" : "Add New Route"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3 mt-2">
            <div><FL>Route Name *</FL><Input value={form.route_name} onChange={e => set("route_name", e.target.value)} className="h-9 text-sm" /></div>
            <div><FL>Route Code</FL><Input value={form.route_code} onChange={e => set("route_code", e.target.value)} className="h-9 text-sm" placeholder="e.g. RT-01" /></div>
            <div><FL>Starting Point</FL><Input value={form.starting_point} onChange={e => set("starting_point", e.target.value)} className="h-9 text-sm" /></div>
            <div><FL>Ending Point</FL><Input value={form.ending_point} onChange={e => set("ending_point", e.target.value)} className="h-9 text-sm" /></div>
            <div><FL>Total Distance</FL><Input value={form.total_distance} onChange={e => set("total_distance", e.target.value)} className="h-9 text-sm" placeholder="e.g. 15 km" /></div>
            <div><FL>Estimated Time</FL><Input value={form.estimated_time} onChange={e => set("estimated_time", e.target.value)} className="h-9 text-sm" placeholder="e.g. 45 min" /></div>
            <div><FL>Assigned Vehicle</FL>
              <Select value={form.vehicle_id || "__none__"} onValueChange={v => set("vehicle_id", v === "__none__" ? "" : v)}>
                <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select vehicle" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">— Unassigned —</SelectItem>
                  {vehicles.map(v => <SelectItem key={v.id} value={v.id}>{v.vehicle_number} {v.vehicle_name && `(${v.vehicle_name})`}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><FL>Assigned Driver</FL>
              <Select value={form.driver_id || "__none__"} onValueChange={v => set("driver_id", v === "__none__" ? "" : v)}>
                <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select driver" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">— Unassigned —</SelectItem>
                  {drivers.map(d => <SelectItem key={d.id} value={d.id}>{d.driver_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><FL>Status</FL>
              <Select value={form.status} onValueChange={v => set("status", v)}>
                <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="active">Active</SelectItem><SelectItem value="inactive">Inactive</SelectItem></SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
            <Button size="sm" className="bg-[#1e3a5f] hover:bg-[#162d4a]" onClick={() => save.mutate(form)} disabled={!form.route_name || save.isPending}>
              {save.isPending ? "Saving…" : editing ? "Update" : "Add Route"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
