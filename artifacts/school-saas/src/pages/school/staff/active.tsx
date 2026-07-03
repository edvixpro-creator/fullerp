import { useState, useMemo } from "react";
import {
  useListStaff,
  useCreateStaff,
  useUpdateStaff,
  useDeleteStaff,
  getListStaffQueryKey,
} from "@workspace/api-client-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  UserPlus,
  Upload,
  MessageSquare,
  Search,
  SlidersHorizontal,
  ChevronDown,
  Mail,
  Pencil,
  Trash2,
  KeyRound,
  Copy,
  RefreshCw,
  X,
  UserX,
  Download,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import AddStaffForm from "./add-staff-form";
import { EMPTY_STAFF_FORM, type StaffFullFormData } from "./staff-form-types";
import ImportStaffDialog from "./import-staff-dialog";

function WhatsAppIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  );
}


const STATUS_OPTIONS = [
  { value: "active",      label: "Active",     color: "#22c55e" },
  { value: "disabled",    label: "Disable",    color: "#f97316" },
  { value: "expelled",    label: "Expel Now",  color: "#ef4444" },
  { value: "transferred", label: "Transfer",   color: "#3b82f6" },
  { value: "retired",     label: "Retire",     color: "#14b8a6" },
  { value: "left",        label: "Mark Left",  color: "#ec4899" },
];

export default function ActiveStaffPage() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: staff, isLoading } = useListStaff({
    query: { queryKey: getListStaffQueryKey() },
  });

  const createStaff = useCreateStaff();
  const updateStaff = useUpdateStaff();
  const deleteStaff = useDeleteStaff();

  const [search, setSearch]                     = useState("");
  const [filterDesignation, setFilterDesignation] = useState("all");
  const [advSearchOpen, setAdvSearchOpen]       = useState(false);
  const [advRole, setAdvRole]                   = useState("all");

  const [formOpen, setFormOpen]     = useState(false);
  const [editingId, setEditingId]   = useState<string | null>(null);
  const [formInit, setFormInit]     = useState<Partial<StaffFullFormData>>({});
  const [deleteId, setDeleteId]     = useState<string | null>(null);

  // Login dialog state
  const [importOpen, setImportOpen] = useState(false);

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const [loginStaff, setLoginStaff] = useState<{ id: string; name: string } | null>(null);
  const [loginCreds, setLoginCreds] = useState<{ username: string; password: string } | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  async function openLoginDialog(member: { id: string; firstName: string; lastName: string }) {
    setLoginStaff({ id: member.id, name: `${member.firstName} ${member.lastName}` });
    setLoginCreds(null);
    setLoginLoading(true);
    try {
      const res = await fetch(`/api/staff/${member.id}/login`);
      const data = await res.json();
      setLoginCreds({ username: data.username, password: data.password });
    } catch {
      toast({ title: "Failed to fetch login details", variant: "destructive" });
    } finally {
      setLoginLoading(false);
    }
  }

  async function regenerateLogin() {
    if (!loginStaff) return;
    setLoginLoading(true);
    try {
      const res = await fetch(`/api/staff/${loginStaff.id}/login/regenerate`, { method: "POST" });
      const data = await res.json();
      setLoginCreds({ username: data.username, password: data.password });
      toast({ title: "Login credentials regenerated" });
    } catch {
      toast({ title: "Failed to regenerate", variant: "destructive" });
    } finally {
      setLoginLoading(false);
    }
  }

  function copyText(text: string, label: string) {
    navigator.clipboard.writeText(text);
    toast({ title: `${label} copied!` });
  }

  /* ── filter only active staff ── */
  const distinctDesignations = useMemo(() => {
    return [...new Set((staff ?? []).map(s => s.designation ?? s.title ?? "").filter(Boolean))].sort();
  }, [staff]);

  const activeStaff = useMemo(() => {
    return (staff ?? [])
      .filter((s) => {
        const matchStatus      = !s.status || s.status === "active" || s.status === "";
        const matchSearch      = !search || `${s.firstName} ${s.lastName}`.toLowerCase().includes(search.toLowerCase());
        const matchDesignation = filterDesignation === "all" || (s.designation ?? s.title ?? "").toLowerCase().includes(filterDesignation.toLowerCase());
        const matchRole        = advRole === "all" || s.role === advRole;
        return matchStatus && matchSearch && matchDesignation && matchRole;
      })
      .sort((a, b) => {
        const aId = parseInt(a.employeeId ?? "0", 10);
        const bId = parseInt(b.employeeId ?? "0", 10);
        if (!isNaN(aId) && !isNaN(bId)) return aId - bId;
        return (a.employeeId ?? "").localeCompare(b.employeeId ?? "");
      });
  }, [staff, search, filterDesignation, advRole]);

  /* ── auto-generate employee ID ── */
  function generateEmployeeId() {
    const existing = (staff ?? [])
      .map(s => s.employeeId ?? "")
      .filter(Boolean);
    let max = 0;
    for (const id of existing) {
      const num = parseInt(id.replace(/\D/g, ""), 10);
      if (!isNaN(num) && num > max) max = num;
    }
    return `EMP-${String(max + 1).padStart(4, "0")}`;
  }

  /* ── open add ── */
  function openAdd() {
    setFormInit({ employeeId: generateEmployeeId() });
    setEditingId(null);
    setFormOpen(true);
  }

  /* ── open edit ── */
  function openEdit(s: NonNullable<typeof staff>[0]) {
    setFormInit({
      employeeName: `${s.firstName} ${s.lastName}`.trim(),
      employeeId: s.employeeId ?? "",
      designation: s.designation ?? s.title ?? "",
      mobileNumber: s.mobileNumber ?? s.phone ?? "",
      whatsappNumber: s.whatsappNumber ?? "",
      landlinePhone: s.landlinePhone ?? "",
      salary: s.salary ?? "",
      email:  s.email  ?? "",
      role:   s.role,
      status: s.status ?? "active",
      cnicNumber: s.cnicNumber ?? "",
      cnicExpiry: s.cnicExpiry ?? "",
      fatherName: s.fatherName ?? "",
      motherName: s.motherName ?? "",
      maritalStatus: s.maritalStatus ?? "none",
      nationality: s.nationality ?? "Pakistan",
      birthPlace: s.birthPlace ?? "",
      religion: s.religion ?? "Islam",
      gender: s.gender ?? "Male",
      bloodGroup: s.bloodGroup ?? "none",
      qualification: s.qualification ?? "",
      dateOfBirth: s.dateOfBirth ?? "",
      writingHand: s.writingHand ?? "none",
      caste: s.caste ?? "",
      disability: s.disability ?? "",
      tags: s.tags ?? "",
      currentAddress: s.currentAddress ?? "",
      permanentAddress: s.permanentAddress ?? "",
      postalCode: s.postalCode ?? "",
      emergencyContactName: s.emergencyContactName ?? "",
      emergencyContactPhone: s.emergencyContactPhone ?? "",
      emergencyContactMobile: s.emergencyContactMobile ?? "",
      emergencyContactRelation: s.emergencyContactRelation ?? "none",
      emergencyContactAddress: s.emergencyContactAddress ?? "",
      joiningDate: s.joinedAt ? new Date(s.joinedAt).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
      employmentType: s.employmentType ?? "none",
      department: s.department ?? "none",
      paymentMethod: s.paymentMethod ?? "none",
      bankName: s.bankName ?? "",
      bankBranch: s.bankBranch ?? "",
      bankAccountNumber: s.bankAccountNumber ?? "",
      socialSecurityNo: s.socialSecurityNo ?? "",
      eobiNo: s.eobiNo ?? "",
      taxNumber: s.taxNumber ?? "",
      activeTaxPayer: s.activeTaxPayer ?? "none",
    });
    setEditingId(s.id);
    setFormOpen(true);
  }

  /* ── submit (create / update) ── */
  async function handleSubmit(form: StaffFullFormData) {
    const sentinel = (v: string) => (v === "none" || v === "" ? null : v);
    const nameParts = form.employeeName.trim().split(/\s+/);
    const payload = {
      firstName:   nameParts[0] ?? "",
      lastName:    nameParts.slice(1).join(" ") || "",
      email:       sentinel(form.email),
      phone:       sentinel(form.mobileNumber),
      employeeId:  sentinel(form.employeeId),
      designation: sentinel(form.designation),
      salary:      sentinel(form.salary),
      status:      form.status || "active",
      role:        (form.role as "school_admin" | "teacher") ?? "teacher",
      mobileNumber: sentinel(form.mobileNumber),
      whatsappNumber: sentinel(form.whatsappNumber),
      landlinePhone: sentinel(form.landlinePhone),
      cnicNumber:  sentinel(form.cnicNumber),
      cnicExpiry:  sentinel(form.cnicExpiry),
      fatherName:  sentinel(form.fatherName),
      motherName:  sentinel(form.motherName),
      maritalStatus: sentinel(form.maritalStatus),
      nationality: sentinel(form.nationality),
      birthPlace:  sentinel(form.birthPlace),
      religion:    sentinel(form.religion),
      gender:      sentinel(form.gender),
      bloodGroup:  sentinel(form.bloodGroup),
      qualification: sentinel(form.qualification),
      dateOfBirth: sentinel(form.dateOfBirth),
      writingHand: sentinel(form.writingHand),
      caste:       sentinel(form.caste),
      disability:  sentinel(form.disability),
      tags:        sentinel(form.tags),
      currentAddress:   sentinel(form.currentAddress),
      permanentAddress: sentinel(form.permanentAddress),
      postalCode:       sentinel(form.postalCode),
      emergencyContactName:     sentinel(form.emergencyContactName),
      emergencyContactPhone:    sentinel(form.emergencyContactPhone),
      emergencyContactMobile:   sentinel(form.emergencyContactMobile),
      emergencyContactRelation: sentinel(form.emergencyContactRelation),
      emergencyContactAddress:  sentinel(form.emergencyContactAddress),
      employmentType:   sentinel(form.employmentType),
      department:       sentinel(form.department),
      paymentMethod:    sentinel(form.paymentMethod),
      bankName:         sentinel(form.bankName),
      bankBranch:       sentinel(form.bankBranch),
      bankAccountNumber: sentinel(form.bankAccountNumber),
      socialSecurityNo: sentinel(form.socialSecurityNo),
      eobiNo:           sentinel(form.eobiNo),
      taxNumber:        sentinel(form.taxNumber),
      activeTaxPayer:   sentinel(form.activeTaxPayer),
      joiningDate:      form.joiningDate || null,
    };

    try {
      if (editingId) {
        await updateStaff.mutateAsync({ staffId: editingId, data: payload });
        toast({ title: "Staff updated successfully." });
      } else {
        await createStaff.mutateAsync({ data: payload });
        toast({ title: "Staff added successfully." });
      }
      await queryClient.refetchQueries({ queryKey: getListStaffQueryKey() });
      setFormOpen(false);
    } catch (err: any) {
      const msg = err?.data?.error ?? err?.message ?? "Save failed. Please try again.";
      toast({ title: msg, variant: "destructive" });
    }
  }

  /* ── status change inline ── */
  async function handleStatusChange(staffId: string, newStatus: string) {
    await updateStaff.mutateAsync({
      staffId,
      data: { status: newStatus } as Parameters<typeof updateStaff.mutateAsync>[0]["data"],
    });
    await queryClient.invalidateQueries({ queryKey: getListStaffQueryKey() });
  }

  /* ── bulk status change ── */
  async function bulkChangeStatus(newStatus: string, label: string) {
    const ids = Array.from(selected);
    await Promise.allSettled(ids.map(id =>
      updateStaff.mutateAsync({ staffId: id, data: { status: newStatus } as any })
    ));
    await queryClient.invalidateQueries({ queryKey: getListStaffQueryKey() });
    setSelected(new Set());
    toast({ title: `${ids.length} staff member${ids.length !== 1 ? "s" : ""} marked as ${label}.` });
  }

  /* ── bulk delete ── */
  async function handleBulkDelete() {
    setBulkDeleting(true);
    const ids = Array.from(selected);
    let failed = 0;
    await Promise.allSettled(ids.map(async id => {
      const res = await deleteStaff.mutateAsync({ staffId: id }).catch(() => { failed++; });
      return res;
    }));
    await queryClient.invalidateQueries({ queryKey: getListStaffQueryKey() });
    setBulkDeleting(false);
    setBulkDeleteConfirm(false);
    setSelected(new Set());
    if (failed === 0) toast({ title: `${ids.length} staff member${ids.length !== 1 ? "s" : ""} deleted.` });
    else toast({ title: `${ids.length - failed} deleted, ${failed} failed.`, variant: "destructive" });
  }

  /* ── export selected CSV ── */
  function exportStaffCsv() {
    const rows = activeStaff.filter(s => selected.has(s.id));
    const lines = [
      ["Name", "Employee ID", "Designation", "WhatsApp", "Status"],
      ...rows.map(s => [
        `${s.firstName} ${s.lastName}`,
        s.employeeId ?? "",
        s.designation ?? s.title ?? "",
        s.whatsappNumber ?? s.mobileNumber ?? s.phone ?? "",
        s.status ?? "active",
      ]),
    ];
    const csv = lines.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `staff_export_${Date.now()}.csv`;
    a.click();
    toast({ title: `${rows.length} staff records exported.` });
  }

  /* ── select all toggle ── */
  function toggleSelectAll() {
    if (selected.size === activeStaff.length && activeStaff.length > 0) {
      setSelected(new Set());
    } else {
      setSelected(new Set(activeStaff.map(s => s.id)));
    }
  }

  /* ── toggle single ── */
  function toggleSelect(id: string) {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  /* ── delete ── */
  async function handleDelete() {
    if (!deleteId) return;
    await deleteStaff.mutateAsync({ staffId: deleteId });
    await queryClient.invalidateQueries({ queryKey: getListStaffQueryKey() });
    setDeleteId(null);
  }

  return (
    <>
      <div className="space-y-4">
        {/* Top Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <Button onClick={openAdd} className="bg-red-500 hover:bg-red-600 text-white font-semibold gap-2">
            <UserPlus size={16} /> Add New Staff
          </Button>
          <Button onClick={() => setImportOpen(true)} className="bg-blue-500 hover:bg-blue-600 text-white font-semibold gap-2">
            <Upload size={16} /> Import Data
          </Button>
          <Button className="bg-green-500 hover:bg-green-600 text-white font-semibold gap-2">
            <MessageSquare size={16} /> Send SMS
          </Button>
        </div>

        {/* Search Panel */}
        <div className="bg-white dark:bg-gray-800 border rounded-lg p-4 space-y-3">
          <div className="flex items-center gap-3 flex-wrap">
            <Select value={filterDesignation} onValueChange={setFilterDesignation}>
              <SelectTrigger className="w-52 bg-white dark:bg-gray-800">
                <SelectValue placeholder="Select an option" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Designations</SelectItem>
                {distinctDesignations.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
              </SelectContent>
            </Select>

            <div className="flex-1 min-w-[220px] relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-300" />
              <Input placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 bg-white dark:bg-gray-800" />
            </div>

            <Button className="bg-green-500 hover:bg-green-600 text-white gap-2">
              <Search size={15} /> Search
            </Button>
            <Button variant="outline" onClick={() => setAdvSearchOpen((p) => !p)} className="border-teal-500 text-teal-600 hover:bg-teal-50 gap-2">
              <SlidersHorizontal size={15} /> Advance Search
            </Button>
          </div>

          {advSearchOpen && (
            <div className="border-t pt-3 mt-2 flex items-end gap-4">
              <div>
                <label className="text-xs font-medium text-gray-600 dark:text-gray-300 dark:text-gray-300 mb-1 block">Role</label>
                <Select value={advRole} onValueChange={setAdvRole}>
                  <SelectTrigger className="bg-white dark:bg-gray-800 w-40">
                    <SelectValue placeholder="All Roles" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Roles</SelectItem>
                    <SelectItem value="school_admin">Admin</SelectItem>
                    <SelectItem value="teacher">Teacher</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button variant="outline" size="sm" onClick={() => setAdvRole("all")} className="text-gray-500 dark:text-gray-300 dark:text-gray-300">
                Reset Filters
              </Button>
            </div>
          )}

          <p className="text-sm text-gray-600 dark:text-gray-300 dark:text-gray-300">
            There are <span className="text-red-500 font-semibold">{activeStaff.length}</span> staff members registered in the staff data bank
          </p>
        </div>

        {/* Bulk action bar */}
        {selected.size > 0 && (
          <div className="flex items-center gap-2 flex-wrap bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-lg px-4 py-2.5">
            <span className="text-sm font-semibold text-blue-800 dark:text-blue-300 mr-1">
              {selected.size} staff selected
            </span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="outline" className="border-amber-400 text-amber-700 hover:bg-amber-50 gap-1 h-7 text-xs">
                  <UserX size={12} /> Change Status <ChevronDown size={11} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-40">
                {[
                  { value: "disabled",    label: "Disable",     color: "#f97316" },
                  { value: "retired",     label: "Retire",      color: "#14b8a6" },
                  { value: "left",        label: "Mark Left",   color: "#ec4899" },
                  { value: "transferred", label: "Transfer",    color: "#3b82f6" },
                  { value: "expelled",    label: "Expel",       color: "#ef4444" },
                ].map(opt => (
                  <DropdownMenuItem key={opt.value} className="gap-2 cursor-pointer"
                    onClick={() => bulkChangeStatus(opt.value, opt.label)}>
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: opt.color }} />
                    {opt.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Button size="sm" variant="outline" className="border-green-400 text-green-700 hover:bg-green-50 gap-1 h-7 text-xs"
              onClick={exportStaffCsv}>
              <Download size={12} /> Export CSV
            </Button>
            <Button size="sm" variant="outline" className="border-red-400 text-red-600 hover:bg-red-50 gap-1 h-7 text-xs"
              onClick={() => setBulkDeleteConfirm(true)}>
              <Trash2 size={12} /> Delete Selected
            </Button>
            <Button size="sm" variant="ghost" className="text-muted-foreground h-7 text-xs ml-auto gap-1"
              onClick={() => setSelected(new Set())}>
              <X size={12} /> Clear
            </Button>
          </div>
        )}

        {/* Table */}
        {isLoading ? (
          <Skeleton className="h-64 rounded-lg" />
        ) : (
          <div className="rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#1e2a4a] text-white">
                  <th className="w-10 px-3 py-3 text-left">
                    <input type="checkbox" className="rounded"
                      checked={activeStaff.length > 0 && selected.size === activeStaff.length}
                      onChange={toggleSelectAll} />
                  </th>
                  <th className="px-3 py-3 text-left font-semibold">Sr.</th>
                  <th className="px-3 py-3 text-left font-semibold">Name</th>
                  <th className="px-3 py-3 text-left font-semibold">Comp.</th>
                  <th className="px-3 py-3 text-left font-semibold">Designation</th>
                  <th className="px-3 py-3 text-left font-semibold">WhatsApp</th>
                  <th className="px-3 py-3 text-left font-semibold">Status</th>
                  <th className="px-3 py-3 text-left font-semibold">Options</th>
                </tr>
              </thead>
              <tbody>
                {activeStaff.map((member, idx) => {
                  const displayLastName = member.lastName && member.lastName !== member.firstName ? member.lastName : "";
                  const initials = `${member.firstName[0] ?? ""}${displayLastName[0] ?? member.firstName[1] ?? ""}`.toUpperCase();
                  const currentStatus = member.status ?? "active";
                  const phone = member.whatsappNumber ?? member.mobileNumber ?? member.phone;
                  return (
                    <tr key={member.id} className={`${idx % 2 === 0 ? "bg-white dark:bg-gray-800" : "bg-gray-50 dark:bg-gray-700/50"} ${selected.has(member.id) ? "ring-1 ring-inset ring-blue-300 bg-blue-50/40 dark:bg-blue-900/10" : ""}`}>
                      <td className="px-3 py-2.5"><input type="checkbox" className="rounded" checked={selected.has(member.id)} onChange={() => toggleSelect(member.id)} /></td>
                      <td className="px-3 py-2.5 text-gray-600 dark:text-gray-300 dark:text-gray-300">{idx + 1}</td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          {member.photoUrl ? (
                            <img src={member.photoUrl} alt={member.firstName} className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-semibold text-xs flex-shrink-0">
                              {initials}
                            </div>
                          )}
                          <span
                            onClick={() => setLocation(`/staff/profile/${member.id}`)}
                            className="text-blue-600 hover:underline cursor-pointer font-medium"
                          >
                            {member.firstName}{displayLastName ? ` ${displayLastName}` : ""}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-gray-700 dark:text-gray-300">{member.employeeId ?? "-"}</td>
                      <td className="px-3 py-2.5 text-gray-700 dark:text-gray-300">{member.designation ?? member.title ?? "-"}</td>
                      <td className="px-3 py-2.5">
                        {phone ? (
                          <a
                            href={`https://wa.me/${phone.replace(/\D/g, "")}`}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-1.5 text-green-600 hover:text-green-700"
                          >
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-green-100">
                              <WhatsAppIcon size={13} />
                            </span>
                            <span className="text-gray-700 dark:text-gray-300 text-xs">{phone}</span>
                          </a>
                        ) : (
                          <span className="text-gray-400 dark:text-gray-300">-</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button className="flex items-center gap-1 bg-green-500 hover:bg-green-600 text-white text-xs font-semibold px-2.5 py-1 rounded transition-colors">
                              {currentStatus.toUpperCase()} <ChevronDown size={12} />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="start" className="w-36">
                            {STATUS_OPTIONS.filter((s) => s.value !== "active").map((opt) => (
                              <DropdownMenuItem key={opt.value} onClick={() => handleStatusChange(member.id, opt.value)} className="gap-2 cursor-pointer">
                                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: opt.color }} />
                                {opt.label}
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-1">
                          <button
                            title="Login Details"
                            onClick={() => openLoginDialog(member)}
                            className="h-7 w-7 flex items-center justify-center rounded-lg bg-indigo-100 text-indigo-600 hover:bg-indigo-200 transition-all"
                          >
                            <KeyRound size={13} />
                          </button>
                          <button
                            title="Send Email"
                            className="h-7 w-7 flex items-center justify-center rounded-lg bg-sky-100 text-sky-600 hover:bg-sky-200 transition-all"
                          >
                            <Mail size={13} />
                          </button>
                          <button
                            title="Edit"
                            onClick={() => openEdit(member)}
                            className="h-7 w-7 flex items-center justify-center rounded-lg bg-amber-100 text-amber-600 hover:bg-amber-200 transition-all"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            title="Delete"
                            onClick={() => setDeleteId(member.id)}
                            className="h-7 w-7 flex items-center justify-center rounded-lg bg-red-100 text-red-500 hover:bg-red-200 transition-all"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {activeStaff.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center text-gray-400 dark:text-gray-300">
                      No active staff members found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Full-page Add / Edit Form */}
      {formOpen && (
        <AddStaffForm
          initialData={formInit}
          isEditing={!!editingId}
          onClose={() => setFormOpen(false)}
          onSubmit={handleSubmit}
          isSubmitting={createStaff.isPending || updateStaff.isPending}
          onRegenerateId={generateEmployeeId}
        />
      )}

      {/* Login Credentials Dialog */}
      <Dialog open={!!loginStaff} onOpenChange={(o) => !o && setLoginStaff(null)}>
        <DialogContent className="sm:max-w-sm p-0 overflow-hidden">
          <DialogHeader className="bg-indigo-600 px-6 py-4">
            <DialogTitle className="text-white font-semibold flex items-center gap-2">
              <KeyRound size={16} /> Login Details
            </DialogTitle>
          </DialogHeader>
          <div className="p-6 space-y-4">
            <p className="text-sm text-gray-500 dark:text-gray-300 dark:text-gray-300">Staff: <span className="font-semibold text-gray-800 dark:text-gray-200">{loginStaff?.name}</span></p>
            {loginLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-10 rounded-lg" />
                <Skeleton className="h-10 rounded-lg" />
              </div>
            ) : loginCreds ? (
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-gray-500 dark:text-gray-300 dark:text-gray-300 mb-1 block">Username</label>
                  <div className="flex items-center gap-2">
                    <Input value={loginCreds.username} readOnly className="bg-gray-50 dark:bg-gray-700/50 font-mono text-sm" />
                    <button
                      onClick={() => copyText(loginCreds.username, "Username")}
                      className="h-9 w-9 flex items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 text-gray-600 dark:text-gray-300 dark:text-gray-300 transition-all flex-shrink-0"
                    >
                      <Copy size={14} />
                    </button>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 dark:text-gray-300 dark:text-gray-300 mb-1 block">Password</label>
                  <div className="flex items-center gap-2">
                    <Input value={loginCreds.password} readOnly className="bg-gray-50 dark:bg-gray-700/50 font-mono text-sm" />
                    <button
                      onClick={() => copyText(loginCreds.password, "Password")}
                      className="h-9 w-9 flex items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 text-gray-600 dark:text-gray-300 dark:text-gray-300 transition-all flex-shrink-0"
                    >
                      <Copy size={14} />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-gray-400 dark:text-gray-300">Default password is <code className="bg-gray-100 dark:bg-gray-700 px-1 rounded">teacher123</code>. Regenerate to set a new random password.</p>
              </div>
            ) : null}
            <div className="flex justify-between items-center pt-1">
              <Button variant="outline" size="sm" onClick={regenerateLogin} disabled={loginLoading} className="gap-2 text-indigo-600 border-indigo-200 hover:bg-indigo-50">
                <RefreshCw size={13} /> Regenerate
              </Button>
              <Button size="sm" onClick={() => setLoginStaff(null)} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                Done
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Bulk Delete Confirm */}
      <AlertDialog open={bulkDeleteConfirm} onOpenChange={setBulkDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {selected.size} staff member{selected.size !== 1 ? "s" : ""}?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the selected staff records. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={bulkDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleBulkDelete} disabled={bulkDeleting}
              className="bg-red-500 hover:bg-red-600 text-white">
              {bulkDeleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <DialogContent className="sm:max-w-sm p-0 overflow-hidden">
          <DialogHeader className="bg-red-500 px-6 py-4">
            <DialogTitle className="text-white font-semibold">Confirm Delete</DialogTitle>
          </DialogHeader>
          <div className="p-6 space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-300 dark:text-gray-300">
              Are you sure you want to delete this staff member? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
              <Button onClick={handleDelete} disabled={deleteStaff.isPending} className="bg-red-500 hover:bg-red-600 text-white">
                Delete
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <ImportStaffDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: getListStaffQueryKey() })}
      />
    </>
  );
}
