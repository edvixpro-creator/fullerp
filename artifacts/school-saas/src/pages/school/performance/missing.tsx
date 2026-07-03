import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useListClasses } from "@workspace/api-client-react";

interface Test { id: string; name: string; date: string | null; className: string | null; }
interface MissingStudent { studentId: string; studentName: string; admissionNo: string | null; classId: string | null; }

export default function MissingPage() {
  const [selectedTestId, setSelectedTestId] = useState("");
  const { data: classes = [] } = useListClasses();

  const { data: tests = [] } = useQuery<Test[]>({
    queryKey: ["performance-tests"],
    queryFn: () => fetch("/api/performance-tests").then(r => r.json()),
  });

  const { data: missing = [], isLoading } = useQuery<MissingStudent[]>({
    queryKey: ["performance-missing", selectedTestId],
    queryFn: () => fetch(`/api/performance-missing?testId=${selectedTestId}`).then(r => r.json()),
    enabled: !!selectedTestId,
  });

  const classMap = new Map((classes as any[]).map(c => [c.id, c.name]));
  const selectedTest = tests.find(t => t.id === selectedTestId);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Missing Tests</h2>
        <p className="text-sm text-muted-foreground">Students who have not had marks recorded for a specific test</p>
      </div>

      <div className="w-72">
        <Select value={selectedTestId} onValueChange={setSelectedTestId}>
          <SelectTrigger className="h-9 text-sm">
            <SelectValue placeholder="Select a test…" />
          </SelectTrigger>
          <SelectContent>
            {tests.map(t => (
              <SelectItem key={t.id} value={t.id} className="text-sm">
                {t.name}{t.className ? ` · ${t.className}` : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {!selectedTestId ? (
        <div className="text-center py-16 bg-white dark:bg-gray-800 border border-dashed rounded-xl text-muted-foreground text-sm">
          <AlertCircle size={32} className="mx-auto text-gray-300 mb-2" />
          Select a test to see students with missing marks
        </div>
      ) : isLoading ? (
        <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-12 bg-gray-100 dark:bg-gray-700 rounded-xl animate-pulse" />)}</div>
      ) : missing.length === 0 ? (
        <div className="text-center py-16 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl">
          <div className="w-12 h-12 bg-green-100 dark:bg-green-900/40 rounded-full flex items-center justify-center mx-auto mb-3">
            <AlertCircle size={24} className="text-green-500 dark:text-green-400" />
          </div>
          <p className="text-sm font-semibold text-green-700 dark:text-green-300">All students have marks recorded!</p>
          <p className="text-xs text-green-600 dark:text-green-400 mt-1">No missing entries for "{selectedTest?.name}"</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
          <div className="flex items-center gap-3 px-4 py-3 border-b dark:border-gray-700 border-gray-100 dark:border-gray-700 bg-amber-50 dark:bg-amber-900/20">
            <AlertCircle size={16} className="text-amber-500 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-amber-800 dark:text-amber-200">{missing.length} student{missing.length !== 1 ? "s" : ""} missing marks</p>
              <p className="text-xs text-amber-600 dark:text-amber-400">for "{selectedTest?.name}"</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700/50 border-b dark:border-gray-700 border-gray-100 dark:border-gray-700">
                <tr>
                  <th className="text-left px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300">#</th>
                  <th className="text-left px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300">Student</th>
                  <th className="text-left px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300">Admission No</th>
                  <th className="text-left px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300">Class</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {missing.map((s, idx) => (
                  <tr key={s.studentId} className="hover:bg-gray-50 dark:hover:bg-gray-700/40 dark:bg-gray-700/50">
                    <td className="px-4 py-2.5 text-xs text-gray-400 dark:text-gray-300">{idx + 1}</td>
                    <td className="px-4 py-2.5 font-medium text-gray-800 dark:text-gray-200">{s.studentName}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-500 dark:text-gray-300">{s.admissionNo ?? "—"}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-600 dark:text-gray-300">{classMap.get(s.classId ?? "") ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
