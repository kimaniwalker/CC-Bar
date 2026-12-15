import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import fetchAvailableTimeSlots from "@/utils/Reservations/fetchAvailableTimeSlots";
import { validateAvailableTimeslots } from "@/utils/Reservations/validateAvailableTimeslots";
import { createClient } from "@/utils/supabase/server";
import { ORDER_STATUS } from "@/types/Orders";
import { ReservationSource } from "@/types/Reservations";
import { sendEmail } from "@/utils/Notifications/sendEmail";
import { pendingReservationEmailTemplate } from "@/utils/Notifications/pendingReservationEmailTemplate";
const MAX_CAPACITY = 20;

export async function POST(request: Request) {
  const secret = "ccbar_xxx";
  if (!secret) {
    console.error("RESERVATION_API_SECRET is not configured.");
    return NextResponse.json(
      { error: "Reservation service is unavailable." },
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  try {
    const {
      name,
      email,
      phone,
      date,
      slot,
      activities,
      guests: requestedGuests,
    } = body as {
      name: string;
      email: string;
      phone: string;
      date: string;
      slot: string;
      activities: string[];
      guests: number | null;
    };
    const guests = requestedGuests === null ? MAX_CAPACITY : requestedGuests;
    const slots = await fetchAvailableTimeSlots({ date });
    if (slots === null) {
      return NextResponse.json(
        { error: "Unable to check availability." },
        { status: 503 },
      );
    }

    const selectedSlot = slots.find(
      (candidate) => Date.parse(candidate.value) === Date.parse(slot),
    );
    if (!selectedSlot) {
      return NextResponse.json(
        { error: "The selected time slot is not offered for this date." },
        { status: 409 },
      );
    }

    const availability = await validateAvailableTimeslots({
      selected_date: date,
      selected_slot: selectedSlot.value,
      guests,
    });
    if (!availability) {
      return NextResponse.json(
        { error: "Unable to check availability." },
        { status: 503 },
      );
    }
    if (!availability.available) {
      return NextResponse.json({ error: availability.reason }, { status: 409 });
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("reservations")
      .insert({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        datetime: selectedSlot.value,
        guest: guests,
        activities,
        source: ReservationSource.CC_BAR_AI,
        payment_status: ORDER_STATUS.PENDING_PAYMENT,
      })
      .select("id")
      .single();

    if (error || !data) {
      console.error("Failed to create reservation:", error?.code);
      return NextResponse.json(
        { error: "Unable to create reservation." },
        { status: 503 },
      );
    }

    let emailStatus: "accepted" | "failed" = "failed";
    try {
      if (!process.env.SENDGRID_API_KEY) {
        console.error("Reservation confirmation email is not configured.");
      } else {
        const content = pendingReservationEmailTemplate({
          name: name.trim(),
          datetime: selectedSlot.value,
          guests: requestedGuests,
        });
        const result = await sendEmail({
          to: email.trim(),
          subject: "Your Candle Cowbar reservation",
          ...content,
        });
        if (result.success) {
          emailStatus = "accepted";
        } else {
          console.error("Reservation confirmation email failed:", data.id);
        }
      }
    } catch (emailError) {
      console.error(
        "Reservation confirmation email failed:",
        data.id,
        emailError instanceof Error ? emailError.name : "Unknown error",
      );
    }

    return NextResponse.json(
      { reservation_id: data.id, email_status: emailStatus },
      { status: 201 },
    );
  } catch (error) {
    console.error(
      "Reservation creation failed:",
      error instanceof Error ? error.name : "Unknown error",
    );
    return NextResponse.json(
      { error: "Unable to create reservation." },
      { status: 503 },
    );
  }
}
