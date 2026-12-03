import type { RequestHandler } from "express";
import { currentUser } from "../middlewares/current-user.js";
import { loyaltyService } from "../services/loyalty.service.js";
import { reviewService } from "../services/review.service.js";
import { waitlistService } from "../services/waitlist.service.js";
import { sendSuccess } from "../utils/response.js";
import { idParam } from "../validators/common.js";
import {
  businessScopeQuery,
  createReviewBody,
  joinWaitlistBody,
  loyaltyTransactionsQuery,
  replyReviewBody,
} from "../validators/engagement.validators.js";

const param = (name: string, req: Parameters<RequestHandler>[0]) => idParam(name).parse(req.params)[name] as string;

export const engagementController = {
  // Reviews
  createReview: (async (req, res) => {
    sendSuccess(res, await reviewService.create(currentUser(req), createReviewBody.parse(req.body)), "Review published", 201);
  }) satisfies RequestHandler,

  replyReview: (async (req, res) => {
    const { reply } = replyReviewBody.parse(req.body);
    sendSuccess(res, await reviewService.reply(currentUser(req), param("reviewId", req), reply), "Reply saved");
  }) satisfies RequestHandler,

  // Waitlist
  joinWaitlist: (async (req, res) => {
    sendSuccess(res, await waitlistService.join(currentUser(req), joinWaitlistBody.parse(req.body)), "Added to waitlist", 201);
  }) satisfies RequestHandler,

  listWaitlist: (async (req, res) => {
    const { businessId } = businessScopeQuery.parse(req.query);
    sendSuccess(res, await waitlistService.list(currentUser(req), businessId));
  }) satisfies RequestHandler,

  leaveWaitlist: (async (req, res) => {
    await waitlistService.remove(currentUser(req), param("waitlistId", req));
    sendSuccess(res, null, "Removed from waitlist");
  }) satisfies RequestHandler,

  acceptWaitlistOffer: (async (req, res) => {
    sendSuccess(res, await waitlistService.accept(currentUser(req), param("waitlistId", req)), "Appointment booked", 201);
  }) satisfies RequestHandler,

  // Loyalty
  loyaltyBalances: (async (req, res) => {
    sendSuccess(res, await loyaltyService.balances(currentUser(req)));
  }) satisfies RequestHandler,

  loyaltyTransactions: (async (req, res) => {
    sendSuccess(res, await loyaltyService.transactions(currentUser(req), loyaltyTransactionsQuery.parse(req.query)));
  }) satisfies RequestHandler,

};
