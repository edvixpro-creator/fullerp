import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BookOpen, Layers, FileText, CheckCircle2,
  TrendingUp, ChevronRight, Sparkles, Loader2,
} from "lucide-react";

interface Analytics {
  totalMaps: number;
  totalChapters: number;
  totalTopics: number;
  completedTopics: number;
  overallCompletion: number;
  totalLessonPlans: number;
  lessonPlansByStatus: Record<string, number>;
  mapsByStatus: Record<string, number>;
  subjectCompletion: { subjectId: string; subjectName: string; totalTopics: number; completedTopics: number; percentage: number }[];
}

interface LessonPlan {
  id: string; title: string; date: string; status: string;
  className: string; subjectName: string; teacherName: string;
}

const LP_STATUS: Record<string, { label: string; className: string }> = {
  draft:     { label: "Draft",     className: "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300" },
  submitted: { label: "Submitted", className: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300" },
  approved:  { label: "Approved",  className: "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300" },
  rejected:  { label: "Rejected",  className: "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300" },
};

export default function CurriculumOverview({ onNavigate }: { onNavigate: (s: string) => void }) {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [pendingPlans, setPendingPlans] = useState<LessonPlan[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = () => {
    setLoading(true);
    Promise.all([
      fetch("/api/curriculum/analytics").then(r => r.json()),
      fetch("/api/curriculum/lesson-plans?status=submitted").then(r => r.json()),
    ]).then(([a, lp]) => {
      setAnalytics(a);
      setPendingPlans(Array.isArray(lp) ? lp.slice(0, 5) : []);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { loadData(); }, []);


  if (loading) return (
    <div className="p-6 space-y-4">
      {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-xl" />)}
    </div>
  );

  const a = analytics!;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Curriculum Overview</h2>
          <p className="text-sm text-gray-500 dark:text-gray-300 mt-0.5">Academic year at a glance</p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-0 shadow-sm dark:shadow-gray-900/20 bg-indigo-50 dark:bg-indigo-900/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-indigo-600 flex items-center justify-center">
                <Layers size={18} className="text-white" />
              </div>
              <div>
                <p className="text-xs text-indigo-700 dark:text-indigo-300 font-medium">Curriculum Maps</p>
                <p className="text-2xl font-bold text-indigo-900 dark:text-indigo-200">{a.totalMaps}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm dark:shadow-gray-900/20 bg-emerald-50 dark:bg-emerald-900/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-600 flex items-center justify-center">
                <CheckCircle2 size={18} className="text-white" />
              </div>
              <div>
                <p className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">Topics Completed</p>
                <p className="text-2xl font-bold text-emerald-900 dark:text-emerald-200">{a.completedTopics}<span className="text-sm font-normal text-emerald-700 dark:text-emerald-300">/{a.totalTopics}</span></p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm dark:shadow-gray-900/20 bg-amber-50 dark:bg-amber-900/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-600 flex items-center justify-center">
                <FileText size={18} className="text-white" />
              </div>
              <div>
                <p className="text-xs text-amber-700 dark:text-amber-300 font-medium">Lesson Plans</p>
                <p className="text-2xl font-bold text-amber-900 dark:text-amber-200">{a.totalLessonPlans}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm dark:shadow-gray-900/20 bg-purple-50 dark:bg-purple-900/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-600 flex items-center justify-center">
                <TrendingUp size={18} className="text-white" />
              </div>
              <div>
                <p className="text-xs text-purple-700 dark:text-purple-300 font-medium">Overall Completion</p>
                <p className="text-2xl font-bold text-purple-900 dark:text-purple-200">{a.overallCompletion}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Overall progress bar */}
      <Card className="border-0 shadow-sm dark:shadow-gray-900/20">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Syllabus Completion Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-1">
            <Progress value={a.overallCompletion} className="h-3" />
            <p className="text-xs text-gray-500 dark:text-gray-300">{a.completedTopics} of {a.totalTopics} topics covered across all classes</p>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Per-subject completion */}
        <Card className="border-0 shadow-sm dark:shadow-gray-900/20">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold">Subject-wise Progress</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => onNavigate("tracker")} className="text-xs text-indigo-600 h-7">
                View All <ChevronRight size={12} className="ml-1" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {(a.subjectCompletion ?? []).length === 0 && <p className="text-xs text-gray-400 dark:text-gray-300 text-center py-4">No curriculum data yet</p>}
            {(a.subjectCompletion ?? []).map(s => (
              <div key={s.subjectId}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300">{s.subjectName}</span>
                  <span className="text-xs text-gray-500 dark:text-gray-300">{s.percentage}%</span>
                </div>
                <Progress value={s.percentage} className="h-1.5" />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Pending lesson plan approvals */}
        <Card className="border-0 shadow-sm dark:shadow-gray-900/20">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                Pending Approvals
                {(a.lessonPlansByStatus.submitted || 0) > 0 && (
                  <Badge className="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs px-1.5 py-0 h-4">
                    {a.lessonPlansByStatus.submitted}
                  </Badge>
                )}
              </CardTitle>
              <Button variant="ghost" size="sm" onClick={() => onNavigate("lesson-plans")} className="text-xs text-indigo-600 h-7">
                Review <ChevronRight size={12} className="ml-1" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {pendingPlans.length === 0 && (
              <div className="text-center py-6">
                <CheckCircle2 size={32} className="text-green-400 mx-auto mb-2" />
                <p className="text-xs text-gray-400 dark:text-gray-300">All caught up!</p>
              </div>
            )}
            <div className="space-y-2">
              {pendingPlans.map(lp => (
                <div key={lp.id} className="flex items-center justify-between p-2 rounded-lg bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors cursor-pointer" onClick={() => onNavigate("lesson-plans")}>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate">{lp.title}</p>
                    <p className="text-[10px] text-gray-500 dark:text-gray-300">{lp.className} · {lp.subjectName}</p>
                  </div>
                  <Badge className={`text-[10px] ml-2 ${LP_STATUS[lp.status]?.className || ""}`}>
                    {LP_STATUS[lp.status]?.label || lp.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Map status summary */}
      <Card className="border-0 shadow-sm dark:shadow-gray-900/20">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Curriculum Map Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 flex-wrap">
            {Object.entries(a.mapsByStatus).map(([status, count]) => (
              <div key={status} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-700/50">
                <div className={`w-2 h-2 rounded-full ${
                  status === "active" ? "bg-green-500" :
                  status === "draft"  ? "bg-gray-400" : "bg-red-400"
                }`} />
                <span className="text-xs font-medium capitalize text-gray-700 dark:text-gray-300">{status}</span>
                <span className="text-xs text-gray-500 dark:text-gray-300 font-bold">{count}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
