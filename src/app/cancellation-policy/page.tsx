import type { Metadata } from "next";
import Link from "next/link";
import { Text } from "@/components/ds/Text";

export const metadata: Metadata = {
  title: "Cancellation Policy | Candle Cow Bar",
  description:
    "Review Candle Cow Bar's reservation cancellation and rescheduling policy, including the 48-hour full-refund window.",
  alternates: {
    canonical: "https://www.candlecowbar.com/cancellation-policy",
  },
};

export default function CancellationPolicyPage() {
  return (
    <main className="min-h-screen bg-neutral-50 px-6 py-16">
      <article className="mx-auto flex w-full max-w-4xl flex-col gap-10 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-neutral-200 sm:p-10">
        <header className="flex flex-col gap-4">
          <Text size="xxl" as="h1" className="text-4xl font-bold sm:text-5xl">
            Cancellation Policy
          </Text>
          <Text size="base" className="leading-relaxed text-neutral-700">
            We look forward to creating with you. If your plans change, please
            contact us as soon as possible to cancel or reschedule your Candle
            Cow Bar reservation.
          </Text>
        </header>

        <section className="rounded-2xl bg-amber-50 p-6">
          <Text size="lg" as="h2" className="mb-3 font-semibold">
            Cancellations at least 48 hours in advance
          </Text>
          <Text size="base" className="leading-relaxed text-neutral-700">
            Cancel at least 48 hours before your scheduled reservation time to
            receive a full refund.
          </Text>
        </section>

        <section className="flex flex-col gap-3">
          <Text size="lg" as="h2" className="font-semibold">
            Cancellations within 48 hours
          </Text>
          <Text size="base" className="leading-relaxed text-neutral-700">
            For cancellations made less than 48 hours before your scheduled
            reservation time, refunds are at Candle Cow Bar&apos;s discretion
            and are not guaranteed.
          </Text>
        </section>

        <section className="flex flex-col gap-3">
          <Text size="lg" as="h2" className="font-semibold">
            Rescheduling your reservation
          </Text>
          <Text size="base" className="leading-relaxed text-neutral-700">
            Contact us in advance if you need to change your reservation.
            Rescheduling is subject to availability.
          </Text>
        </section>

        <section className="flex flex-col gap-3">
          <Text size="lg" as="h2" className="font-semibold">
            How to request a cancellation or change
          </Text>
          <Text size="base" className="leading-relaxed text-neutral-700">
            Please include the name on your booking, your reservation date and
            time, and your booking confirmation number if available.
          </Text>
          <ul className="list-disc space-y-3 pl-5 text-neutral-700">
            <li>
              Email{" "}
              <a
                href="mailto:support@candlecowbar.com"
                className="underline hover:text-neutral-900"
              >
                support@candlecowbar.com
              </a>
            </li>
            <li>
              Call or text{" "}
              <a
                href="tel:+12056038724"
                className="underline hover:text-neutral-900"
              >
                (205) 603-8724
              </a>
            </li>
          </ul>
          <Text size="base" className="leading-relaxed text-neutral-700">
            Visit our{" "}
            <Link href="/contact" className="underline hover:text-neutral-900">
              contact page
            </Link>{" "}
            for store hours and more information.
          </Text>
        </section>

        <nav className="flex flex-wrap gap-6 border-t border-neutral-200 pt-6 text-sm">
          <Link
            href="/reservations"
            className="underline hover:text-neutral-600"
          >
            Book an experience
          </Link>
          <Link href="/terms" className="underline hover:text-neutral-600">
            Terms &amp; Conditions
          </Link>
        </nav>
      </article>
    </main>
  );
}
