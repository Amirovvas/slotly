# Payments — removed

**Decision (2 Dec 2026):** Slotly does not take payments. There is no online checkout,
deposit, on-site payment tracking, refund or payment-provider webhook in the app.
Customers see the service price when booking and pay the studio directly.

What was removed:

- Backend: `/payments*` endpoints, provider webhooks, `/loyalty/redeem` (it reduced a
  pending payment), `paymentMethod` in `POST /appointments` and waitlist accept.
- Database (migration `20261202120000_remove_payments`): tables `payments`, `refunds`,
  `payment_webhook_events`; enums `PaymentMethod`, `PaymentStatus`, `RefundStatus`;
  notification types `PAYMENT_SUCCESS`, `PAYMENT_FAILED`, `REFUND_UPDATED`;
  column `businesses.deposit_percent`. The tables were empty when dropped.
- Frontend: payment step in booking, «Платежи» pages for customers and owners, deposit
  setting, payment badges and copy.

Still kept: `appointments.price_at_booking` + `currency` (price shown to the customer and
used for analytics and loyalty points).

Loyalty points are still earned for completed visits; spending them is arranged by the
studio outside the app. If payments come back, start from a new design — do not restore
the old code blindly.
