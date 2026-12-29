---
name: reservation-flow
description: "Use when explaining, reviewing, debugging, or changing Candle Cowbar reservations, available timeslots, blocked availability, Chicago date/time handling, guest capacity, get_available_timeslots, validate_available_timeslots, reservation Checkout, or reservation webhook persistence. Provides the current flow, user-supplied Supabase RPC logic, and a cross-surface change checklist."
---

# Reservation Flow

## Purpose and source of truth

Use this skill to understand the existing reservation lifecycle before making
changes. It documents a baseline captured on December 9, 2026, not a guarantee
that the code or deployed database still matches.

- Read the relevant current source files before editing; live code takes
  precedence over this baseline.
- The [RPC reference](./references/availability-rpcs.md) contains SQL bodies
  supplied by the user. They are not executable migrations or verified deployed
  definitions. Function signatures, database constraints, and session timezone
  configuration were not supplied.
- Do not invent booking holds, cancellation rules, or a future voice workflow.
- Update this skill and its reference when related behavior changes.

## Current architecture

```text
Reservation page / themed container
  -> LandingPageForm (form state, theme constraints, pricing)
     -> DatePicker (selected date)
        -> fetchAvailableTimeSlots (server action)
           -> Supabase get_available_timeslots
           -> isBlocked + BLOCKED_AVAILABILITY
        -> optional theme-specific slot filtering
     -> TimeslotSelector (display, selected label + timestamp)
     -> validateAvailableTimeslots (server action on submit)
        -> Supabase validate_available_timeslots
     -> formatReservationsData (Checkout items + metadata)
     -> checkout (server action creates Stripe Checkout Session)
  -> Stripe checkout.session.completed webhook
     -> handleReservationCheckout
        -> update order
        -> insert reservation
        -> confirmation email
        -> rewards wrapper
```

## Source map

Paths below are relative to the repository root.

| Surface                                       | File                                                           |
| --------------------------------------------- | -------------------------------------------------------------- |
| Standard reservation page                     | `src/app/reservations/page.tsx`                                |
| Themed entry point                            | `src/components/client/Reservations/ReservationsContainer.tsx` |
| Form, theme restrictions, pricing, submission | `src/components/client/Reservations/LandingPageForm.tsx`       |
| Calendar and date-driven fetching             | `src/components/client/Reservations/DatePicker.tsx`            |
| Slot presentation and selection               | `src/components/client/Reservations/TimeslotSelector.tsx`      |
| Slot and reservation form types               | `src/types/Reservations.ts`                                    |
| Availability discovery                        | `src/utils/Reservations/fetchAvailableTimeSlots.ts`            |
| Static closures and private-event blocks      | `src/components/client/Reservations/BlockedAvailability.ts`    |
| Block evaluation                              | `src/utils/Reservations/isAvailable.ts`                        |
| Final capacity check                          | `src/utils/Reservations/validateAvailableTimeslots.ts`         |
| Public availability API                       | `src/app/api/reservations/check_availability/route.ts`          |
| Protected rescheduling API                    | `src/app/api/reservations/reschedule/route.ts`                 |
| Checkout line items and metadata              | `src/hooks/useHandleCheckout.tsx`                              |
| Checkout Session creation                     | `src/utils/Reservations/checkout.ts`                           |
| Signed Stripe webhook routing                 | `src/app/api/webhooks/route.ts`                                |
| Paid reservation persistence                  | `src/utils/Cart/handleReservationCheckout.ts`                  |

## Themed URLs and indexing

The `/reservations/[theme]` metadata function and themed container validate the
slug with `isValidTheme` from `ThemeMetadata.tsx`. Removed or unknown themes,
including `coffee-with-joe`, call `notFound()` instead of rendering a generic
booking form. The standard form remains available at `/reservations`.

Next.js adds `noindex` for `notFound()` responses. Before streaming, the status
is 404; after streaming has started, it can remain 200 with not-found UI and
`noindex`. Keep these URLs crawlable so search engines can see the removal.
They should not appear in the sitemap. Deployment and search-index removal
must be verified separately.

## Availability discovery and presentation

1. `DatePicker` disables past dates using the browser's local calendar date and
   applies the form's `allowedDates` or `allowedDays`. A `?date=` parameter also
   initializes the selection and fetches slots.
2. `fetchAvailableTimeSlots({ date })` calls `get_available_timeslots` with
   `selected_date`.
3. The supplied RPC generates nine candidate one-hour slots, from noon through
   8 PM on the selected Chicago date. It includes only starts at least two
   hours from `now()`. It sums `reservations.guest` for reservation timestamps
   within each slot's inclusive-start, exclusive-end window.
4. This RPC reports booked guests; it does not remove fully booked slots or
   apply static closures, requested-party capacity, or theme restrictions.
5. The server action removes slots for which `isBlocked` returns true.
   Block rules support specific dates, inclusive date ranges, specific
   datetimes, weekly times, before/after cutoffs, and date-specific time ranges.
   Time ranges use inclusive starts and exclusive ends; after cutoffs include
   the cutoff. Timestamp comparisons normalize to Chicago wall-clock time.
6. `LandingPageForm` can additionally filter slots by a theme's allowed label.
7. `TimeslotSelector` receives `{ label, value, total_guests }[]`. The label is
   the display time and `value` is the slot timestamp. Selection sets both
   `time` and `dateTime`.
8. The selector uses capacity 20: zero or fewer remaining seats means disabled
   and "Booked"; one to five means "N spots left"; more than five means
   "Available". These statuses are not specific to the requested party size.
   Empty results show a request to choose another date.

Static closure dates are operational data: inspect the current list rather
than copying individual dates into this skill. At the captured baseline,
Sundays are blocked, and Monday through Thursday slots before noon are blocked.
The latter rules' comments/reasons mention 5 PM even though the configured
cutoff is noon.

## Final validation

`LandingPageForm` calls `validateAvailableTimeslots` before starting Checkout,
passing `date`, `dateTime`, and numeric `guests`. The helper passes capacity 20.

The supplied validation RPC:

- Rejects null or nonpositive requested guest counts.
- Attempts to confirm that the slot belongs to the selected Chicago date.
  See the timezone caveat in the [RPC reference](./references/availability-rpcs.md).
- Sums guests in the one-hour window beginning at the supplied timestamp.
- Returns whether `current_reserved + requested_guests <= max_capacity`.
- Reports remaining seats **before** the requested party is added.

Unlike discovery, this RPC does not enforce operating hours, hourly alignment,
the two-hour lead time, static block rules, or theme constraints. It accepts an
arbitrary supplied start timestamp. It only reads reservations; it does not
insert a reservation or hold capacity.

Early invalid-input/date responses contain `available: false` and `reason`.
Normal capacity responses contain the counts and boundaries but no `reason`,
including when capacity is insufficient. The application helper synthesizes
an unavailable message and does not preserve every RPC failure reason.

## Checkout and confirmation

- The `/cancellation-policy` page states that cancellations at least 48 hours
  before the reservation receive a full refund. Refunds for later cancellations
  are at Candle Cow Bar's discretion and are not guaranteed. Rescheduling is
  subject to availability. Keep the reservation FAQ, booking form, terms,
  success page, and confirmation email consistent with this policy. This is
  customer-facing wording, not automated refund or rescheduling enforcement.
- The form calculates pricing and uses `formatReservationsData` to construct
  line items and metadata. Reservation metadata includes the local date,
  display time, slot timestamp, guest count, contact details, activities,
  add-ons, and catering details.
- `checkout` creates a Stripe Session from that body; it does not itself run
  availability validation. The browser is redirected to the returned URL.
- The signed webhook handles `checkout.session.completed` when metadata
  `type` is `reservation`.
- `handleReservationCheckout`, inside `withRewards`, updates the linked order
  as paid, inserts the reservation from metadata, then sends confirmation
  email. The order/reservation association uses the payment intent.
- A duplicate reservation insert reported as PostgreSQL error `23505` with
  `payment_intent_id` in the message is treated as handled. Do not assume this
  makes all webhook side effects atomic or independently retry-safe.

## Known baseline gaps, not intended guarantees

- Changing the date to one with the same time label can leave `dateTime`
  pointing to the previous date because selection checks label membership.
- Prior slots remain visible during a new date fetch. The form's slot-loading
  state is not set, and overlapping fetches have no stale-result guard.
- Auto-selection does not skip fully booked slots or clear both time fields
  when the result is empty.
- Query-parameter initialization does not apply the calendar's disabled-date
  check.
- Discovery errors return `null` and become an empty list in the calendar.
  Validation RPC errors return `undefined`, but submission reads
  `data.available`. Neither is a reliable user-facing error state.
- Discovery filtering and final validation enforce different rule sets.
- No atomic capacity hold or final capacity recheck is shown between
  validation and the paid webhook insert. Database constraints or external
  mechanisms must be verified separately.

## Availability API

`POST /api/reservations/check_availability` is public and read-only. It accepts
JSON with `date` (`YYYY-MM-DD`), an optional `slot` (an ISO timestamp with an
explicit timezone), and required `guests` (a positive integer). The endpoint
expects these formats but does not validate the request fields before using
them; the TypeScript type does not enforce them at runtime. For example:

```json
{
  "date": "2027-01-08",
  "slot": "2027-01-08T23:00:00Z",
  "guests": 4
}
```

When `slot` is omitted, the request and a sample response are:

```json
{"date": "2027-01-08", "guests": 4}
```

```json
[
  {
    "label": "05:00 PM",
    "value": "2027-01-08T23:00:00+00:00",
    "total_guests": 16,
    "available": true,
    "remaining_capacity": 4
  }
]
```

Each entry contains the discovery fields plus availability for the party.
Fully booked slots remain in the list; no offered slots returns `[]`.

When `slot` is supplied, the request above the list example checks a single
slot. Its response is an object, for example:

```json
{"available": true, "remaining_capacity": 4}
```

If the party does not fit, the response is:

```json
{
  "available": false,
  "remaining_capacity": 4,
  "reason": "There is not enough capacity for the requested party."
}
```

If the slot is not offered:

```json
{
  "available": false,
  "remaining_capacity": null,
  "reason": "The selected time slot is not offered for this date."
}
```

The endpoint compares timestamps by their parsed instant, checks the standard
discovery and static-block filter, and calculates `remaining_capacity` as
`20 - total_guests`, before adding the requested party. It does not call
`validate_available_timeslots`; the reservation form still uses that RPC.
Neither API path is theme-specific.

Invalid JSON returns HTTP 400; request fields are not validated, so missing or
invalid values may produce misleading results or errors. A discovery error or
an exception returns 503 with an `error` field. Responses are not cached. The
count is a snapshot from discovery, and this check is not a hold.

## Reservation creation email

After `/api/reservations/reserve` inserts a pending-payment reservation, it
attempts to send a customer confirmation using `sendEmail`. The email displays
the selected time in Chicago and says payment is pending. An unknown headcount
is shown as "To be confirmed", not the stored capacity placeholder of 20.

The HTTP 201 response includes `reservation_id` and `email_status`: `accepted`
means the provider accepted the message, not that it was delivered; `failed`
means sending failed or was not configured. A failed email does not roll back
the reservation, and callers should not retry creation merely to resend it.

## Rescheduling API

`POST /api/reservations/reschedule` requires the `x-reservation-secret` header
to match the configured route secret. It accepts the current reservation
timestamp, an email or phone (if both are provided, both must match), and the
new date and timestamp:

```json
{
  "current_datetime": "2027-01-07T23:00:00Z",
  "email": "guest@example.com",
  "date": "2027-01-08",
  "slot": "2027-01-08T23:00:00Z"
}
```

Only future reservations may be moved. The destination must be offered by
discovery and have capacity for the reservation's stored `guest` count. The
route updates only `datetime` and returns `reservation_id`, `datetime`, and
`email_status`. After an update it emails the stored customer email; `accepted`
means provider acceptance, not delivery, and `failed` means the move succeeded
but the email failed. A no-op move returns `not_sent` without sending email.
It does not modify Stripe or order data. Matching is exact
after trimming the provided contact; phone-format variations do not match.
The current timestamp must include a timezone. No match returns 404; multiple
matching reservations return 409 rather than choosing one. The shared secret
authorizes the caller; matching contact information does not verify customer
identity.
The update checks that the original timestamp is unchanged, but availability
checking and updating are not atomic against other bookings.

## Reservation deposit invoice API

`POST /api/payments/create_invoice` requires the `x-reservation-secret` header
matching the server's `RESERVATION_API_SECRET` and a unique `Idempotency-Key`
header for each logical invoice request. The JSON body contains `name`, `email`,
and `phone`. Reuse the same key and customer details when retrying, not for a
different invoice; Stripe's idempotency retention is limited, so this is not a
permanent deduplication guarantee.

The route creates a Stripe customer, a $100 USD pending invoice item, and an
invoice that includes pending items. It uses `send_invoice`, a seven-day due
period from invoice creation, and `auto_advance: true`. It returns `customer_id`,
`invoice_id`, and the current invoice `status`; finalization and email delivery are asynchronous
and depend on Stripe configuration. Creation is not payment confirmation.
There is currently no reservation linkage or invoice-payment reconciliation for
this route; add verified webhook processing before using payment to update a
reservation. Partial Stripe objects may exist if a later request fails.

## Procedure for related changes

1. Identify the affected stage and read its current implementation plus direct
   callers. Read the RPC reference if changing date/time or capacity behavior.
2. Keep the selected local date, display label, and timestamp consistent.
   Distinguish Chicago business time, browser time, and database session time.
3. Trace rule changes across discovery, static filtering, theme filtering,
   selection, validation, Checkout, and webhook persistence. Do not assume
   changing the listing enforces the same rule at booking time.
4. Preserve response shapes or update all consumers together. Distinguish
   unavailable, empty, loading, and backend-failure states explicitly.
5. For booking guarantees, verify database definitions and concurrency behavior
   rather than treating a read-only capacity check as a reservation hold.
6. Use existing targeted tests/tooling. Relevant cases include Chicago/UTC date
   boundaries and DST, exact two-hour lead time, time-range boundaries,
   same-label date changes, empty/full slots, party size versus remaining
   capacity, RPC errors, out-of-order fetches, and duplicate webhooks.
7. Update this documentation for changed behavior and separate verified results
   from unverified deployment assumptions.
