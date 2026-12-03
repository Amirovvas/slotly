# Business logic

Domain rules that are not specific to booking. Detailed rules are added as phases are implemented.

## Roles

See AGENTS.md §1 and [SECURITY.md](SECURITY.md). A user can hold several roles and be a member of several businesses/branches.

## Businesses & branches

- A business has one owner (BusinessMembership role OWNER) and can have many branches; each branch has its own timezone and working hours.
- Owners can invite employees; access is always checked against business/branch membership.

## Reviews (Phase 7)

A review is allowed only if the authenticated user owns the appointment, the appointment belongs to the business, its status is COMPLETED, and it has not been reviewed yet. Business `averageRating` is recalculated on review create.

## Loyalty (Phase 7)

Points awarded once per eligible COMPLETED appointment (unique constraint), every change recorded in LoyaltyTransaction, redemption cannot exceed balance (checked in a transaction).

## Notifications (Phase 7)

Events: appointment created/confirmed/cancelled/rescheduled/reminder, waitlist slot available, new review. In-app first; channel-agnostic service so email/push can be added. Reminders run as background jobs.

## Open questions

Cancellation deadline, loyalty points rate, reminder timing — to be decided per business or globally.
