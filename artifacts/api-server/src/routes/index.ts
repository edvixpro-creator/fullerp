import { Router, type IRouter } from "express";
import healthRouter from "./health";
import meRouter from "./me";
import adminRouter from "./admin";
import schoolRouter from "./school";
import peopleRouter from "./people";
import academicsRouter from "./academics";
import feesRouter, { publicFeesRouter } from "./fees";
import commsRouter from "./comms";
import portalsRouter from "./portals";
import modulesRouter from "./modules";
import circularsRouter, { publicCircularsRouter } from "./circulars";
import accountingRouter from "./accounting";
import hrDashboardRouter from "./hr-dashboard";
import studentDashboardRouter from "./student-dashboard";
import affiliatesRouter, { publicAffiliatesRouter, affiliateSelfRouter } from "./affiliates";
import marketingResourcesRouter from "./marketing-resources";
import storageRouter from "./storage";
import promotionRouter from "./promotion";
import curriculumRouter from "./curriculum";
import userManagementRouter from "./user-management";
import ptmRouter from "./ptm";
import assistantRouter from "./assistant";
import performanceRouter from "./performance";
import frontDeskRouter from "./front-desk";
import staffAssessmentRouter from "./staff-assessment";
import calendarRouter from "./calendar";
import chatRouter from "./chat";
import sessionsRouter from "./sessions";
import customAuthRouter from "./custom-auth";
import montessoriRouter from "./montessori";
import complianceRouter from "./compliance";
import platformSettingsRouter, { publicPlatformSettingsRouter } from "./platform-settings";
import cmsPagesRouter, { publicCmsPagesRouter } from "./cms-pages";
import trialRequestsRouter, { publicTrialRequestsRouter } from "./trial-requests";
import multiCampusRouter from "./multi-campus";
import transportRouter from "./transport";
import updatesRouter, { publicUpdatesRouter } from "./updates";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

router.use(healthRouter);
router.use(meRouter);
router.use(publicCircularsRouter);
router.use(publicFeesRouter);
router.use(publicAffiliatesRouter);
router.use(publicPlatformSettingsRouter);
router.use(publicCmsPagesRouter);
router.use(publicTrialRequestsRouter);
router.use(publicUpdatesRouter);
router.use(customAuthRouter);

router.use(storageRouter);
router.use(affiliateSelfRouter);
router.use(requireAuth);
// Platform-owner-only routers must be FIRST after requireAuth — many routers
// below have bare router.use(requireSchool/requireRole) with no path prefix
// that intercept and 403 every request from a platform owner without a school.
router.use(platformSettingsRouter);
router.use(cmsPagesRouter);
router.use(trialRequestsRouter);
router.use(multiCampusRouter);
router.use(adminRouter);
router.use(updatesRouter);
router.use(affiliatesRouter);
router.use(marketingResourcesRouter);
router.use(complianceRouter);
router.use(promotionRouter);
// Portal routes (teacher/student/parent) must be registered BEFORE schoolRouter,
// peopleRouter, and academicsRouter because those have router-level
// requireRole("school_admin") middleware that blocks all non-admin requests.
router.use(portalsRouter);
router.use(curriculumRouter);
router.use(ptmRouter);
router.use(performanceRouter);
router.use(calendarRouter);
router.use(chatRouter);
router.use(academicsRouter);
router.use(schoolRouter);
router.use(peopleRouter);
router.use(feesRouter);
router.use(commsRouter);
router.use(modulesRouter);
router.use(circularsRouter);
router.use(accountingRouter);
router.use(hrDashboardRouter);
router.use(studentDashboardRouter);
router.use(userManagementRouter);
router.use(assistantRouter);
router.use(frontDeskRouter);
router.use(staffAssessmentRouter);
router.use(sessionsRouter);
router.use(montessoriRouter);
router.use(transportRouter);

export default router;
