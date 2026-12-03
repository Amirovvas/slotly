# API

Base URL: `/api/v1` · JSON · Auth: `Authorization: Bearer <Supabase access token>`

## Conventions

```json
{ "success": true, "data": {}, "message": "optional" }
```

```json
{ "success": false, "message": "Validation failed", "errors": [{ "path": "email", "message": "Invalid email" }] }
```

| Status | When |
| --- | --- |
| 400 | Validation failed / malformed JSON / invalid business input |
| 401 | Missing or invalid token |
| 403 | Authenticated but not permitted (role / membership / ownership) |
| 404 | Not found **or not visible to you** (we don't leak existence) |
| 409 | Conflict: slot taken, invalid state transition, policy window passed, duplicate |
| 429 | Rate limit (global 300/15 min; booking, reviews, uploads: 20/min) |
| 503 | A server dependency is not configured (e.g. Supabase admin key for staff accounts) |

- **Pagination** (lists): `page` (≥1, default 1), `limit` (1–100, default 20) → `data: { items, page, limit, total, totalPages }`.
- **Money**: Decimal values are returned as strings (`"3500.00"`) + `currency` (ISO 4217).
- **Time**: instants are UTC ISO strings. Local branch times are `HH:mm` / `YYYY-MM-DD` in the branch `timezone`.
- **Identity**: user ids, roles, prices and ownership are **never** read from the request body.

Auth column: **public** · **optional** (public, personalised with a token) · **user** (any signed-in user) · **staff** (owner/manager of the business) · **staff/self** (managers or the specialist themself).

## Auth & profile

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/auth/me` | user | Creates the profile on first call (role CUSTOMER). Returns `roles`, `memberships`. |
| GET | `/users/me` | user | Same payload as `/auth/me`. |
| PATCH | `/users/me` | user | `{ fullName?, phone?, avatarUrl? }` |

## Businesses & catalog

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/categories` | public | |
| GET | `/cities` | public | City names (strings) with at least one active branch of an active studio, A→Z, case-insensitive duplicates collapsed. Used by the search bar; pass one as `city` to `GET /businesses`. |
| GET | `/businesses` | public | `q, category, city, sort=rating\|newest\|name`, pagination. Only ACTIVE. |
| GET | `/businesses/:idOrSlug` | optional | Includes active branches, category, loyalty program. DRAFT/ARCHIVED visible to staff only. |
| POST | `/businesses` | user | `{ name, slug?, description?, categoryId?, logoUrl?, coverUrl?, currency?, branch: { name, address, city, phone?, timezone? } }` → creates business + first branch, OWNER membership, grants BUSINESS_OWNER. |
| PATCH | `/businesses/:id` | staff | Profile + booking rules: `cancellationWindowHours, bufferMinutes, minLeadMinutes, bookingHorizonDays, slotStepMinutes, autoConfirm`. |
| DELETE | `/businesses/:id` | owner | Soft delete (ARCHIVED). |
| GET | `/businesses/:id/branches` | optional | Inactive branches visible to staff. |
| POST | `/businesses/:id/branches` | staff | `{ name, address, city, phone?, latitude?, longitude?, timezone }` |
| PATCH | `/branches/:id` | staff | Partial + `status` |
| DELETE | `/branches/:id` | staff | Soft (INACTIVE). |
| GET/PUT | `/branches/:id/working-hours` | public / staff | `{ days: [{ dayOfWeek: 1-7, isWorking, start: "09:00", end: "21:00" }] }` replaces the week. |
| POST | `/branches/:id/schedule-exceptions` | staff | Holiday / special hours for the whole branch. |
| GET | `/businesses/:id/services` | optional | Inactive visible to staff. |
| POST | `/businesses/:id/services` | staff | `{ name, description?, category?, durationMinutes, price, imageUrl?, isActive? }` |
| PATCH / DELETE | `/services/:id` | staff | DELETE = deactivate. |
| GET | `/businesses/:id/clients` | owner / manager | `q?`, pagination → clients who booked at this studio: `{ id, fullName, email, phone, avatarUrl, visits (completed), bookings, lastVisitAt }`. No money totals — Slotly takes no payments. |
| GET | `/businesses/:id/specialists` | optional | `branchId?, serviceId?` |
| POST | `/businesses/:id/specialists` | staff | `{ email, fullName?, branchId, position, bio?, serviceIds[], role=SPECIALIST\|MANAGER }` → `{ specialist, temporaryPassword }`. Existing Slotly user → linked, `temporaryPassword: null`. No account yet → `fullName` required (400 otherwise); the server creates a Supabase Auth user (email marked confirmed, no email sent) + profile, and returns a random 12-char temporary password **once** for the owner to hand over. If the database part fails the auth user is deleted. Email registered in Supabase but never signed in to Slotly → 409. Grants SPECIALIST role + membership. |
| GET | `/specialists/:id` | public | |
| PATCH | `/specialists/:id` | staff/self | Self may change only `bio`, `photoUrl`. Managers: `position, branchId, employmentStatus, serviceIds`. |
| GET/PUT | `/specialists/:id/working-hours` | public / staff/self | Same body as branch hours. Must lie within branch hours to produce slots. |
| GET/POST | `/specialists/:id/schedule-exceptions` | public / staff/self | `{ type: DAY_OFF\|BREAK\|HOLIDAY\|SPECIAL_HOURS, date, start?, end?, reason? }`; `from`,`to` filters on GET. |
| DELETE | `/schedule-exceptions/:id` | staff/self | |
| GET | `/businesses/:id/reviews` | public | Paginated, verified reviews only. |
| GET/PUT | `/businesses/:id/loyalty-program` | public / owner | `{ name, pointsPerUnit, isActive }` — points per 100 currency units. |

## Booking

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/availability` | public | `branchId, serviceId, specialistId?, date=YYYY-MM-DD` → `{ timezone, date, durationMinutes, specialists: [{ specialistId, fullName, avatarUrl, slots: [{ startAt, endAt, time, endTime }] }] }` |
| POST | `/appointments` | user | `{ branchId, serviceId, specialistId, startAt (exact slot), notes? }` → 201 or **409** if the slot was taken. Status: CONFIRMED if business `autoConfirm`, else PENDING. Price is copied from the service (paid at the studio). Always booked for the caller: staff cannot book on behalf of a client — clients book themselves through the site. |
| GET | `/appointments` | user | `scope=customer` (default, own) · `scope=business&businessId=` (staff) · `scope=specialist` (own visits). Filters: `status=A,B`, `from`, `to`, `branchId`, `specialistId`, `order`. |
| GET | `/appointments/:id` | participant | Customer, assigned specialist or staff. Every appointment object includes `customerChangeDeadline` (start − `cancellationWindowHours`): after it the customer can no longer cancel or reschedule themselves (409); the UI hides those actions. |
| GET | `/appointments/:id/history` | participant | Audit events (created, status changes, reschedules). |
| PATCH | `/appointments/:id` | staff / assigned specialist | `{ status?: CONFIRMED\|COMPLETED\|NO_SHOW, notes? }`. COMPLETED/NO_SHOW only after start. COMPLETED awards loyalty points once. |
| POST | `/appointments/:id/cancel` | participant | `{ reason? }`. Customers only until `cancellationWindowHours` before start. Freed slot offered to waitlist. |
| POST | `/appointments/:id/reschedule` | participant | `{ startAt, specialistId? (managers) }`. Same availability rules; history kept. |

## Favorites, reviews, waitlist, loyalty

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/favorites` | user | |
| POST / DELETE | `/favorites/:businessId` | user | Idempotent. |
| POST | `/reviews` | user | `{ appointmentId, businessId, rating 1-5, comment? }` — own COMPLETED appointment of that business, once. |
| POST | `/reviews/:id/reply` | staff | `{ reply }` |
| POST | `/waitlist` | user | `{ branchId, serviceId, specialistId?, preferredDate, preferredTimeStart: "12:00", preferredTimeEnd: "18:00" }` |
| GET | `/waitlist` | user / staff | Own entries, or `?businessId=` for staff. |
| DELETE | `/waitlist/:id` | owner of entry | |
| POST | `/waitlist/:id/accept` | owner of entry | No body — books the offered slot (held 30 min) via the normal booking flow. |
| GET | `/loyalty` | user | Balances per business. |
| GET | `/loyalty/transactions` | user | `businessId?`, pagination. |

## Payments

Removed — Slotly takes no payments. See [PAYMENTS.md](PAYMENTS.md).

## Uploads

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| POST | `/uploads?kind=…&targetId=…` | see below | **Raw image as the request body** (`Content-Type: image/jpeg|png|webp`). Type is checked by magic bytes, not by the header. → `{ url, kind, bucket }` and the URL is saved on the entity. |

| kind | targetId | Who | Bucket / limit |
| --- | --- | --- | --- |
| `business-cover`, `business-logo` | business id | staff (owner/manager) | business-images, 5 MB |
| `service-image` | service id | staff | service-images, 5 MB |
| `specialist-photo` | specialist id | staff or the specialist | specialist-images, 5 MB |
| `avatar` | — (always own profile) | user | avatars, 2 MB |

Errors: 400 not an image / too big for the kind, 413 body > 5 MB, 403 no access, 503 secret key not configured. The previous file of the same entity is deleted.

## Notifications

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/notifications` | user | `unreadOnly=true\|false`, pagination → also `unread` count. |
| PATCH | `/notifications/:id/read` | user | Own notifications only. |
| PATCH | `/notifications/read-all` | user | |

## Health

| GET | `/health` | public | Liveness |
| --- | --- | --- | --- |
| GET | `/health/db` | public | Runs `SELECT 1` |
