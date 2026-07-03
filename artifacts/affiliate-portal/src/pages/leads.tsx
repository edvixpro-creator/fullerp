import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, MoreHorizontal, Pencil, Trash2, Users, Building2, MapPin, Phone } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { getAffToken } from "@/lib/affiliate-auth";

function authFetch(url: string, init?: RequestInit) {
  const token = getAffToken();
  return fetch(url, {
    ...init,
    headers: { ...(init?.headers ?? {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
}

const LEADS_KEY = ["affiliate-me-leads"] as const;

function useLeads() {
  return useQuery({
    queryKey: LEADS_KEY,
    queryFn: async () => {
      const res = await authFetch("/api/affiliate/me/leads");
      if (!res.ok) throw new Error(`${res.status}`);
      return res.json() as Promise<Lead[]>;
    },
  });
}

function useCreateLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: LeadFormValues) => {
      const res = await authFetch("/api/affiliate/me/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(`${res.status}`);
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: LEADS_KEY }),
  });
}

function useUpdateLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ leadId, data }: { leadId: string; data: LeadFormValues }) => {
      const res = await authFetch(`/api/affiliate/me/leads/${leadId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(`${res.status}`);
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: LEADS_KEY }),
  });
}

function useDeleteLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (leadId: string) => {
      const res = await authFetch(`/api/affiliate/me/leads/${leadId}`, { method: "DELETE" });
      if (!res.ok && res.status !== 204) throw new Error(`${res.status}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: LEADS_KEY }),
  });
}

interface Lead {
  id: string;
  schoolName: string;
  contactPerson: string | null;
  phone: string | null;
  email: string | null;
  city: string | null;
  status: string;
  notes: string | null;
  createdAt: string;
}

const leadSchema = z.object({
  schoolName:    z.string().min(2, "School name is required"),
  contactPerson: z.string().min(2, "Contact person is required"),
  phone:         z.string().optional(),
  email:         z.string().email("Invalid email").optional().or(z.literal("")),
  city:          z.string().optional(),
  status:        z.string().optional(),
  notes:         z.string().optional(),
});
type LeadFormValues = z.infer<typeof leadSchema>;

const statusConfig: Record<string, { label: string; className: string }> = {
  new:            { label: "New",            className: "bg-slate-100 text-slate-600" },
  contacted:      { label: "Contacted",      className: "bg-blue-50 text-blue-700" },
  demo_scheduled: { label: "Demo Scheduled", className: "bg-violet-50 text-violet-700" },
  proposal_sent:  { label: "Proposal Sent",  className: "bg-amber-50 text-amber-700" },
  converted:      { label: "Converted",      className: "bg-emerald-50 text-emerald-700" },
  lost:           { label: "Lost",           className: "bg-red-50 text-red-600" },
};

function StatusPill({ status }: { status: string }) {
  const cfg = statusConfig[status] ?? { label: status, className: "bg-slate-100 text-slate-600" };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${cfg.className}`}>
      {cfg.label}
    </span>
  );
}

function LeadForm({ form, onSubmit, isPending, mode }: { form: any; onSubmit: any; isPending: boolean; mode: "create" | "edit" }) {
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="schoolName" render={({ field }) => (
          <FormItem><FormLabel>School Name</FormLabel><FormControl><Input className="rounded-xl" placeholder="Acme Academy" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="contactPerson" render={({ field }) => (
          <FormItem><FormLabel>Contact Person</FormLabel><FormControl><Input className="rounded-xl" placeholder="Principal / Owner" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="phone" render={({ field }) => (
            <FormItem><FormLabel>Phone</FormLabel><FormControl><Input className="rounded-xl" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="email" render={({ field }) => (
            <FormItem><FormLabel>Email</FormLabel><FormControl><Input className="rounded-xl" type="email" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="city" render={({ field }) => (
            <FormItem><FormLabel>City</FormLabel><FormControl><Input className="rounded-xl" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="status" render={({ field }) => (
            <FormItem>
              <FormLabel>Status</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl><SelectTrigger className="rounded-xl"><SelectValue placeholder="Select status" /></SelectTrigger></FormControl>
                <SelectContent>
                  {Object.entries(statusConfig).map(([v, c]) => (
                    <SelectItem key={v} value={v}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )} />
        </div>
        <FormField control={form.control} name="notes" render={({ field }) => (
          <FormItem><FormLabel>Notes</FormLabel><FormControl><Textarea className="rounded-xl resize-none" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <div className="flex justify-end pt-2">
          <Button type="submit" disabled={isPending} className="bg-indigo-600 hover:bg-indigo-700 rounded-xl">
            {isPending ? "Saving…" : mode === "create" ? "Save Lead" : "Update Lead"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

export default function Leads() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingLead, setEditingLead]   = useState<Lead | null>(null);
  const [deleteLeadId, setDeleteLeadId] = useState<string | null>(null);
  const { toast } = useToast();

  const { data: leads, isLoading } = useLeads();
  const createLead = useCreateLead();
  const updateLead = useUpdateLead();
  const deleteLead = useDeleteLead();

  const form = useForm<LeadFormValues>({
    resolver: zodResolver(leadSchema),
    defaultValues: { schoolName: "", contactPerson: "", phone: "", email: "", city: "", status: "new", notes: "" },
  });

  const onSubmit = (data: LeadFormValues) => {
    if (editingLead) {
      updateLead.mutate({ leadId: editingLead.id, data }, {
        onSuccess: () => { setEditingLead(null); toast({ title: "Lead updated" }); },
        onError: () => toast({ title: "Failed to update lead", variant: "destructive" })
      });
    } else {
      createLead.mutate(data, {
        onSuccess: () => { setIsCreateOpen(false); form.reset(); toast({ title: "Lead added" }); },
        onError: () => toast({ title: "Failed to add lead", variant: "destructive" })
      });
    }
  };

  const handleDelete = () => {
    if (!deleteLeadId) return;
    deleteLead.mutate(deleteLeadId, {
      onSuccess: () => { setDeleteLeadId(null); toast({ title: "Lead deleted" }); },
      onError: () => toast({ title: "Failed to delete", variant: "destructive" })
    });
  };

  const converted = leads?.filter(l => l.status === "converted").length ?? 0;
  const total     = leads?.length ?? 0;

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 px-8 py-8">
        <div className="pointer-events-none absolute -top-20 -right-20 h-80 w-80 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="relative flex items-start justify-between gap-4 flex-wrap">
          <div>
            <p className="text-indigo-300 text-sm font-medium mb-1">Lead pipeline 🏫</p>
            <h1 className="text-2xl font-bold text-white">My Leads</h1>
            <p className="text-slate-400 text-sm mt-1">Track schools you've approached and nurture them to conversion.</p>
          </div>
          <div className="flex gap-3 flex-wrap items-center">
            <div className="bg-white/8 backdrop-blur border border-white/10 rounded-2xl px-5 py-3 text-center">
              <p className="text-xs text-slate-400 mb-0.5">Total Leads</p>
              <p className="text-xl font-bold text-white">{total}</p>
            </div>
            <div className="bg-emerald-500/20 backdrop-blur border border-emerald-400/20 rounded-2xl px-5 py-3 text-center">
              <p className="text-xs text-emerald-300 mb-0.5">Converted</p>
              <p className="text-xl font-bold text-emerald-200">{converted}</p>
            </div>
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => form.reset()} className="bg-white text-slate-800 hover:bg-slate-100 rounded-xl gap-2 font-semibold">
                  <Plus className="h-4 w-4" /> Add Lead
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px] rounded-2xl">
                <DialogHeader>
                  <DialogTitle>Add New Lead</DialogTitle>
                  <DialogDescription>Enter the details of the school you're referring.</DialogDescription>
                </DialogHeader>
                <LeadForm form={form} onSubmit={onSubmit} isPending={createLead.isPending} mode="create" />
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      <div className="px-8 pb-8">
        <Card className="border-0 shadow-sm shadow-slate-200/80 rounded-2xl overflow-hidden">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/60 hover:bg-slate-50/60">
                  <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wide pl-5">School</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Contact</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Location</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Status</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Added</TableHead>
                  <TableHead className="w-[48px]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={6} className="text-center h-24 text-slate-400">Loading leads…</TableCell></TableRow>
                ) : !leads || leads.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-40 text-center">
                      <div className="flex flex-col items-center gap-2 text-slate-400">
                        <Users className="h-10 w-10 text-slate-200" />
                        <p className="text-sm font-medium">No leads yet</p>
                        <p className="text-xs">Add your first lead to start tracking</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  leads.map((lead) => (
                    <TableRow key={lead.id} className="hover:bg-slate-50/60">
                      <TableCell className="pl-5">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-xl bg-indigo-50 flex items-center justify-center flex-shrink-0">
                            <Building2 className="h-4 w-4 text-indigo-500" />
                          </div>
                          <span className="font-semibold text-slate-700 text-sm">{lead.schoolName}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm font-medium text-slate-700">{lead.contactPerson}</div>
                        {lead.phone && <div className="text-xs text-slate-400 flex items-center gap-1 mt-0.5"><Phone className="h-3 w-3" />{lead.phone}</div>}
                      </TableCell>
                      <TableCell>
                        {lead.city
                          ? <span className="flex items-center gap-1 text-sm text-slate-500"><MapPin className="h-3 w-3" />{lead.city}</span>
                          : <span className="text-slate-300">—</span>}
                      </TableCell>
                      <TableCell><StatusPill status={lead.status} /></TableCell>
                      <TableCell className="text-sm text-slate-400">{new Date(lead.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0 rounded-lg">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="rounded-xl">
                            <DropdownMenuItem onClick={() => {
                              form.reset({
                                schoolName: lead.schoolName,
                                contactPerson: lead.contactPerson || "",
                                phone: lead.phone || "",
                                email: lead.email || "",
                                city: lead.city || "",
                                status: lead.status || "new",
                                notes: lead.notes || "",
                              });
                              setEditingLead(lead);
                            }}>
                              <Pencil className="mr-2 h-4 w-4" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setDeleteLeadId(lead.id)} className="text-red-600 focus:text-red-600">
                              <Trash2 className="mr-2 h-4 w-4" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!editingLead} onOpenChange={(o) => !o && setEditingLead(null)}>
        <DialogContent className="sm:max-w-[500px] rounded-2xl">
          <DialogHeader><DialogTitle>Edit Lead</DialogTitle></DialogHeader>
          <LeadForm form={form} onSubmit={onSubmit} isPending={updateLead.isPending} mode="edit" />
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteLeadId} onOpenChange={(o) => !o && setDeleteLeadId(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this lead?</AlertDialogTitle>
            <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700 rounded-xl">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
