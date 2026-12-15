This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

The featured-product landing page is available at `/featured` and is linked from
the home page. Its editorial content and featured product ID are configured in
`src/app/featured/page.tsx`; price, options, stock, and cart data come from the
live catalog.

## Reservation deposit invoices

The [Retell reservation knowledge base](./RETELL_RESERVATIONS_KB.md) documents
reservation tool arguments, response examples, and agent decision rules.

`POST /api/payments/create_invoice` creates a $100 USD deposit invoice.
Provide `dateTime` as an ISO timestamp with an explicit timezone, alongside
the existing customer details and reservation ID. Customer-facing invoices
include a deposit line item, the reservation date and time in America/Chicago,
and support contact information. The amount and seven-day payment window
are unchanged.

When retrying, reuse the same `Idempotency-Key` and request details. Requests
started before an invoice-description update can conflict with the changed
Stripe parameters; reconcile the existing invoice rather than retrying with
a new key and risking a duplicate.

## Retell webhook

Configure `RETELL_API_KEY` with the Retell API key marked for webhook
verification. Register `https://<your-domain>/api/retellai/webhooks` as the
account- or agent-level webhook URL in Retell. For local testing, expose the
local server through an HTTPS tunnel and use that public URL.

The endpoint verifies the `X-Retell-Signature` against the raw request body.
For `call_analyzed`, it emails the call ID and complete `call_analysis` in a
formatted template, including custom extraction fields, to
support@candlecowbar.com using `SENDGRID_API_KEY`. The sender must be verified
with SendGrid. It does not send
the transcript or store the analysis. Other events are acknowledged without
processing. Email failures return an error so Retell can retry; retries may
result in duplicate emails.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
