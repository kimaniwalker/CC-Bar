import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import Stripe from "stripe";

const DEPOSIT_AMOUNT_CENTS = 10_000;

export async function POST(request: Request) {
  const secret = "ccbar_xxx";
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!secret || !stripeKey) {
    console.error("Invoice service is not configured.");
    return NextResponse.json(
      { error: "Invoice service is unavailable." },
      { status: 503 },
    );
  }

  const providedSecret = request.headers.get("x-reservation-secret");
  if (
    !providedSecret ||
    !timingSafeEqual(
      createHash("sha256").update(secret).digest(),
      createHash("sha256").update(providedSecret).digest(),
    )
  ) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const idempotencyKey = request.headers.get("idempotency-key")?.trim();
  if (!idempotencyKey) {
    return NextResponse.json(
      { error: "An Idempotency-Key header is required." },
      { status: 400 },
    );
  }

  let body: {
    name: string;
    email: string;
    phone: string;
    dateTime: string;
    reservation_id: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (
    typeof body.dateTime !== "string" ||
    !/(?:Z|[+-]\d{2}:\d{2})$/i.test(body.dateTime) ||
    !Number.isFinite(Date.parse(body.dateTime))
  ) {
    return NextResponse.json(
      { error: "Provide dateTime as a timestamp with a timezone." },
      { status: 400 },
    );
  }

  const reservationDate = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(body.dateTime));

  const key = createHash("sha256").update(idempotencyKey).digest("hex");
  // @ts-expect-error - Stripe Terminal's bundled types incorrectly require a config.
  const stripe = new Stripe(stripeKey);

  try {
    const customer = await stripe.customers.create(
      {
        name: body.name.trim(),
        email: body.email.trim(),
        phone: body.phone.trim(),
        metadata: {
          reservation_id: body.reservation_id,
        },
      },
      { idempotencyKey: `reservation-deposit-customer-${key}` },
    );

    await stripe.invoiceItems.create(
      {
        customer: customer.id,
        amount: DEPOSIT_AMOUNT_CENTS,
        currency: "usd",
        description: `Candle Cow Bar Reservation Deposit - ${reservationDate}`,
        metadata: {
          reservation_id: body.reservation_id,
        },
      },
      { idempotencyKey: `reservation-deposit-item-${key}` },
    );

    const invoice = await stripe.invoices.create(
      {
        customer: customer.id,
        collection_method: "send_invoice",
        days_until_due: 7,
        auto_advance: true,
        pending_invoice_items_behavior: "include",
        description: "Deposit for your upcoming Candle Cow Bar reservation.",
        custom_fields: [{ name: "Reservation date", value: reservationDate }],
        footer:
          "Thank you for choosing Candle Cow Bar! Questions about your reservation or this invoice? Contact support@candlecowbar.com.",
        metadata: {
          reservation_id: body.reservation_id,
        },
      },
      { idempotencyKey: `reservation-deposit-invoice-${key}` },
    );

    // Immediately finalize and send
    const finalizedInvoice = await stripe.invoices.finalizeInvoice(
      invoice.id,
      {},
      { idempotencyKey: `reservation-deposit-finalize-${key}` },
    );

    return NextResponse.json({
      customer_id: customer.id,
      invoice_id: finalizedInvoice.id,
      status: finalizedInvoice.status,
      invoice_url: finalizedInvoice.hosted_invoice_url,
    });
  } catch (error) {
    console.error(
      "Failed to create deposit invoice:",
      error instanceof Stripe.errors.StripeError
        ? { type: error.type, code: error.code }
        : error instanceof Error
          ? error.name
          : "Unknown error",
    );
    return NextResponse.json(
      {
        error:
          "Unable to create invoice. Retry using the same Idempotency-Key.",
      },
      { status: 503 },
    );
  }
}
