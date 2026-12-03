# Booking system

> Design notes; implementation in Phase 5. The backend is the only source of truth for availability.

## Availability calculation

Input: `branchId`, `serviceId`, `specialistId?`, `date` (in branch timezone).

1. Load branch timezone, branch working hours for the weekday, specialist working hours.
2. Intersect branch and specialist hours; apply ScheduleExceptions (days off remove the day, breaks remove ranges, special hours replace).
3. Ensure specialist provides the service (SpecialistService); take duration (+ buffer).
4. Subtract existing PENDING/CONFIRMED appointments and active slot holds.
5. Generate slots of `duration` at a fixed step (e.g. 15 min) that fully fit in free ranges; drop slots in the past / inside minimum lead time.
6. Return slots as UTC instants plus branch-local labels.

## Time zones

Timestamps stored in UTC (`timestamptz`). Each Branch has an IANA `timezone`. Day boundaries and working hours are interpreted in the branch timezone (DST-safe conversion).

## Double-booking prevention

1. Server recomputes availability on every booking request.
2. Booking is created inside a transaction.
3. Final guarantee: PostgreSQL exclusion constraint on `(specialist_id, tstzrange(start_at, end_at))` for active statuses — a concurrent duplicate fails with a constraint error → `409 Conflict`.

## Appointment state transitions

```
PENDING ──▶ CONFIRMED ──▶ COMPLETED
   │            │  └────▶ NO_SHOW
   └────────────┴───────▶ CANCELLED
```

Terminal: COMPLETED, CANCELLED, NO_SHOW. Who may perform each transition is defined in Phase 5.

## Cancellation

Ownership/permission check → cancellation policy (deadline before start) → status CANCELLED + reason → notifications → waitlist matching.

## Rescheduling

Validate new slot (same availability rules, excluding the appointment itself) → update in a transaction (constraint still applies) → keep history → notify customer and specialist.

## Waitlist integration

On cancellation / availability change, find matching waitlist entries, notify, and on acceptance create a short-lived slot hold, then book via the normal booking path. A notification never confirms a booking by itself.
