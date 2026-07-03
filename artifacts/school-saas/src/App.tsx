import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Switch, Route, useLocation, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ClerkProvider, SignIn, SignUp, useClerk, useAuth } from "@clerk/react";
import { Users, Loader2 } from "lucide-react";
import { ThemeProvider } from "@/contexts/theme-context";
import { ModuleVisibilityProvider } from "@/contexts/module-visibility-context";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { shadcn } from "@clerk/themes";
import NotFound from "@/pages/not-found";

import Layout from "@/components/layout";
import { SessionProvider } from "@/contexts/session-context";
import { PoPreviewProvider } from "@/contexts/po-preview-context";

// ── Lazy-loaded pages ── (split into separate chunks, loaded on demand)
const PortalRouter              = lazy(() => import("@/pages/portal"));
const StaffLoginPage            = lazy(() => import("@/pages/staff-login"));

// Platform-owner
const SchoolsPage               = lazy(() => import("@/pages/admin/schools"));
const PlansPage                 = lazy(() => import("@/pages/admin/plans"));
const BillingPage               = lazy(() => import("@/pages/admin/billing"));
const SubscriptionManagementPage = lazy(() => import("@/pages/admin/subscriptions"));
const SchoolModulesPage         = lazy(() => import("@/pages/admin/school-modules"));
const CMSPage                   = lazy(() => import("@/pages/admin/cms"));
const CampusGroupsPage          = lazy(() => import("@/pages/admin/campus-groups"));
const UpdatesPage               = lazy(() => import("@/pages/admin/updates"));
const AffiliatesPage            = lazy(() => import("@/pages/affiliates/index"));
const AffiliateRegisterPage     = lazy(() => import("@/pages/affiliates/register"));

// School admin - core
const SchoolAdminDashboard      = lazy(() => import("@/pages/school/dashboard"));
const StudentsPage              = lazy(() => import("@/pages/school/students"));
const StaffPage                 = lazy(() => import("@/pages/school/staff"));
const GuardiansPage             = lazy(() => import("@/pages/school/guardians"));
const ClassesPage               = lazy(() => import("@/pages/school/classes"));
const SectionsPage              = lazy(() => import("@/pages/school/sections"));
const SubjectsPage              = lazy(() => import("@/pages/school/subjects"));
const TermsPage                 = lazy(() => import("@/pages/school/terms"));
const PromotionPage             = lazy(() => import("@/pages/school/promotion"));
const AnnouncementsPage         = lazy(() => import("@/pages/school/announcements"));
const MessagesPage              = lazy(() => import("@/pages/school/messages"));
const SubscriptionPage          = lazy(() => import("@/pages/school/subscription"));

// Students sub
const StudentDashboardPage      = lazy(() => import("@/pages/school/students/student-dashboard"));
const ActiveStudentsPage        = lazy(() => import("@/pages/school/students/active"));
const StudentProfilePage        = lazy(() => import("@/pages/school/students/profile"));
const StudentFeeLedger          = lazy(() => import("@/pages/school/students/fee-ledger"));
const FamilyListPage            = lazy(() => import("@/pages/school/students/families"));
const AdmissionRegisterPage     = lazy(() => import("@/pages/school/students/admissions"));
const AdmissionFormPage         = lazy(() => import("@/pages/school/students/admission-form"));
const WithdrawalRegisterPage    = lazy(() => import("@/pages/school/students/withdrawals"));
const OldStudentsPage           = lazy(() => import("@/pages/school/students/old"));
const ExtraCoachingPage         = lazy(() => import("@/pages/school/students/extra-coaching"));
const StudentReportsPage        = lazy(() => import("@/pages/school/students/reports"));
const StudentCertificatesPage   = lazy(() => import("@/pages/school/students/certificates"));
const StudentCardsPage          = lazy(() => import("@/pages/school/students/cards"));

// Staff sub
const HRSettingSectionPage      = lazy(() => import("@/pages/school/hr-settings"));
const ActiveStaffPage           = lazy(() => import("@/pages/school/staff/active"));
const OldStaffPage              = lazy(() => import("@/pages/school/staff/old"));
const StaffProfilePage          = lazy(() => import("@/pages/school/staff/profile"));
const JobPostingsPage           = lazy(() => import("@/pages/school/staff/recruitment/jobs"));
const ApplicationsPage          = lazy(() => import("@/pages/school/staff/recruitment/applications"));
const InterviewsPage            = lazy(() => import("@/pages/school/staff/recruitment/interviews"));
const HRDashboardPage           = lazy(() => import("@/pages/school/staff/hr-dashboard"));
const StaffReportsPage          = lazy(() => import("@/pages/school/staff/reports"));
const StaffAssessmentsPage      = lazy(() => import("@/pages/school/staff/assessments"));
const StaffCertificatesPage     = lazy(() => import("@/pages/school/staff/certificates"));
const StaffCardsPage            = lazy(() => import("@/pages/school/staff/cards"));

// Attendance
const AttendancePage            = lazy(() => import("@/pages/school/attendance"));
const AttStaffPage              = lazy(() => import("@/pages/school/attendance/staff"));
const AttStudentPage            = lazy(() => import("@/pages/school/attendance/student"));
const AttLeaveStaffPage         = lazy(() => import("@/pages/school/attendance/leave-staff"));
const AttLeaveStudentPage       = lazy(() => import("@/pages/school/attendance/leave-student"));
const AttReportsPage            = lazy(() => import("@/pages/school/attendance/reports"));
const AttSettingsPage           = lazy(() => import("@/pages/school/attendance/settings"));

// Academics
const ExamsPage                 = lazy(() => import("@/pages/school/exams"));
const MontessoriPage            = lazy(() => import("@/pages/school/montessori"));
const GradesPage                = lazy(() => import("@/pages/school/grades"));
const ReportCardsPage           = lazy(() => import("@/pages/school/report-cards"));
const TimetablePage             = lazy(() => import("@/pages/school/timetable"));
const DateSheetPage             = lazy(() => import("@/pages/school/date-sheet"));
const PerformanceTestsPage      = lazy(() => import("@/pages/school/performance-tests"));
const CurriculumPage            = lazy(() => import("@/pages/school/curriculum"));
const PTMPage                   = lazy(() => import("@/pages/school/ptm"));
const CircularsPage             = lazy(() => import("@/pages/school/circulars"));

// Fees
const FeesPage                  = lazy(() => import("@/pages/school/fees"));
const FeeHeadsPage              = lazy(() => import("@/pages/school/fees/fee-heads"));
const FeeStructuresPage         = lazy(() => import("@/pages/school/fees/structures"));
const FeePlansPage              = lazy(() => import("@/pages/school/fees/plans"));
const StudentFeeProfilesPage    = lazy(() => import("@/pages/school/fees/student-profiles"));
const FeeFeeLedgerPage          = lazy(() => import("@/pages/school/fees/fee-ledger"));
const FeeGenerationPage         = lazy(() => import("@/pages/school/fees/generate"));
const ChallanPage               = lazy(() => import("@/pages/school/fees/challan"));
const ChallanSettingsPage       = lazy(() => import("@/pages/school/fees/challan-settings"));
const FeeReceiptsPage           = lazy(() => import("@/pages/school/fees/receipts"));
const OnlinePaymentsPage        = lazy(() => import("@/pages/school/fees/online-payments"));
const ConcessionsPage           = lazy(() => import("@/pages/school/fees/concessions"));
const FineManagementPage        = lazy(() => import("@/pages/school/fees/fines"));
const DefaultersPage            = lazy(() => import("@/pages/school/fees/defaulters"));
const FeeAdvancePage            = lazy(() => import("@/pages/school/fees/advance"));
const FeeRefundsPage            = lazy(() => import("@/pages/school/fees/refunds"));
const CollectionReportsPage     = lazy(() => import("@/pages/school/fees/collection-reports"));
const FeeOutstandingPage        = lazy(() => import("@/pages/school/fees/outstanding"));
const NotificationsPage         = lazy(() => import("@/pages/school/fees/notifications"));
const AIRemindersPage           = lazy(() => import("@/pages/school/fees/ai-reminders"));
const AIFollowupPage            = lazy(() => import("@/pages/school/fees/ai-followup"));
const FeeAuditPage              = lazy(() => import("@/pages/school/fees/audit"));
const SecurityDepositsPage      = lazy(() => import("@/pages/school/fees/security-deposits"));
const FamilyFeePage             = lazy(() => import("@/pages/school/fees/family"));

// Finance / HR modules
const PayrollPage               = lazy(() => import("@/pages/school/payroll"));
const AccountingPage            = lazy(() => import("@/pages/school/accounting"));

// Other modules
const CalendarPage              = lazy(() => import("@/pages/school/calendar"));
const ChatPage                  = lazy(() => import("@/pages/school/chat"));
const FrontDeskPage             = lazy(() => import("@/pages/school/front-desk"));
const TransportPage             = lazy(() => import("@/pages/school/transport"));
const CompliancePage            = lazy(() => import("@/pages/school/compliance"));
const MultiCampusPage           = lazy(() => import("@/pages/school/multi-campus"));
const BranchRoyaltiesPage       = lazy(() => import("@/pages/school/branch-royalties"));

// Settings
const SessionsPage              = lazy(() => import("@/pages/school/settings/sessions"));
const UserManagementPage        = lazy(() => import("@/pages/school/user-management"));
const CampusSettingPage         = lazy(() => import("@/pages/school/campus-setting"));
const ModuleManagerPage         = lazy(() => import("@/pages/school/module-manager"));

// Teacher portal
const TeacherClassesPage        = lazy(() => import("@/pages/teacher/classes"));
const TeacherAttendancePage     = lazy(() => import("@/pages/teacher/attendance"));
const TeacherGradesPage         = lazy(() => import("@/pages/teacher/grades"));
const TeacherTimetablePage      = lazy(() => import("@/pages/teacher/timetable"));
const TeacherMontessoriPage     = lazy(() => import("@/pages/teacher/montessori"));
const TeacherPerformanceMarksPage = lazy(() => import("@/pages/teacher/performance-marks"));
const PortalChatPage            = lazy(() => import("@/pages/portal/chat"));

// Student portal
const StudentTimetablePage      = lazy(() => import("@/pages/student/timetable"));
const StudentAttendancePage     = lazy(() => import("@/pages/student/attendance"));
const StudentGradesPage         = lazy(() => import("@/pages/student/grades"));
const StudentFeesPage           = lazy(() => import("@/pages/student/fees"));

// Parent portal
const ParentChildrenPage        = lazy(() => import("@/pages/parent/children"));
const ParentChildDetailPage     = lazy(() => import("@/pages/parent/child-detail"));
const ParentFeesPage            = lazy(() => import("@/pages/parent/fees"));
const ParentAttendancePage      = lazy(() => import("@/pages/parent/attendance"));
const ParentTimetablePage       = lazy(() => import("@/pages/parent/timetable"));
const ParentResultsPage         = lazy(() => import("@/pages/parent/results"));
const ParentHomeworkPage        = lazy(() => import("@/pages/parent/homework"));
const ParentPerformancePage     = lazy(() => import("@/pages/parent/performance"));
const ParentPTMPage             = lazy(() => import("@/pages/parent/ptm-portal"));
const ParentCalendarPage        = lazy(() => import("@/pages/parent/activity-calendar"));
const ParentCurriculumPage      = lazy(() => import("@/pages/parent/curriculum"));
const ParentPerfTestsPage       = lazy(() => import("@/pages/parent/perf-tests"));
const ParentCertificatesPage    = lazy(() => import("@/pages/parent/certificates"));
const ParentSchoolInfoPage      = lazy(() => import("@/pages/parent/school-info"));

// ─────────────────────────────────────────────────────────────────────────────

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

// ── Reliable Clerk Bearer-token injection ────────────────────────────────────
let _clerkGetToken: (() => Promise<string | null>) | null = null;

const _origFetch = window.fetch.bind(window);
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url =
    typeof input === "string"
      ? input
      : input instanceof URL
      ? input.href
      : (input as Request).url;
  if (url.startsWith("/api/") && _clerkGetToken) {
    try {
      const token = await _clerkGetToken();
      if (token) {
        const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
        if (!headers.has("authorization")) headers.set("authorization", `Bearer ${token}`);
        init = { ...init, headers };
      }
    } catch {
      // non-fatal: fall back to cookie-based auth
    }
  }
  return _origFetch(input, init);
};

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY in .env file");
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
  },
  variables: {
    colorPrimary: "hsl(215 25% 27%)",
    colorForeground: "hsl(215 28% 17%)",
    colorMutedForeground: "hsl(215 16% 47%)",
    colorDanger: "hsl(0 84.2% 60.2%)",
    colorBackground: "hsl(0 0% 100%)",
    colorInput: "hsl(0 0% 100%)",
    colorInputForeground: "hsl(215 28% 17%)",
    colorNeutral: "hsl(214 32% 91%)",
    fontFamily: "Inter, sans-serif",
    borderRadius: "0.5rem",
  },
};

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
        <p className="text-sm text-slate-400">Loading…</p>
      </div>
    </div>
  );
}

function SignInPage() {
  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center px-4 py-10">
      <div className="flex flex-col items-center gap-4">
        <SignIn
          routing="path"
          path={`${basePath}/sign-in`}
          signUpUrl={`${basePath}/sign-up`}
        />
        <div className="w-full max-w-sm text-center">
          <div className="flex items-center gap-3 my-1">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="text-xs text-slate-400 font-medium">or</span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>
          <a
            href={`${basePath}/staff-login`}
            className="flex items-center justify-center gap-2 w-full mt-2 px-4 py-2.5 rounded-xl border-2 border-indigo-200 bg-indigo-50 text-indigo-700 text-sm font-semibold hover:bg-indigo-100 hover:border-indigo-300 transition-all"
          >
            <Users size={15} />
            Teacher / Parent Login
          </a>
          <p className="text-[11px] text-slate-400 mt-2">Use your school-assigned username &amp; password</p>
        </div>
      </div>
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </div>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        queryClient.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClient]);

  return null;
}

function HomeRedirect() {
  const { isSignedIn, isLoaded } = useAuth();
  const [me, setMe] = useState<any>(null);
  const [meLoading, setMeLoading] = useState(false);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    setMeLoading(true);
    fetch("/api/me", { credentials: "include" })
      .then(r => r.ok ? r.json() : null)
      .then(data => { setMe(data); setMeLoading(false); })
      .catch(() => setMeLoading(false));
  }, [isLoaded, isSignedIn]);

  if (!isLoaded || (isSignedIn && meLoading && !me)) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <p className="text-slate-400 text-sm animate-pulse">Loading…</p>
      </div>
    );
  }

  if (!isSignedIn) return <Redirect to="/sign-in" />;
  if (!me) return <Redirect to="/sign-in" />;
  if (me.isPlatformOwner) return <Redirect to="/schools" />;
  if (me.activeSchoolId) return <Redirect to="/dashboard" />;
  return <Redirect to="/portal" />;
}

function ClerkAuthBridge({ children }: { children: React.ReactNode }) {
  const { getToken, isLoaded } = useAuth();
  _clerkGetToken = getToken;

  if (!isLoaded) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
          <p className="text-sm text-slate-400">Loading…</p>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}

// Helper: wraps a lazy page in Layout with Suspense boundary
function LP({ C }: { C: React.LazyExoticComponent<any> }) {
  return <Layout><Suspense fallback={<PageLoader />}><C /></Suspense></Layout>;
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      afterSignOutUrl="/sign-in"
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <ClerkAuthBridge>
          <ClerkQueryClientCacheInvalidator />
          <PoPreviewProvider>
          <ModuleVisibilityProvider>
          <Suspense fallback={<PageLoader />}>
          <Switch>
            <Route path="/" component={HomeRedirect} />
            <Route path="/sign-in/*?" component={SignInPage} />
            <Route path="/sign-up/*?" component={SignUpPage} />
            <Route path="/staff-login" component={() => <Suspense fallback={<PageLoader />}><StaffLoginPage /></Suspense>} />
            <Route path="/portal" component={() => <Suspense fallback={<PageLoader />}><PortalRouter /></Suspense>} />

            {/* Platform-owner routes */}
            <Route path="/schools"        component={() => <LP C={SchoolsPage} />} />
            <Route path="/plans"          component={() => <LP C={PlansPage} />} />
            <Route path="/billing"        component={() => <LP C={BillingPage} />} />
            <Route path="/subscriptions"  component={() => <LP C={SubscriptionManagementPage} />} />
            <Route path="/affiliates"     component={() => <LP C={AffiliatesPage} />} />
            <Route path="/school-modules" component={() => <LP C={SchoolModulesPage} />} />
            <Route path="/cms"            component={() => <LP C={CMSPage} />} />
            <Route path="/campus-groups"  component={() => <LP C={CampusGroupsPage} />} />
            <Route path="/updates"        component={() => <LP C={UpdatesPage} />} />
            <Route path="/affiliate-register" component={() => <Suspense fallback={<PageLoader />}><AffiliateRegisterPage /></Suspense>} />

            {/* School Admin routes */}
            <Route path="/dashboard"       component={() => <LP C={SchoolAdminDashboard} />} />

            {/* Students */}
            <Route path="/students/dashboard"  component={() => <LP C={StudentDashboardPage} />} />
            <Route path="/students/active/:studentId/fee-ledger" component={({ params }: any) =>
              <Layout><Suspense fallback={<PageLoader />}><StudentFeeLedger studentId={params.studentId} /></Suspense></Layout>} />
            <Route path="/students/active/:studentId" component={({ params }: any) =>
              <Layout><Suspense fallback={<PageLoader />}><StudentProfilePage studentId={params.studentId} /></Suspense></Layout>} />
            <Route path="/students/active"       component={() => <LP C={ActiveStudentsPage} />} />
            <Route path="/students/families"     component={() => <LP C={FamilyListPage} />} />
            <Route path="/students/admissions"   component={() => <LP C={AdmissionRegisterPage} />} />
            <Route path="/students/admission-form" component={() => <LP C={AdmissionFormPage} />} />
            <Route path="/students/withdrawals"  component={() => <LP C={WithdrawalRegisterPage} />} />
            <Route path="/students/old"          component={() => <LP C={OldStudentsPage} />} />
            <Route path="/students/extra-coaching" component={() => <LP C={ExtraCoachingPage} />} />
            <Route path="/students/reports"      component={() => <LP C={StudentReportsPage} />} />
            <Route path="/students/certificates" component={() => <LP C={StudentCertificatesPage} />} />
            <Route path="/students/cards"        component={() => <LP C={StudentCardsPage} />} />
            <Route path="/students/promotion"    component={() => <LP C={PromotionPage} />} />
            <Route path="/students"              component={() => <LP C={StudentsPage} />} />

            {/* Staff */}
            <Route path="/staff/hr-dashboard"   component={() => <LP C={HRDashboardPage} />} />
            <Route path="/staff/profile/:staffId" component={() => <LP C={StaffProfilePage} />} />
            <Route path="/staff/active"          component={() => <LP C={ActiveStaffPage} />} />
            <Route path="/staff/old"             component={() => <LP C={OldStaffPage} />} />
            <Route path="/staff/reports"         component={() => <LP C={StaffReportsPage} />} />
            <Route path="/staff/certificates"    component={() => <LP C={StaffCertificatesPage} />} />
            <Route path="/staff/cards"           component={() => <LP C={StaffCardsPage} />} />
            <Route path="/staff/recruitment/jobs"         component={() => <LP C={JobPostingsPage} />} />
            <Route path="/staff/recruitment/applications" component={() => <LP C={ApplicationsPage} />} />
            <Route path="/staff/recruitment/interviews"   component={() => <LP C={InterviewsPage} />} />
            <Route path="/staff/settings/:section" component={({ params }: any) =>
              <Layout><Suspense fallback={<PageLoader />}><HRSettingSectionPage section={params.section} /></Suspense></Layout>} />
            <Route path="/staff/assessments"     component={() => <LP C={StaffAssessmentsPage} />} />
            <Route path="/staff/settings"        component={() => <LP C={StaffPage} />} />
            <Route path="/staff"                 component={() => <LP C={StaffPage} />} />

            {/* People */}
            <Route path="/guardians"  component={() => <LP C={GuardiansPage} />} />

            {/* Classes */}
            <Route path="/classes/list"     component={() => <LP C={ClassesPage} />} />
            <Route path="/classes/sections" component={() => <LP C={SectionsPage} />} />
            <Route path="/classes/groups"   component={() => <LP C={ClassesPage} />} />
            <Route path="/classes/reports"  component={() => <LP C={ClassesPage} />} />
            <Route path="/classes"          component={() => <LP C={ClassesPage} />} />
            <Route path="/subjects"         component={() => <LP C={SubjectsPage} />} />
            <Route path="/terms"            component={() => <LP C={TermsPage} />} />

            {/* Attendance */}
            <Route path="/attendance/staff"         component={() => <LP C={AttStaffPage} />} />
            <Route path="/attendance/student"       component={() => <LP C={AttStudentPage} />} />
            <Route path="/attendance/leave/staff"   component={() => <LP C={AttLeaveStaffPage} />} />
            <Route path="/attendance/leave/student" component={() => <LP C={AttLeaveStudentPage} />} />
            <Route path="/attendance/reports"       component={() => <LP C={AttReportsPage} />} />
            <Route path="/attendance/settings"      component={() => <LP C={AttSettingsPage} />} />
            <Route path="/attendance"               component={() => <LP C={AttendancePage} />} />

            {/* Academics */}
            <Route path="/exams/marks"        component={() => <LP C={ExamsPage} />} />
            <Route path="/exams/assessment"   component={() => <LP C={ExamsPage} />} />
            <Route path="/exams/test"         component={() => <LP C={ExamsPage} />} />
            <Route path="/exams/terms"        component={() => <LP C={ExamsPage} />} />
            <Route path="/exams/reports"      component={() => <LP C={ExamsPage} />} />
            <Route path="/exams/send-results" component={() => <LP C={ExamsPage} />} />
            <Route path="/exams/settings"     component={() => <LP C={ExamsPage} />} />
            <Route path="/exams"              component={() => <LP C={ExamsPage} />} />
            <Route path="/montessori"         component={() => <LP C={MontessoriPage} />} />
            <Route path="/grades"             component={() => <LP C={GradesPage} />} />
            <Route path="/report-cards"       component={() => <LP C={ReportCardsPage} />} />
            <Route path="/timetable"          component={() => <LP C={TimetablePage} />} />
            <Route path="/date-sheet"         component={() => <LP C={DateSheetPage} />} />
            <Route path="/performance-tests"  component={() => <LP C={PerformanceTestsPage} />} />
            <Route path="/curriculum"         component={() => <LP C={CurriculumPage} />} />
            <Route path="/ptm"                component={() => <LP C={PTMPage} />} />
            <Route path="/circulars"          component={() => <LP C={CircularsPage} />} />

            {/* Fees */}
            <Route path="/fees/fee-heads"        component={() => <LP C={FeeHeadsPage} />} />
            <Route path="/fees/structures"       component={() => <LP C={FeeStructuresPage} />} />
            <Route path="/fees/plans"            component={() => <LP C={FeePlansPage} />} />
            <Route path="/fees/student-profiles" component={() => <LP C={StudentFeeProfilesPage} />} />
            <Route path="/fees/fee-ledger/:studentId" component={({ params }: any) =>
              <Layout><Suspense fallback={<PageLoader />}><StudentFeeLedger studentId={params.studentId} /></Suspense></Layout>} />
            <Route path="/fees/fee-ledger"       component={() => <LP C={FeeFeeLedgerPage} />} />
            <Route path="/fees/generate"         component={() => <LP C={FeeGenerationPage} />} />
            <Route path="/fees/challan"          component={() => <LP C={ChallanPage} />} />
            <Route path="/fees/challan-settings" component={() => <LP C={ChallanSettingsPage} />} />
            <Route path="/fees/receipts"         component={() => <LP C={FeeReceiptsPage} />} />
            <Route path="/fees/online-payments"  component={() => <LP C={OnlinePaymentsPage} />} />
            <Route path="/fees/advance"          component={() => <LP C={FeeAdvancePage} />} />
            <Route path="/fees/concessions"      component={() => <LP C={ConcessionsPage} />} />
            <Route path="/fees/fines"            component={() => <LP C={FineManagementPage} />} />
            <Route path="/fees/defaulters"       component={() => <LP C={DefaultersPage} />} />
            <Route path="/fees/refunds"          component={() => <LP C={FeeRefundsPage} />} />
            <Route path="/fees/collection-reports" component={() => <LP C={CollectionReportsPage} />} />
            <Route path="/fees/outstanding"      component={() => <LP C={FeeOutstandingPage} />} />
            <Route path="/fees/notifications"    component={() => <LP C={NotificationsPage} />} />
            <Route path="/fees/ai-reminders"     component={() => <LP C={AIRemindersPage} />} />
            <Route path="/fees/ai-followup"      component={() => <LP C={AIFollowupPage} />} />
            <Route path="/fees/audit"            component={() => <LP C={FeeAuditPage} />} />
            <Route path="/fees/security-deposits" component={() => <LP C={SecurityDepositsPage} />} />
            <Route path="/fees/family"           component={() => <LP C={FamilyFeePage} />} />
            <Route path="/fees"                  component={() => <LP C={FeesPage} />} />

            {/* Finance */}
            <Route path="/payroll"    component={() => <LP C={PayrollPage} />} />
            <Route path="/accounting" component={() => <LP C={AccountingPage} />} />

            {/* Comms & other */}
            <Route path="/announcements" component={() => <LP C={AnnouncementsPage} />} />
            <Route path="/messages"      component={() => <LP C={MessagesPage} />} />
            <Route path="/subscription"  component={() => <LP C={SubscriptionPage} />} />
            <Route path="/calendar"      component={() => <LP C={CalendarPage} />} />
            <Route path="/chat"          component={() => <LP C={ChatPage} />} />
            <Route path="/front-desk"    component={() => <LP C={FrontDeskPage} />} />
            <Route path="/transport"     component={() => <LP C={TransportPage} />} />
            <Route path="/compliance"    component={() => <LP C={CompliancePage} />} />
            <Route path="/multi-campus"  component={() => <LP C={MultiCampusPage} />} />
            <Route path="/branch-royalties" component={() => <LP C={BranchRoyaltiesPage} />} />

            {/* Settings */}
            <Route path="/settings/sessions" component={() => <LP C={SessionsPage} />} />
            <Route path="/module-manager"    component={() => <LP C={ModuleManagerPage} />} />
            <Route path="/user-management"   component={() => <LP C={UserManagementPage} />} />
            <Route path="/campus-setting"    component={() => <LP C={CampusSettingPage} />} />

            {/* Teacher portal */}
            <Route path="/teacher/classes"           component={() => <LP C={TeacherClassesPage} />} />
            <Route path="/teacher/attendance"        component={() => <LP C={TeacherAttendancePage} />} />
            <Route path="/teacher/grades"            component={() => <LP C={TeacherGradesPage} />} />
            <Route path="/teacher/timetable"         component={() => <LP C={TeacherTimetablePage} />} />
            <Route path="/teacher/montessori"        component={() => <LP C={TeacherMontessoriPage} />} />
            <Route path="/teacher/performance-marks" component={() => <LP C={TeacherPerformanceMarksPage} />} />
            <Route path="/teacher/chat"              component={() => <LP C={PortalChatPage} />} />

            {/* Student self-service */}
            <Route path="/report-card"    component={() => <LP C={ReportCardsPage} />} />
            <Route path="/my-timetable"   component={() => <LP C={StudentTimetablePage} />} />
            <Route path="/my-attendance"  component={() => <LP C={StudentAttendancePage} />} />
            <Route path="/my-grades"      component={() => <LP C={StudentGradesPage} />} />
            <Route path="/my-fees"        component={() => <LP C={StudentFeesPage} />} />

            {/* Parent portal */}
            <Route path="/children/:studentId" component={({ params }: any) =>
              <Layout><Suspense fallback={<PageLoader />}><ParentChildDetailPage studentId={params.studentId} /></Suspense></Layout>} />
            <Route path="/children"           component={() => <LP C={ParentChildrenPage} />} />
            <Route path="/fee-payments"       component={() => <LP C={ParentFeesPage} />} />
            <Route path="/parent-attendance"  component={() => <LP C={ParentAttendancePage} />} />
            <Route path="/parent-timetable"   component={() => <LP C={ParentTimetablePage} />} />
            <Route path="/parent-results"     component={() => <LP C={ParentResultsPage} />} />
            <Route path="/parent/homework"    component={() => <LP C={ParentHomeworkPage} />} />
            <Route path="/parent/performance" component={() => <LP C={ParentPerformancePage} />} />
            <Route path="/parent/ptm"         component={() => <LP C={ParentPTMPage} />} />
            <Route path="/parent/calendar"    component={() => <LP C={ParentCalendarPage} />} />
            <Route path="/parent/curriculum"  component={() => <LP C={ParentCurriculumPage} />} />
            <Route path="/parent/perf-tests"  component={() => <LP C={ParentPerfTestsPage} />} />
            <Route path="/parent/certificates" component={() => <LP C={ParentCertificatesPage} />} />
            <Route path="/parent/school-info"  component={() => <LP C={ParentSchoolInfoPage} />} />
            <Route path="/parent/chat"        component={() => <LP C={PortalChatPage} />} />
            <Route path="/student/chat"       component={() => <LP C={PortalChatPage} />} />

            <Route component={NotFound} />
          </Switch>
          </Suspense>
          </ModuleVisibilityProvider>
          </PoPreviewProvider>
          <Toaster />
          </ClerkAuthBridge>
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function BrandingMeta() {
  useEffect(() => {
    fetch("/api/cms/page-settings")
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        const b = data?.branding;
        if (!b) return;
        if (b.faviconUrl) {
          let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
          if (!link) { link = document.createElement("link"); link.rel = "icon"; document.head.appendChild(link); }
          link.href = b.faviconUrl;
          link.type = b.faviconUrl.endsWith(".svg") ? "image/svg+xml" : b.faviconUrl.endsWith(".ico") ? "image/x-icon" : "image/png";
        }
        if (b.siteTitle) document.title = b.siteTitle;
      })
      .catch(() => {});
  }, []);
  return null;
}

function App() {
  return (
    <ThemeProvider>
      <BrandingMeta />
      <WouterRouter base={basePath}>
        <ClerkProviderWithRoutes />
      </WouterRouter>
    </ThemeProvider>
  );
}

export default App;
