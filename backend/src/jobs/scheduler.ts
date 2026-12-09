import { logger } from "../config/logger.js";
import { appointmentRepository } from "../repositories/appointment.repository.js";
import { prisma } from "../config/prisma.js";
import { notificationService } from "../services/notification.service.js";
import { waitlistService } from "../services/waitlist.service.js";
import { addMinutes, minuteToHhmm, utcToZoned } from "../utils/time.js";

const REMINDER_LEAD_HOURS = 24;

export async function sendReminders(now = new Date()) {
  const due = await appointmentRepository.dueForReminder(now, addMinutes(now, REMINDER_LEAD_HOURS * 60));
  for (const a of due) {
    await prisma.$transaction(async (tx) => {
      const { count } = await appointmentRepository.markReminderSent(a.id, now, tx);
      if (count === 0) return;
      const local = utcToZoned(a.startAt, a.branch.timezone);
      await notificationService.notify(
        [
          {
            userId: a.customerId,
            type: "APPOINTMENT_REMINDER",
            title: "Напоминание о записи",
            message: `${a.service.name} в ${a.business.name}: ${local.day}, ${minuteToHhmm(local.minute)}`,
            relatedEntityId: a.id,
          },
        ],
        tx,
      );
    });
  }
  return due.length;
}

const jobs = [
  { name: "appointment-reminders", everyMs: 5 * 60_000, run: () => sendReminders() },
  { name: "waitlist-offer-expiry", everyMs: 60_000, run: () => waitlistService.expireOffers() },
];

export function startScheduler() {
  const timers = jobs.map((job) => {
    let running = false;
    const tick = async () => {
      if (running) return;
      running = true;
      try {
        const processed = await job.run();
        if (processed) logger.info({ job: job.name, processed }, "Job run");
      } catch (err) {
        logger.error({ err, job: job.name }, "Job failed");
      } finally {
        running = false;
      }
    };
    return setInterval(tick, job.everyMs);
  });
  logger.info(`Scheduler started (${jobs.map((j) => j.name).join(", ")})`);
  return () => timers.forEach(clearInterval);
}
