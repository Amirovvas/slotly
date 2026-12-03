-- Payments are removed from Slotly entirely: no online/on-site payment records,
-- refunds, provider webhooks or deposits. Appointments keep price_at_booking
-- (shown to the customer; paid at the studio outside the app).

-- DropTable (children first)
DROP TABLE "refunds";
DROP TABLE "payments";
DROP TABLE "payment_webhook_events";

-- DropEnum
DROP TYPE "RefundStatus";
DROP TYPE "PaymentStatus";
DROP TYPE "PaymentMethod";

-- Remove payment notification types (Postgres cannot drop enum values in place).
ALTER TYPE "NotificationType" RENAME TO "NotificationType_old";
CREATE TYPE "NotificationType" AS ENUM ('APPOINTMENT_CREATED', 'APPOINTMENT_CONFIRMED', 'APPOINTMENT_CANCELLED', 'APPOINTMENT_RESCHEDULED', 'APPOINTMENT_REMINDER', 'WAITLIST_SLOT_AVAILABLE', 'NEW_REVIEW');
ALTER TABLE "notifications" ALTER COLUMN "type" TYPE "NotificationType" USING ("type"::text::"NotificationType");
DROP TYPE "NotificationType_old";

-- Deposit rule: dropping the column also drops the multi-column CHECK that
-- referenced it, so re-create the business rules check without it.
ALTER TABLE "businesses" DROP COLUMN "deposit_percent";
ALTER TABLE "businesses" DROP CONSTRAINT IF EXISTS "businesses_rules_valid";
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_rules_valid" CHECK (
  "buffer_minutes" >= 0 AND "slot_step_minutes" > 0
  AND "cancellation_window_hours" >= 0 AND "min_lead_minutes" >= 0 AND "booking_horizon_days" > 0
);
