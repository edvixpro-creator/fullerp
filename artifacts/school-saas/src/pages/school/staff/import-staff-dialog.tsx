import { useRef, useState } from "react";
import * as XLSX from "xlsx";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Download, Upload, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";

const COLUMNS = [
  { key: "employeeName",  label: "Employee Name",  required: true  },
  { key: "email",         label: "Email",          required: false },
  { key: "phone",         label: "Phone",          required: false },
  { key: "designation",   label: "Designation",    required: false },
  { key: "department",    label: "Department",     required: false },
  { key: "employeeId",    label: "Employee ID",    required: false },
  { key: "role",          label: "Role (teacher/school_admin)", required: false },
  { key: "salary",        label: "Salary",         required: false },
  { key: "gender",        label: "Gender",         required: false },
  { key: "cnicNumber",    label: "CNIC Number",    required: false },
  { key: "qualification", label: "Qualification",  required: false },
] as const;

type RowData = Record<string, string>;

function downloadTemplate() {
  const headers = COLUMNS.map(c => c.label);
  const sample = [
    ["Ali Ahmed", "ali@school.edu", "03001234567", "Teacher", "Science", "EMP001", "teacher", "50000", "Male", "42101-1234567-1", "B.Sc"],
    ["Fatima Khan", "fatima@school.edu", "03111234567", "Principal", "Admin", "EMP002", "school_admin", "80000", "Female", "42101-7654321-2", "M.Ed"],
  ];

  const ws = XLSX.utils.aoa_to_sheet([headers, ...sample]);

  // Column widths
  ws["!cols"] = [
    { wch: 22 }, { wch: 28 }, { wch: 16 }, { wch: 16 }, { wch: 16 },
    { wch: 14 }, { wch: 20 }, { wch: 10 }, { wch: 10 }, { wch: 20 }, { wch: 16 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Staff Import");
  XLSX.writeFile(wb, "staff-import-template.xlsx");
}

function parseFile(file: File): Promise<RowData[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const data = ev.target?.result;
        const wb   = XLSX.read(data, { type: "binary" });
        const ws   = wb.Sheets[wb.SheetNames[0]];
        const raw: string[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" }) as string[][];
        if (raw.length < 2) { resolve([]); return; }

        const headers = (raw[0] as string[]).map(h => String(h).trim());
        // Map display labels → keys
        const labelToKey: Record<string, string> = {};
        COLUMNS.forEach(c => {
          labelToKey[c.label.toLowerCase()] = c.key;
          labelToKey[c.key.toLowerCase()]   = c.key;
        });

        const rows: RowData[] = raw.slice(1).filter(r => r.some(v => String(v).trim())).map(vals => {
          const row: RowData = {};
          headers.forEach((h, i) => {
            const key = labelToKey[h.toLowerCase()] ?? h;
            row[key]  = String(vals[i] ?? "").trim();
          });
          return row;
        });
        resolve(rows);
      } catch (e) { reject(e); }
    };
    reader.onerror = reject;
    reader.readAsBinaryString(file);
  });
}

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ImportStaffDialog({ open, onClose, onSuccess }: Props) {
  const { toast } = useToast();
  const fileRef   = useRef<HTMLInputElement>(null);

  const [rows, setRows]           = useState<RowData[]>([]);
  const [fileName, setFileName]   = useState("");
  const [importing, setImporting] = useState(false);
  const [result, setResult]       = useState<{ created: number; skipped: number; skippedDetails: { row: number; reason: string }[]; errors: { row: number; error: string }[] } | null>(null);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setResult(null);
    try {
      const parsed = await parseFile(file);
      setRows(parsed);
    } catch {
      toast({ title: "Could not read file", variant: "destructive" });
    }
  }

  async function handleImport() {
    if (!rows.length) return;
    setImporting(true);
    setResult(null);
    try {
      const res  = await fetch("/api/staff/bulk-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ rows }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error ?? "Import failed", variant: "destructive" });
        return;
      }
      setResult(data);
      if (data.created > 0) {
        toast({ title: `${data.created} staff imported successfully` });
        onSuccess();
      }
    } catch {
      toast({ title: "Import failed", variant: "destructive" });
    } finally {
      setImporting(false);
    }
  }

  function handleClose() {
    setRows([]); setFileName(""); setResult(null);
    if (fileRef.current) fileRef.current.value = "";
    onClose();
  }

  const preview      = rows.slice(0, 5);
  const previewCols  = COLUMNS.slice(0, 5);

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) handleClose(); }}>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Import Staff Data</DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4">
          {/* Step 1 */}
          <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-blue-900">Step 1 — Download Excel template</p>
              <p className="text-xs text-blue-600 mt-0.5">
                Fill in the template and re-upload. Required column: <strong>Employee Name</strong>.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={downloadTemplate}
              className="shrink-0 gap-1.5 border-blue-300 text-blue-700 hover:bg-blue-100">
              <Download size={14} /> Excel Template
            </Button>
          </div>

          {/* Step 2 */}
          <div>
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Step 2 — Upload your filled file</p>
            <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-lg p-6 cursor-pointer hover:border-blue-400 hover:bg-blue-50/40 transition-colors">
              <Upload size={22} className="text-gray-400 dark:text-gray-300" />
              <span className="text-sm text-gray-500 dark:text-gray-300 dark:text-gray-300">
                {fileName
                  ? <span className="font-medium text-gray-800 dark:text-gray-200">{fileName}</span>
                  : "Click to choose .xlsx or .csv"}
              </span>
              <span className="text-[11px] text-gray-400 dark:text-gray-300">Supports Excel (.xlsx) and CSV (.csv)</span>
              <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleFile} />
            </label>
          </div>

          {/* Preview */}
          {rows.length > 0 && (
            <div>
              <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Preview — {rows.length} row{rows.length !== 1 ? "s" : ""} detected
                {rows.length > 5 && <span className="font-normal text-gray-400 dark:text-gray-300"> (showing first 5)</span>}
              </p>
              <div className="overflow-x-auto border rounded-lg">
                <table className="text-xs w-full">
                  <thead className="bg-gray-50 dark:bg-gray-700/50">
                    <tr>
                      {previewCols.map(c => (
                        <th key={c.key} className="px-3 py-2 text-left font-semibold text-gray-600 dark:text-gray-300 dark:text-gray-300 whitespace-nowrap">
                          {c.label}
                          {c.required && <span className="text-red-400 ml-0.5">*</span>}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((row, i) => (
                      <tr key={i} className="border-t">
                        {previewCols.map(c => (
                          <td key={c.key} className="px-3 py-1.5 text-gray-700 dark:text-gray-300">
                            {row[c.key] || <span className="text-gray-300">—</span>}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Result */}
          {result && (
            <div className="space-y-2">
              {result.created > 0 && (
                <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 border border-green-100 rounded-lg px-4 py-2.5">
                  <CheckCircle2 size={16} />
                  {result.created} staff member{result.created !== 1 ? "s" : ""} imported successfully
                </div>
              )}
              {result.skipped > 0 && (
                <div className="bg-amber-50 border border-amber-100 rounded-lg px-4 py-3">
                  <p className="text-sm font-semibold text-amber-700 flex items-center gap-1.5 mb-1.5">
                    <AlertCircle size={14} /> {result.skipped} row{result.skipped !== 1 ? "s" : ""} skipped — already exist
                  </p>
                  <ul className="space-y-0.5 max-h-32 overflow-y-auto">
                    {result.skippedDetails.map((s, i) => (
                      <li key={i} className="text-xs text-amber-700">Row {s.row}: {s.reason}</li>
                    ))}
                  </ul>
                </div>
              )}
              {result.errors.length > 0 && (
                <div className="bg-red-50 border border-red-100 rounded-lg px-4 py-3">
                  <p className="text-sm font-semibold text-red-700 flex items-center gap-1.5 mb-1.5">
                    <AlertCircle size={14} /> {result.errors.length} row{result.errors.length !== 1 ? "s" : ""} failed
                  </p>
                  <ul className="space-y-0.5">
                    {result.errors.map((e, i) => (
                      <li key={i} className="text-xs text-red-600">Row {e.row}: {e.error}</li>
                    ))}
                  </ul>
                </div>
              )}
              {result.created === 0 && result.skipped === 0 && result.errors.length === 0 && (
                <div className="text-sm text-muted-foreground px-1">No rows were processed.</div>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={handleClose}>Close</Button>
          <Button
            onClick={handleImport}
            disabled={rows.length === 0 || importing}
            className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5"
          >
            {importing ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
            {importing ? "Importing…" : `Import ${rows.length > 0 ? rows.length + " Rows" : "Data"}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
