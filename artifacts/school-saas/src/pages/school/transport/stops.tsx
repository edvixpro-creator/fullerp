import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Search, Pencil, Trash2, MapPin } from "lucide-react";

interface Stop {
  id: string; route_id: string; stop_name: string; area: string;
  pickup_time: string; drop_time: string; sequence: number; monthly_fee: number;
  route_name?: string; school_id?: string;
}

interface Route { id: string; route_name: string; }

const EMPTY: Omit<Stop, "id" | "route_name" | "school_id"> = {
  route_id: "", stop_name: "", area: "", pickup_time: "", drop_time: "", sequence: 0, monthly_fee: 0,
};

function FL({ children }: { children: React.ReactNode }) {
  return <Label className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-300 dark:text-gray-300 mb-1 block">{children}</Label>;
}

export default function StopsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [filterRoute, setFilterRoute] = useState("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Stop | null>(null);
  const [form, setForm] = useState<Omit<Stop, "id" | "route_name" | "school_id">>(EMPTY);

  const { data: stops = [], isLoading } = useQuery<Stop[]>({
    queryKey: ["transport-stops"],
    queryFn: () => fetch("/api/transport/stops").then(r => r.json()),
  });
  const { data: routes = [] } = useQuery<Route[]>({
    queryKey: ["transport-routes"],
    queryFn: () => fetch("/api/transport/routes").then(r => r.json()),
  });

  const save = useMutation({
    mutationFn: async (data: any) => {
      const url = editing ? `/api/transport/stops/${editing.id}` : "/api/transport/stops";
      const res = await fetch(url, { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["transport-stops"] }); qc.invalidateQueries({ queryKey: ["transport-stats"] }); setOpen(false); toast({ title: editing ? "Stop updated" : "Stop added" }); },
    onError: () => toast({ title: "Failed to save", variant: "destructive" }),
  });

  const remove = useMutation({
    mutationFn: (id: string) => fetch(`/api/transport/stops/${id}`, { method: "DELETE" }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["transport-stops"] }); qc.invalidateQueries({ queryKey: ["transport-stats"] }); toast({ title: "Stop deleted" }); },
  });

  const filtered = useMemo(() => stops.filter(s =>
    (filterRoute === "all" || s.route_id === filterRoute) &&
    (!search || `${s.stop_name} ${s.area}`.toLowerCase().includes(search.toLowerCase()))
  ), [stops, search, filterRoute]);

  function openAdd() { setEditing(null); setForm(EMPTY); setOpen(true); }
  function openEdit(s: Stop) { setEditing(s); setForm({ ...s }); setOpen(true); }
  function set(k: string, val: any) { setForm(p => ({ ...p, [k]: val })); }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-gray-800 dark:text-gray-200">Stops</h2>
          <p className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">{stops.length} stops configured</p>
        </div>
        <Button onClick={openAdd} size="sm" className="bg-[#1e3a5f] hover:bg-[#162d4a] gap-1.5"><Plus size={14} /> Add Stop</Button>
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-300" />
          <Input placeholder="Search stops…" value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9 text-sm" />
        </div>
        <Select value={filterRoute} onValueChange={setFilterRoute}>
          <SelectTrigger className="h-9 w-44 text-sm"><SelectValue placeholder="All routes" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Routes</SelectItem>
            {routes.map(r => <SelectItem key={r.id} value={r.id}>{r.route_name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-2">{[...Array(3)].map((_, i) => <div key={i} className="h-14 bg-gray-100 dark:bg-gray-700 animate-pulse rounded-lg" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400 dark:text-gray-300">
          <MapPin size={40} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">No stops found</p>
          <Button onClick={openAdd} size="sm" variant="outline" className="mt-3 gap-1.5"><Plus size={13} /> Add First Stop</Button>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-700/50 border-b dark:border-gray-700 border-gray-100 dark:border-gray-700">
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">#</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Stop</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Route</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Pickup</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Drop</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Monthly Fee</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 dark:text-gray-300 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(s => (
                <tr key={s.id} className="border-b dark:border-gray-700 border-gray-50 hover:bg-gray-50 dark:hover:bg-gray-700/40 dark:bg-gray-700/50 transition-colors">
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-300 dark:text-gray-300 text-xs">{s.sequence}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-800 dark:text-gray-200">{s.stop_name}</p>
                    {s.area && <p className="text-xs text-gray-500 dark:text-gray-300 dark:text-gray-300">{s.area}</p>}
                  </td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300 dark:text-gray-300 text-xs">{s.route_name || "—"}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{s.pickup_time || "—"}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{s.drop_time || "—"}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">PKR {Number(s.monthly_fee).toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(s)}><Pencil size={12} /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-red-500 hover:text-red-600" onClick={() => { if (confirm("Delete stop?")) remove.mutate(s.id); }}><Trash2 size={12} /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editing ? "Edit Stop" : "Add New Stop"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3 mt-2">
            <div className="col-span-2"><FL>Stop Name *</FL><Input value={form.stop_name} onChange={e => set("stop_name", e.target.value)} className="h-9 text-sm" /></div>
            <div className="col-span-2"><FL>Route</FL>
              <Select value={form.route_id || "__none__"} onValueChange={v => set("route_id", v === "__none__" ? "" : v)}>
                <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select route" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">— No route —</SelectItem>
                  {routes.map(r => <SelectItem key={r.id} value={r.id}>{r.route_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><FL>Area</FL><Input value={form.area} onChange={e => set("area", e.target.value)} className="h-9 text-sm" /></div>
            <div><FL>Sequence</FL><Input type="number" value={form.sequence} onChange={e => set("sequence", e.target.value)} className="h-9 text-sm" /></div>
            <div><FL>Pickup Time</FL><Input type="text" placeholder="HH:MM (e.g. 07:30)" value={form.pickup_time} onChange={e => set("pickup_time", e.target.value)} className="h-9 text-sm" /></div>
            <div><FL>Drop Time</FL><Input type="text" placeholder="HH:MM (e.g. 14:00)" value={form.drop_time} onChange={e => set("drop_time", e.target.value)} className="h-9 text-sm" /></div>
            <div className="col-span-2"><FL>Monthly Fee (PKR)</FL><Input type="number" value={form.monthly_fee} onChange={e => set("monthly_fee", e.target.value)} className="h-9 text-sm" /></div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
            <Button size="sm" className="bg-[#1e3a5f] hover:bg-[#162d4a]" onClick={() => save.mutate(form)} disabled={!form.stop_name || save.isPending}>
              {save.isPending ? "Saving…" : editing ? "Update" : "Add Stop"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
