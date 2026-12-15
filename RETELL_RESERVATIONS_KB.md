# Candle Cowbar: Retell reservation tools

This knowledge base describes the current application endpoints. Examples are
illustrative, not live availability or existing reservations.

## Rules for the agent

- Use `POST` with `Content-Type: application/json` for all tools below.
- Send arguments in the JSON body, not URL query parameters.
- Use your configured application base URL plus the endpoint path.
- Configure `x-reservation-secret` as a private tool header for `reserve`,
  `reschedule`, and `create_invoice`. Never ask the customer for it, speak it, or include it in the
  knowledge base. `check_availability` does not require this header.
- Interpret customer dates and times in `America/Chicago`, including daylight
  saving time. Confirm ambiguous dates and AM/PM with the customer.
- `date` is a Chicago calendar date: `YYYY-MM-DD`.
- `slot` and `current_datetime` are timestamps with an explicit timezone, not
  labels such as `"5 PM"` or date-only strings.
- Prefer copying an offered slot's `value` exactly. Use `label` when speaking
  the time to the customer. Keep `date` consistent with the Chicago date of
  that timestamp, even if its UTC calendar date is different.
- Numeric guest counts must be JSON numbers, not strings. Use positive whole
  numbers from 1 through 20; do not invent a guest count.
- Omit optional fields when instructed below. Omission is not the same as
  sending `null`, `""`, or the literal string `"undefined"`.
- An availability check does not reserve or hold a slot. Do not confirm a
  reservation until `reserve` returns HTTP 201 and a `reservation_id`.
- A reservation created by `reserve` is pending payment. It does not create an
  invoice. Creating an invoice separately does not mean the deposit was paid
  or that an email was delivered.
- Do not invent parameters for add-ons, catering, payment, cancellation, or
  updating contact details. These tools do not implement those operations.

## Choosing a tool

| Customer request | Tool | Important arguments |
| --- | --- | --- |
| "What times are available on Friday for four?" | `ccheck_available_timeslot` | `date`, `guests`; omit `slot` |
| "Can four people come at 5 PM?" | `check_available_timeslot` | `date`, `guests`, offered `slot` |
| "Book that time" | `create_reservation` | Contact details, `date`, offered `slot`, `guests` |
| "Book it, but I do not know the party size" | `create_reservation` | Explicit `guests: null`, after explaining the full-capacity behavior below |
| "Move my existing reservation" | `reschedule_reservation` | Current timestamp, email or phone, new `date` and offered `slot` |
| "Send me the deposit invoice for my reservation" | `create_invoice` | Contact details, stored `reservation_id`, selected timestamp as `dateTime`; required idempotency header |

## 1. Check availability

**Endpoint:** `/api/reservations/check_availability`

### Request parameters

| Parameter | Type | When to send |
| --- | --- | --- |
| `date` | string | Always; requested Chicago date |
| `guests` | number | Always; known party size |
| `slot` | string | Only when checking one specific offered time |

Do not send name, email, phone, activities, or reservation ID.
If the customer has not chosen a time, omit `slot` entirely. Sending
`slot: null` does not request the list.

If the guest count is unknown, ask for it before using this tool. Do not pass
`guests: null`; the unknown-size behavior belongs to `reserve`, not this tool.

### List times: request

```json
{
  "date": "2027-01-08",
  "guests": 4
}
```

### List times: HTTP 200 response

```json
[
  {
    "label": "05:00 PM",
    "value": "2027-01-08T23:00:00+00:00",
    "total_guests": 16,
    "available": true,
    "remaining_capacity": 4
  },
  {
    "label": "06:00 PM",
    "value": "2027-01-09T00:00:00+00:00",
    "total_guests": 18,
    "available": false,
    "remaining_capacity": 2
  }
]
```

- Offer only entries with `available: true` for the requested party.
- `remaining_capacity` is the number of seats before adding this party.
- Fully booked or insufficient-capacity entries can remain in the list.
- `[]` means no offered times were returned for that date; offer another date.
- The second example timestamp is still January 8 in Chicago, not January 9.
- Offered times reflect backend lead-time and blocked-availability rules.
  Do not promise a time absent from the result or hardcode operating hours.

### Check one time: request

```json
{
  "date": "2027-01-08",
  "guests": 4,
  "slot": "2027-01-08T23:00:00+00:00"
}
```

### Check one time: HTTP 200 responses

Available:

```json
{
  "available": true,
  "remaining_capacity": 4
}
```

Insufficient capacity:

```json
{
  "available": false,
  "remaining_capacity": 2,
  "reason": "There is not enough capacity for the requested party."
}
```

Time not offered:

```json
{
  "available": false,
  "remaining_capacity": null,
  "reason": "The selected time slot is not offered for this date."
}
```

HTTP 200 alone does not mean available. Read `available`.

## 2. Create a reservation

**Endpoint:** `/api/reservations/reserve`

### Request parameters

| Parameter | Type | When to send |
| --- | --- | --- |
| `name` | string | Always; confirmed customer name |
| `email` | string | Always; confirmed customer email |
| `phone` | string | Always; confirmed customer phone |
| `date` | string | Always; selected Chicago date |
| `slot` | string | Always; selected offered timestamp |
| `guests` | number or null | Always; known size, or explicit `null` for unknown size |
| `activities` | string array | Send known supported activities; use `[]` if none were specified |

The current route does not enforce all request types at runtime. Follow this
contract even if malformed input is not immediately rejected.
Do not assume omitted activities are replaced with a hardcoded value: the
current route passes activities through. Sending `[]` is the recommended
explicit empty value. Do not fabricate activity names.

### Request

```json
{
  "name": "Jordan Smith",
  "email": "jordan@example.com",
  "phone": "512-555-0142",
  "date": "2027-01-08",
  "slot": "2027-01-08T23:00:00+00:00",
  "guests": 4,
  "activities": []
}
```

### HTTP 201 response

```json
{
  "reservation_id": "5365cc6c-e93e-4c96-806a-d208aa6ce1bb",
  "email_status": "accepted"
}
```

Save this ID in tool/conversation state for related workflows. Customers do not
need to recite the UUID. Keep the selected timestamp too; the response does not
include it.

After creating a reservation, the server attempts a confirmation email to the
customer. `email_status: "accepted"` means the email provider accepted the
message, not that delivery was confirmed. `email_status: "failed"` means the
email could not be sent; the reservation was still created. Inform the customer
and offer team assistance without retrying reservation creation. The email says
payment is pending and does not report 20 guests when the headcount is unknown.

### Unknown guest count

Send `"guests": null`, not an omitted field, zero, or a guessed number.
The current server converts `null` to **20 guests** and validates capacity for
20. It therefore requires an empty slot and consumes its full guest capacity.
It does not store a separate unknown-size flag. Explain this behavior and confirm
the customer's intent before using it. It is not an unlimited-size reservation.

### Retry warning

This route has no application idempotency key or duplicate-request guard.
Do not automatically repeat a booking after a timeout or ambiguous failure:
the first request might already have created a record. Escalate for verification
instead of risking a duplicate booking. Availability may change before creation.

## 3. Reschedule a reservation

**Endpoint:** `/api/reservations/reschedule`

### Request parameters

| Parameter | Type | When to send |
| --- | --- | --- |
| `current_datetime` | string | Always; original reservation timestamp with timezone |
| `date` | string | Always; new Chicago calendar date |
| `slot` | string | Always; new offered timestamp |
| `email` | string | Send if using email to match the original booking |
| `phone` | string | Send if using phone to match the original booking |

Always supply at least one contact method, even though the current server does
not enforce that requirement. Omit the unused contact method. If both are sent,
**both must match**; this is AND matching, not email OR phone.

Do not send `reservation_id`, `name`, `guests`, or `activities`. The server
uses the stored guest count and changes only `datetime`.

Contact matching is exact after trimming. Do not change a stored phone's
format arbitrarily; punctuation and country-code differences can prevent a
match. Ask for the original booking contact if lookup fails.

### Request using email

```json
{
  "current_datetime": "2027-01-07T23:00:00Z",
  "email": "jordan@example.com",
  "date": "2027-01-08",
  "slot": "2027-01-08T23:00:00+00:00"
}
```

For a phone lookup, replace the `email` property with:

```json
{
  "phone": "512-555-0142"
}
```

That fragment is not the full request; the three timestamp/date fields are
still required.

### HTTP 200 response

```json
{
  "reservation_id": "5365cc6c-e93e-4c96-806a-d208aa6ce1bb",
  "datetime": "2027-01-08T23:00:00+00:00",
  "email_status": "accepted"
}
```

Use the returned `datetime` as the current timestamp for any later move.
Only future reservations can be moved. The destination must be offered and
fit the stored party size. Selecting the current offered time can return
success without changing anything.

After a successful change, the route attempts a confirmation email to the
reservation's stored email address, even when lookup used a phone number.
`email_status: "accepted"` means the provider accepted the message, not that
delivery was confirmed. `"failed"` means the email could not be sent; the move
still succeeded. `"not_sent"` means the selected time was unchanged and no email
was attempted. Do not retry the move merely to resend the email; offer team
assistance instead.

The route does not change payment/order data.
It does not verify the caller's identity by matching contact information alone.

**Matching limitation:** the current route chooses the first result if more
than one booking matches. It does not return an ambiguity error. If the caller
indicates multiple matching bookings, hand off to support rather than guessing.

**Retry warning:** after a successful move, retrying with the old
`current_datetime` can return 404. A timeout followed by 404 does not prove the
move failed. Ask support to verify before attempting another change.

## 4. Create a reservation deposit invoice

**Endpoint:** `/api/payments/create_invoice`

Use this exact path: it has an underscore, not `/payments/create-invoice` or
`/payments/create-inovice`.

Use this tool after a reservation has been successfully created and the
customer agrees to receive a $100 USD deposit invoice. It does not create a
reservation or check availability. Do not use it to resend an existing invoice,
change its amount, or collect card details.

### Required headers

- `Content-Type: application/json`
- `x-reservation-secret`: configured privately in the tool.
- `Idempotency-Key`: a unique, stable value for this logical invoice request.
  Generate and retain it in the integration/tool state, not from customer input.
  Do not include personal information in the key.

The idempotency key is an HTTP header, not a JSON argument. Configure the tool
to preserve it across retries, rather than generating a new value each attempt.
Example non-secret header value: `Idempotency-Key: deposit-request-7f58c310`.

### Request parameters

| Parameter | Type | When to send |
| --- | --- | --- |
| `name` | string | Always; confirmed customer name |
| `email` | string | Always; email for the invoice |
| `phone` | string | Always; confirmed customer phone |
| `dateTime` | string | Always; reservation timestamp with explicit timezone |
| `reservation_id` | string | Always; exact ID returned by `reserve`, retained in tool state |

Use the exact camel-case field `dateTime`, not `datetime`, `date`, or `slot`.
Copy the booked slot timestamp into `dateTime`; after a successful reschedule,
use its returned `datetime` for a new invoice request. Do not infer a UUID,
use only its last four characters, or ask the customer to recite it.

Do not send `guests`, `activities`, `amount`, `currency`, `customer_id`,
`invoice_id`, or a PaymentIntent. The server fixes the deposit at $100 USD
and the due period at seven days from invoice creation. It creates a customer,
a deposit item, an invoice, and then finalizes the invoice.

### Request

```json
{
  "name": "Jordan Smith",
  "email": "jordan@example.com",
  "phone": "512-555-0142",
  "dateTime": "2027-01-08T23:00:00+00:00",
  "reservation_id": "5365cc6c-e93e-4c96-806a-d208aa6ce1bb"
}
```

### HTTP 200 response

```json
{
  "customer_id": "cus_example",
  "invoice_id": "in_example",
  "status": "open",
  "invoice_url": "https://invoice.stripe.com/i/example"
}
```

This is illustrative. Save the returned IDs and URL. Never invent a payment
link; use `invoice_url` only when present. If it is null or unavailable, hand off
for verification rather than constructing one.

`status: "open"` means the invoice is finalized and awaiting payment, not paid.
The response does not confirm email delivery. Say "Your deposit invoice has
been created" after success, not "Your deposit has been paid." Email behavior
depends on Stripe configuration. Payment confirmation must come through the
verified Stripe webhook/payment workflow, not this response alone.

The reservation ID is attached as Stripe metadata. This route does not verify
that the reservation exists or update its local payment status, and rescheduling
does not update an existing invoice's displayed date.

### Retries and failures

- Reuse the exact same key and request details after a timeout or transient
  failure. The server derives distinct keys for all four Stripe operations.
- Successful Stripe operations can return their saved responses on retries,
  avoiding duplicate customers, items, invoices, and finalization operations
  within Stripe's retention window.
- Reusing a key with changed details can fail. Simultaneous attempts may
  temporarily conflict. Some Stripe errors are also cached.
- Stripe may remove keys after at least 24 hours. This is not permanent
  duplicate protection; have support verify older or uncertain requests.
- Never switch to a new key simply because a retry failed. Partial success may
  already have created an invoice. A new key can create a second one.
- An already-created invoice should be reused, not recreated as a way to resend
  it or reflect a rescheduled date. Those actions require another workflow.

HTTP 400 errors include:

```json
{
  "error": "An Idempotency-Key header is required."
}
```

```json
{
  "error": "Provide dateTime as a timestamp with a timezone."
}
```

Invalid JSON also returns 400. Authorization failures return 401.
Stripe operation failures return 503:

```json
{
  "error": "Unable to create invoice. Retry using the same Idempotency-Key."
}
```

Do not announce successful invoice creation on an error response.

## Errors and what to say

Error bodies use an `error` string, for example:

```json
{
  "error": "The selected time slot is not offered for this date."
}
```

| Status | Meaning | Agent action |
| --- | --- | --- |
| 400 | Invalid JSON or request issue | Correct the tool request; do not claim success |
| 401 | Protected tool authorization failed | Treat as integration configuration failure; never ask the customer for the secret |
| 404 | Reschedule lookup found no reservation | Confirm original date/time and booking contact; consider the retry warning |
| 409 | Booking/move rejected | Explain the returned reason and offer another available time where appropriate |
| 503 | Availability, database, invoice, or service failure | Say the system could not complete/verify the request; do not describe this as "fully booked"; follow the invoice retry rules where applicable |

Examples of 409 errors:

- `"The selected time slot is not offered for this date."`
- `"Only 2 slots left for the selected time."`
- `"Selected time slot is fully booked."`
- `"Only future reservations can be rescheduled."` (reschedule)
- `"Reservation changed or has already started."` (reschedule)

Availability checks can instead report unavailability inside an HTTP 200 body.
Never interpret HTTP status without reading the body.

## Conversation checklist

1. Confirm the Chicago date and party size.
2. List availability without `slot`; present times available for that party.
3. Confirm the chosen time and customer contact information.
4. Use the offered `value` for booking; do not send its display label.
5. Submit one reservation request and retain its ID and timestamp on success.
6. Describe the reservation as pending payment. If a deposit invoice is needed,
   call `create_invoice` separately using the saved reservation ID, timestamp,
   customer details, and a stable idempotency header. Retain the invoice result.
7. For rescheduling, confirm the original timestamp and contact, discover a
   new offered time, then submit the move.
8. Escalate uncertain writes or ambiguous matches instead of guessing or
   blindly retrying.
