import { Router, type RequestHandler } from "express";
import { accountController as account } from "../controllers/account.controller.js";
import { bookingController as booking } from "../controllers/booking.controller.js";
import { businessController as biz } from "../controllers/business.controller.js";
import { engagementController as eng } from "../controllers/engagement.controller.js";
import { uploadController } from "../controllers/upload.controller.js";
import { optionalAuthenticate } from "../middlewares/authenticate.js";
import { loadCurrentUserIfAny, requireAuth, requireRole } from "../middlewares/current-user.js";
import { strictRateLimiter } from "../middlewares/rate-limit.js";
import { healthRouter } from "./health.routes.js";

/** Public endpoints that personalise the response when a valid token is present. */
const optionalAuth: RequestHandler[] = [optionalAuthenticate, loadCurrentUserIfAny];
const auth = requireAuth;

// Mounted at /api/v1. Every protected route verifies the Supabase JWT and loads
// roles from OUR database; resource-level permissions are checked in services.
export const apiRouter = Router();

apiRouter.use("/health", healthRouter);

// ── Auth & account ───────────────────────────────────────────────────
apiRouter.get("/auth/me", auth, account.me);
apiRouter.get("/users/me", auth, account.me);
apiRouter.patch("/users/me", auth, account.updateMe);

// ── Catalog (public reads) ───────────────────────────────────────────
apiRouter.get("/categories", biz.categories);
apiRouter.get("/cities", biz.cities);
apiRouter.get("/businesses", biz.list);
apiRouter.post("/businesses", auth, biz.create);
apiRouter.get("/businesses/:businessId", optionalAuth, biz.get);
apiRouter.patch("/businesses/:businessId", auth, biz.update);
apiRouter.delete("/businesses/:businessId", auth, biz.archive);
apiRouter.get("/businesses/:businessId/clients", auth, biz.clients);

apiRouter.get("/businesses/:businessId/branches", optionalAuth, biz.listBranches);
apiRouter.post("/businesses/:businessId/branches", auth, biz.createBranch);
apiRouter.patch("/branches/:branchId", auth, biz.updateBranch);
apiRouter.delete("/branches/:branchId", auth, biz.deactivateBranch);
apiRouter.get("/branches/:branchId/working-hours", biz.getBranchHours);
apiRouter.put("/branches/:branchId/working-hours", auth, biz.setBranchHours);
apiRouter.post("/branches/:branchId/schedule-exceptions", auth, biz.addBranchException);

apiRouter.get("/businesses/:businessId/services", optionalAuth, biz.listServices);
apiRouter.post("/businesses/:businessId/services", auth, biz.createService);
apiRouter.patch("/services/:serviceId", auth, biz.updateService);
apiRouter.delete("/services/:serviceId", auth, biz.deactivateService);

apiRouter.get("/businesses/:businessId/specialists", optionalAuth, biz.listSpecialists);
apiRouter.post("/businesses/:businessId/specialists", auth, biz.createSpecialist);
apiRouter.get("/specialists/:specialistId", biz.getSpecialist);
apiRouter.patch("/specialists/:specialistId", auth, biz.updateSpecialist);
apiRouter.get("/specialists/:specialistId/working-hours", biz.getSpecialistHours);
apiRouter.put("/specialists/:specialistId/working-hours", auth, biz.setSpecialistHours);
apiRouter.get("/specialists/:specialistId/schedule-exceptions", biz.listSpecialistExceptions);
apiRouter.post("/specialists/:specialistId/schedule-exceptions", auth, biz.addSpecialistException);
apiRouter.delete("/schedule-exceptions/:exceptionId", auth, biz.deleteException);

apiRouter.get("/businesses/:businessId/reviews", biz.listReviews);
apiRouter.get("/businesses/:businessId/loyalty-program", biz.getLoyaltyProgram);
apiRouter.put("/businesses/:businessId/loyalty-program", auth, requireRole("BUSINESS_OWNER"), biz.setLoyaltyProgram);

// ── Booking ──────────────────────────────────────────────────────────
apiRouter.get("/availability", booking.availability);
apiRouter.post("/appointments", strictRateLimiter, auth, booking.create);
apiRouter.get("/appointments", auth, booking.list);
apiRouter.get("/appointments/:appointmentId", auth, booking.get);
apiRouter.get("/appointments/:appointmentId/history", auth, booking.history);
apiRouter.patch("/appointments/:appointmentId", auth, booking.update);
apiRouter.post("/appointments/:appointmentId/cancel", auth, booking.cancel);
apiRouter.post("/appointments/:appointmentId/reschedule", strictRateLimiter, auth, booking.reschedule);

// ── Favorites ────────────────────────────────────────────────────────
apiRouter.get("/favorites", auth, account.listFavorites);
apiRouter.post("/favorites/:businessId", auth, account.addFavorite);
apiRouter.delete("/favorites/:businessId", auth, account.removeFavorite);

// ── Reviews ──────────────────────────────────────────────────────────
apiRouter.post("/reviews", strictRateLimiter, auth, eng.createReview);
apiRouter.post("/reviews/:reviewId/reply", auth, eng.replyReview);

// ── Waitlist ─────────────────────────────────────────────────────────
apiRouter.post("/waitlist", auth, eng.joinWaitlist);
apiRouter.get("/waitlist", auth, eng.listWaitlist);
apiRouter.delete("/waitlist/:waitlistId", auth, eng.leaveWaitlist);
apiRouter.post("/waitlist/:waitlistId/accept", strictRateLimiter, auth, eng.acceptWaitlistOffer);

// ── Loyalty ──────────────────────────────────────────────────────────
apiRouter.get("/loyalty", auth, eng.loyaltyBalances);
apiRouter.get("/loyalty/transactions", auth, eng.loyaltyTransactions);

// ── Uploads (raw image body; parsed by express.raw in app.ts) ─────────
apiRouter.post("/uploads", strictRateLimiter, auth, uploadController.upload);

// ── Notifications ────────────────────────────────────────────────────
apiRouter.get("/notifications", auth, account.listNotifications);
apiRouter.patch("/notifications/read-all", auth, account.readAllNotifications);
apiRouter.patch("/notifications/:notificationId/read", auth, account.readNotification);
