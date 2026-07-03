import { useState, useMemo, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useListStudents } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Search, Pencil, Trash2, UserCheck, ChevronDown } from "lucide-react";

interface Assignment {
  id: string; student_name: string; admission_number: string; class_name: string;
  route_id: string; stop_id: string; vehicle_id: string;
  pickup_time: string; drop_time: string; monthly_fee: number; status: string;
  route_name?: string; stop_name?: string; vehicle_number?: string;
}

interface Route { id: string; route_name: string; }
interface Stop { id: string; stop_name: string; route_id: string; monthly_fee: number; }
interface Vehicle { id: string; vehicle_number: string; }

const EMPTY: Omit<Assignment, "id" | "route_name" | "stop_name" | "vehicle_number"> = {
  student_name: "", admission_number: "", class_name: "", route_id: "", stop_id: "",
  vehicle_id: "", pickup_time: "", drop_time: "", monthly_fee: 0, status: "active",
};

function FL({ children }: { children: React.ReactNode }) {
  return <Label className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-300 mb-1 block">{children}</Label>;
}

function StudentPicker({ value, onChange }: {
  value: string;
  onChange: (name: string, admissionNo: string, className: string) => void;
}) {
  const { data: students = [] } = useListStudents({});
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => { setQuery(value); }, [value]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return (students as any[]).slice(0, 50);
    return (students as any[]).filter((s: any) => {
      const full = `${s.firstName} ${s.lastName}`.toLowerCase();
      const adm = (s.admissionNo || "").toLowerCase();
      return full.includes(q) || adm.includes(q);
    }).slice(0, 50);
  }, [students, query]);

  function select(s: any) {
    const name = `${s.firstName} ${s.lastName}`;
    setQuery(name);
    setOpen(false);
    onChange(name, s.admissionNo || "", s.className || "");
  }

  return (
    <div ref={ref} className="relative">
      <div className="relative">
        <Input
          value={query}
          onChange={e => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          className="h-9 text-sm pr-8"
          placeholder="Search student name or admission no…"
        />
        <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
      </div>
      {open && filtered.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-52 overflow-y-auto">
          {filtered.map((s: any) => (
            <button
              key={s.id}
              type="button"
              onMouseDown={e => { e.preventDefault(); select(s); }}
              className="w-full text-left px-3 py-2 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors"
            >
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{s.firstName} {s.lastName}</p>
              <p className="text-xs text-gray-400 dark:text-gray-400">{s.admissionNo || "—"} {s.className ? `· ${s.className}` : ""}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AssignmentsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [filterRoute, setFilterRoute] = useState("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Assignment | null>(null);
  const [form, setForm] = useState<Omit<Assignment, "id" | "route_name" | "stop_name" | "vehicle_number">>(EMPTY);

  const { data: assignments = [], isLoading } = useQuery<Assignment[]>({
    queryKey: ["transport-assignments"],
    queryFn: () => fetch("/api/transport/assignments").then(r => r.json()),
  });
  const { data: routes = [] } = useQuery<Route[]>({
    queryKey: ["transport-routes"],
    queryFn: () => fetch("/api/transport/routes").then(r => r.json()),
  });
  const { data: stops = [] } = useQuery<Stop[]>({
    queryKey: ["transport-stops"],
    queryFn: () => fetch("/api/transport/stops").then(r => r.json()),
  });
  const { data: vehicles = [] } = useQuery<Vehicle[]>({
    queryKey: ["transport-vehicles"],
    queryFn: () => fetch("/api/transport/vehicles").then(r => r.json()),
  });

  const filteredStops = useMemo(() => stops.filter(s => !form.route_id || s.route_id === form.route_id), [stops, form.route_id]);

  const save = useMutation({
    mutationFn: async (data: any) => {
      const url = editing ? `/api/transport/assignments/${editing.id}` : "/api/transport/assignments";
      const res = await fetch(url, { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["transport-assignments"] }); qc.invalidateQueries({ queryKey: ["transport-stats"] }); setOpen(false); toast({ title: editing ? "Assignment updated" : "Student assigned" }); },
    onError: () => toast({ title: "Failed to save", variant: "destructive" }),
  });

  const remove = useMutation({
    mutationFn: (id: string) => fetch(`/api/transport/assignments/${id}`, { method: "DELETE" }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["transport-assignments"] }); qc.invalidateQueries({ queryKey: ["transport-stats"] }); toast({ title: "Assignment removed" }); },
  });

  const filtered = useMemo(() => assignments.filter(a =>
    (filterRoute === "all" || a.route_id === filterRoute) &&
    (!search || `${a.student_name} ${a.admission_number} ${a.class_name}`.toLowerCase().includes(search.toLowerCase()))
  ), [assignments, search, filterRoute]);

  function openAdd() { setEditing(null); setForm(EMPTY); setOpen(true); }
  function openEdit(a: Assignment) { setEditing(a); setForm({ ...a }); setOpen(true); }
  function set(k: string, val: any) {
    setForm(p => {
      const next = { ...p, [k]: val };
      if (k === "route_id") { next.stop_id = ""; next.monthly_fee = 0; }
      if (k === "stop_id") {
        const s = stops.find(s => s.id === val);
        if (s) next.monthly_fee = Number(s.monthly_fee);
      }
      return next;
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-gray-800 dark:text-gray-200">Student Transport Assignment</h2>
          <p className="text-xs text-gray-500 dark:text-gray-300">{assignments.length} students assigned</p>
        </div>
        <Button onClick={openAdd} size="sm" className="bg-[#1e3a5f] hover:bg-[#162d4a] gap-1.5"><Plus size={14} /> Assign Student</Button>
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-300" />
          <Input placeholder="Search by name, admission no…" value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9 text-sm" />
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
        <div className="space-y-2">{[...Array(4)].map((_, i) => <div key={i} className="h-14 bg-gray-100 dark:bg-gray-700 animate-pulse rounded-lg" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400 dark:text-gray-300">
          <UserCheck size={40} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">No students assigned to transport</p>
          <Button onClick={openAdd} size="sm" variant="outline" className="mt-3 gap-1.5"><Plus size={13} /> Assign First Student</Button>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-700/50 border-b dark:border-gray-700 border-gray-100">
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase">Student</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase">Class</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase">Route</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase">Stop</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase">Vehicle</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase">Monthly Fee</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(a => (
                <tr key={a.id} className="border-b dark:border-gray-700 border-gray-50 hover:bg-gray-50 dark:hover:bg-gray-700/40 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-800 dark:text-gray-200">{a.student_name}</p>
                    {a.admission_number && <p className="text-xs text-gray-500 dark:text-gray-300">{a.admission_number}</p>}
                  </td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{a.class_name || "—"}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300 text-xs">{a.route_name || "—"}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300 text-xs">{a.stop_name || "—"}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300 text-xs">{a.vehicle_number || "—"}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">PKR {Number(a.monthly_fee).toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(a)}><Pencil size={12} /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-red-500 hover:text-red-600" onClick={() => { if (confirm("Remove assignment?")) remove.mutate(a.id); }}><Trash2 size={12} /></Button>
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
          <DialogHeader><DialogTitle>{editing ? "Edit Assignment" : "Assign Student to Transport"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3 mt-2">
            <div className="col-span-2">
              <FL>Student Name *</FL>
              <StudentPicker
                value={form.student_name}
                onChange={(name, admNo, cls) => setForm(p => ({ ...p, student_name: name, admission_number: admNo, class_name: cls }))}
              />
            </div>
            <div>
              <FL>Admission No.</FL>
              <Input value={form.admission_number} onChange={e => set("admission_number", e.target.value)} className="h-9 text-sm bg-gray-50 dark:bg-gray-700/50" placeholder="Auto-filled on student select" />
            </div>
            <div>
              <FL>Class</FL>
              <Input value={form.class_name} onChange={e => set("class_name", e.target.value)} className="h-9 text-sm bg-gray-50 dark:bg-gray-700/50" placeholder="Auto-filled on student select" />
            </div>
            <div><FL>Route</FL>
              <Select value={form.route_id || "__none__"} onValueChange={v => set("route_id", v === "__none__" ? "" : v)}>
                <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select route" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">— No route —</SelectItem>
                  {routes.map(r => <SelectItem key={r.id} value={r.id}>{r.route_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><FL>Stop</FL>
              <Select value={form.stop_id || "__none__"} onValueChange={v => set("stop_id", v === "__none__" ? "" : v)}>
                <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select stop" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">— No stop —</SelectItem>
                  {filteredStops.map(s => <SelectItem key={s.id} value={s.id}>{s.stop_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2"><FL>Vehicle</FL>
              <Select value={form.vehicle_id || "__none__"} onValueChange={v => set("vehicle_id", v === "__none__" ? "" : v)}>
                <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select vehicle" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">— No vehicle —</SelectItem>
                  {vehicles.map(v => <SelectItem key={v.id} value={v.id}>{v.vehicle_number}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><FL>Pickup Time</FL><Input type="text" placeholder="HH:MM (e.g. 07:30)" value={form.pickup_time} onChange={e => set("pickup_time", e.target.value)} className="h-9 text-sm" /></div>
            <div><FL>Drop Time</FL><Input type="text" placeholder="HH:MM (e.g. 14:00)" value={form.drop_time} onChange={e => set("drop_time", e.target.value)} className="h-9 text-sm" /></div>
            <div className="col-span-2"><FL>Monthly Fee (PKR)</FL><Input type="number" value={form.monthly_fee} onChange={e => set("monthly_fee", e.target.value)} className="h-9 text-sm" /></div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
            <Button size="sm" className="bg-[#1e3a5f] hover:bg-[#162d4a]" onClick={() => save.mutate(form)} disabled={!form.student_name || save.isPending}>
              {save.isPending ? "Saving…" : editing ? "Update" : "Assign"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
