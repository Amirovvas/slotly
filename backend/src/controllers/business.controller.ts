import type { RequestHandler } from "express";
import { z } from "zod";
import { currentUser } from "../middlewares/current-user.js";
import { businessService } from "../services/business.service.js";
import { branchService, catalogService, specialistService } from "../services/catalog.service.js";
import { loyaltyService } from "../services/loyalty.service.js";
import { reviewService } from "../services/review.service.js";
import { scheduleService } from "../services/schedule.service.js";
import { paginationSchema } from "../utils/pagination.js";
import { sendSuccess } from "../utils/response.js";
import {
  branchBody,
  createBusinessBody,
  createSpecialistBody,
  exceptionsQuery,
  listBusinessesQuery,
  listSpecialistsQuery,
  scheduleExceptionBody,
  serviceBody,
  updateBranchBody,
  updateBusinessBody,
  updateServiceBody,
  updateSpecialistBody,
  weeklyHoursBody,
} from "../validators/business.validators.js";
import { uuid } from "../validators/common.js";
import { loyaltyProgramBody } from "../validators/engagement.validators.js";

const p = <K extends string>(key: K) => z.object({ [key]: uuid } as Record<K, typeof uuid>);
const businessParam = p("businessId");
const branchParam = p("branchId");
const serviceParam = p("serviceId");
const specialistParam = p("specialistId");

export const businessController = {
  categories: (async (_req, res) => {
    sendSuccess(res, await businessService.listCategories());
  }) satisfies RequestHandler,

  cities: (async (_req, res) => {
    sendSuccess(res, await businessService.listCities());
  }) satisfies RequestHandler,

  list: (async (req, res) => {
    sendSuccess(res, await businessService.list(listBusinessesQuery.parse(req.query)));
  }) satisfies RequestHandler,

  /** :businessId accepts a UUID or a slug. */
  get: (async (req, res) => {
    const idOrSlug = z.string().min(1).max(100).parse(req.params.businessId);
    sendSuccess(res, await businessService.get(idOrSlug, req.user));
  }) satisfies RequestHandler,

  create: (async (req, res) => {
    sendSuccess(res, await businessService.create(currentUser(req), createBusinessBody.parse(req.body)), "Business created", 201);
  }) satisfies RequestHandler,

  update: (async (req, res) => {
    const { businessId } = businessParam.parse(req.params);
    sendSuccess(res, await businessService.update(currentUser(req), businessId, updateBusinessBody.parse(req.body)), "Business updated");
  }) satisfies RequestHandler,

  clients: (async (req, res) => {
    const { businessId } = businessParam.parse(req.params);
    const query = paginationSchema.extend({ q: z.string().trim().max(100).optional() }).parse(req.query);
    sendSuccess(res, await businessService.clients(currentUser(req), businessId, query));
  }) satisfies RequestHandler,

  archive: (async (req, res) => {
    const { businessId } = businessParam.parse(req.params);
    await businessService.archive(currentUser(req), businessId);
    sendSuccess(res, null, "Business archived");
  }) satisfies RequestHandler,

  // Branches
  listBranches: (async (req, res) => {
    const { businessId } = businessParam.parse(req.params);
    sendSuccess(res, await branchService.list(businessId, req.user));
  }) satisfies RequestHandler,

  createBranch: (async (req, res) => {
    const { businessId } = businessParam.parse(req.params);
    sendSuccess(res, await branchService.create(currentUser(req), businessId, branchBody.parse(req.body)), "Branch created", 201);
  }) satisfies RequestHandler,

  updateBranch: (async (req, res) => {
    const { branchId } = branchParam.parse(req.params);
    sendSuccess(res, await branchService.update(currentUser(req), branchId, updateBranchBody.parse(req.body)), "Branch updated");
  }) satisfies RequestHandler,

  deactivateBranch: (async (req, res) => {
    const { branchId } = branchParam.parse(req.params);
    await branchService.deactivate(currentUser(req), branchId);
    sendSuccess(res, null, "Branch deactivated");
  }) satisfies RequestHandler,

  getBranchHours: (async (req, res) => {
    const { branchId } = branchParam.parse(req.params);
    sendSuccess(res, await scheduleService.getBranchHours(branchId));
  }) satisfies RequestHandler,

  setBranchHours: (async (req, res) => {
    const { branchId } = branchParam.parse(req.params);
    sendSuccess(res, await scheduleService.setBranchHours(currentUser(req), branchId, weeklyHoursBody.parse(req.body)), "Working hours saved");
  }) satisfies RequestHandler,

  addBranchException: (async (req, res) => {
    const { branchId } = branchParam.parse(req.params);
    sendSuccess(res, await scheduleService.addBranchException(currentUser(req), branchId, scheduleExceptionBody.parse(req.body)), "Exception added", 201);
  }) satisfies RequestHandler,

  // Services
  listServices: (async (req, res) => {
    const { businessId } = businessParam.parse(req.params);
    sendSuccess(res, await catalogService.list(businessId, req.user));
  }) satisfies RequestHandler,

  createService: (async (req, res) => {
    const { businessId } = businessParam.parse(req.params);
    sendSuccess(res, await catalogService.create(currentUser(req), businessId, serviceBody.parse(req.body)), "Service created", 201);
  }) satisfies RequestHandler,

  updateService: (async (req, res) => {
    const { serviceId } = serviceParam.parse(req.params);
    sendSuccess(res, await catalogService.update(currentUser(req), serviceId, updateServiceBody.parse(req.body)), "Service updated");
  }) satisfies RequestHandler,

  deactivateService: (async (req, res) => {
    const { serviceId } = serviceParam.parse(req.params);
    await catalogService.deactivate(currentUser(req), serviceId);
    sendSuccess(res, null, "Service deactivated");
  }) satisfies RequestHandler,

  // Specialists
  listSpecialists: (async (req, res) => {
    const { businessId } = businessParam.parse(req.params);
    sendSuccess(res, await specialistService.list(businessId, listSpecialistsQuery.parse(req.query), req.user));
  }) satisfies RequestHandler,

  getSpecialist: (async (req, res) => {
    const { specialistId } = specialistParam.parse(req.params);
    sendSuccess(res, await specialistService.get(specialistId));
  }) satisfies RequestHandler,

  createSpecialist: (async (req, res) => {
    const { businessId } = businessParam.parse(req.params);
    sendSuccess(res, await specialistService.create(currentUser(req), businessId, createSpecialistBody.parse(req.body)), "Specialist added", 201);
  }) satisfies RequestHandler,

  updateSpecialist: (async (req, res) => {
    const { specialistId } = specialistParam.parse(req.params);
    sendSuccess(res, await specialistService.update(currentUser(req), specialistId, updateSpecialistBody.parse(req.body)), "Specialist updated");
  }) satisfies RequestHandler,

  getSpecialistHours: (async (req, res) => {
    const { specialistId } = specialistParam.parse(req.params);
    sendSuccess(res, await scheduleService.getSpecialistHours(specialistId));
  }) satisfies RequestHandler,

  setSpecialistHours: (async (req, res) => {
    const { specialistId } = specialistParam.parse(req.params);
    sendSuccess(res, await scheduleService.setSpecialistHours(currentUser(req), specialistId, weeklyHoursBody.parse(req.body)), "Working hours saved");
  }) satisfies RequestHandler,

  listSpecialistExceptions: (async (req, res) => {
    const { specialistId } = specialistParam.parse(req.params);
    sendSuccess(res, await scheduleService.listSpecialistExceptions(specialistId, exceptionsQuery.parse(req.query)));
  }) satisfies RequestHandler,

  addSpecialistException: (async (req, res) => {
    const { specialistId } = specialistParam.parse(req.params);
    sendSuccess(res, await scheduleService.addSpecialistException(currentUser(req), specialistId, scheduleExceptionBody.parse(req.body)), "Exception added", 201);
  }) satisfies RequestHandler,

  deleteException: (async (req, res) => {
    const { exceptionId } = p("exceptionId").parse(req.params);
    await scheduleService.deleteException(currentUser(req), exceptionId);
    sendSuccess(res, null, "Exception removed");
  }) satisfies RequestHandler,

  // Reviews & loyalty program (business-scoped)
  listReviews: (async (req, res) => {
    const { businessId } = businessParam.parse(req.params);
    sendSuccess(res, await reviewService.list(businessId, paginationSchema.parse(req.query)));
  }) satisfies RequestHandler,

  getLoyaltyProgram: (async (req, res) => {
    const { businessId } = businessParam.parse(req.params);
    sendSuccess(res, await loyaltyService.getProgram(businessId));
  }) satisfies RequestHandler,

  setLoyaltyProgram: (async (req, res) => {
    const { businessId } = businessParam.parse(req.params);
    sendSuccess(res, await loyaltyService.upsertProgram(currentUser(req), businessId, loyaltyProgramBody.parse(req.body)), "Loyalty program saved");
  }) satisfies RequestHandler,
};
