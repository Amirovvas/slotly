import type { RequestHandler } from "express";
import { currentUser } from "../middlewares/current-user.js";
import { appointmentService } from "../services/appointments/appointment.service.js";
import { availabilityService } from "../services/availability/availability.service.js";
import { minuteToHhmm, utcToZoned } from "../utils/time.js";
import { sendSuccess } from "../utils/response.js";
import {
  availabilityQuery,
  cancelAppointmentBody,
  createAppointmentBody,
  listAppointmentsQuery,
  rescheduleAppointmentBody,
  updateAppointmentBody,
} from "../validators/appointment.validators.js";
import { idParam } from "../validators/common.js";

const appointmentParam = idParam("appointmentId");
const id = (req: Parameters<RequestHandler>[0]) => appointmentParam.parse(req.params).appointmentId as string;

export const bookingController = {
  /** GET /availability — server-computed slots (the frontend never computes availability). */
  availability: (async (req, res) => {
    const query = availabilityQuery.parse(req.query);
    const result = await availabilityService.forDay(query);
    sendSuccess(res, {
      ...result,
      specialists: result.specialists.map((s) => ({
        ...s,
        slots: s.slots.map((slot) => ({
          startAt: slot.startAt,
          endAt: slot.endAt,
          time: slot.time,
          endTime: minuteToHhmm(utcToZoned(slot.endAt, result.timezone).minute),
        })),
      })),
    });
  }) satisfies RequestHandler,

  create: (async (req, res) => {
    const body = createAppointmentBody.parse(req.body);
    sendSuccess(res, await appointmentService.create(currentUser(req), body), "Appointment booked", 201);
  }) satisfies RequestHandler,

  list: (async (req, res) => {
    sendSuccess(res, await appointmentService.list(currentUser(req), listAppointmentsQuery.parse(req.query)));
  }) satisfies RequestHandler,

  get: (async (req, res) => {
    sendSuccess(res, await appointmentService.getById(currentUser(req), id(req)));
  }) satisfies RequestHandler,

  history: (async (req, res) => {
    sendSuccess(res, await appointmentService.history(currentUser(req), id(req)));
  }) satisfies RequestHandler,

  update: (async (req, res) => {
    sendSuccess(res, await appointmentService.update(currentUser(req), id(req), updateAppointmentBody.parse(req.body)), "Appointment updated");
  }) satisfies RequestHandler,

  cancel: (async (req, res) => {
    const { reason } = cancelAppointmentBody.parse(req.body ?? {});
    sendSuccess(res, await appointmentService.cancel(currentUser(req), id(req), reason), "Appointment cancelled");
  }) satisfies RequestHandler,

  reschedule: (async (req, res) => {
    sendSuccess(res, await appointmentService.reschedule(currentUser(req), id(req), rescheduleAppointmentBody.parse(req.body)), "Appointment rescheduled");
  }) satisfies RequestHandler,
};
