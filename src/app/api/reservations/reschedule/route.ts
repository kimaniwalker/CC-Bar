import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import fetchAvailableTimeSlots from "@/utils/Reservations/fetchAvailableTimeSlots";
import { validateAvailableTimeslots } from "@/utils/Reservations/validateAvailableTimeslots";
import { createClient } from "@/utils/supabase/server";
import { sendEmail } from "@/utils/Notifications/sendEmail";
import { rescheduledReservationEmailTemplate } from "@/utils/Notifications/rescheduledReservationEmailTemplate";

type RescheduleRequest = {
  current_datetime: string;
  email?: string;
  phone?: string;
  date: string;
  slot: string;
};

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

  let body: RescheduleRequest;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    let query = supabase
      .from("reservations")
      .select("id, datetime, guest")
      .eq("datetime", body.current_datetime);

    if (body.email !== undefined) query = query.eq("email", body.email.trim());
    if (body.phone !== undefined) query = query.eq("phone", body.phone.trim());

    const { data: reservations, error: lookupError } = await query.limit(2);
    if (lookupError) {
      console.error("Failed to find reservation:", lookupError.code);
      return NextResponse.json(
        { error: "Unable to reschedule reservation." },
        { status: 503 },
      );
    }
    if (!reservations?.length) {
      return NextResponse.json(
        { error: "Reservation not found." },
        { status: 404 },
      );
    }

    const reservation = reservations[0];

    const currentTime = Date.parse(reservation.datetime);

    if (currentTime <= Date.now()) {
      return NextResponse.json(
        { error: "Only future reservations can be rescheduled." },
        { status: 409 },
      );
    }

    const slots = await fetchAvailableTimeSlots({ date: body.date });
    if (slots === null) {
      return NextResponse.json(
        { error: "Unable to check availability." },
        { status: 503 },
      );
    }
    const selectedSlot = slots.find(
      (slot) => Date.parse(slot.value) === Date.parse(body.slot),
    );
    if (!selectedSlot) {
      return NextResponse.json(
        { error: "The selected time slot is not offered for this date." },
        { status: 409 },
      );
    }

    if (Date.parse(selectedSlot.value) === currentTime) {
      return NextResponse.json({
        reservation_id: reservation.id,
        datetime: reservation.datetime,
        email_status: "not_sent",
      });
    }

    const availability = await validateAvailableTimeslots({
      selected_date: body.date,
      selected_slot: selectedSlot.value,
      guests: reservation.guest,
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

    const updateQuery = supabase
      .from("reservations")
      .update({ datetime: selectedSlot.value })
      .eq("id", reservation.id)
      .eq("datetime", reservation.datetime)
      .select("id, datetime, name, email");

    const { data: updated, error: updateError } =
      await updateQuery.maybeSingle();

    if (updateError) {
      console.error("Failed to reschedule reservation:", updateError.code);
      return NextResponse.json(
        { error: "Unable to reschedule reservation." },
        { status: 503 },
      );
    }
    if (!updated) {
      return NextResponse.json(
        { error: "Reservation changed or has already started." },
        { status: 409 },
      );
    }

    let emailStatus: "accepted" | "failed" = "failed";
    try {
      if (!process.env.SENDGRID_API_KEY) {
        console.error("Reschedule confirmation email is not configured.");
      } else if (!updated.email || !updated.name) {
        console.error(
          "Reschedule confirmation contact is missing:",
          updated.id,
        );
      } else {
        const content = rescheduledReservationEmailTemplate({
          name: updated.name,
          datetime: updated.datetime,
        });
        const result = await sendEmail({
          to: updated.email.trim(),
          subject: "Your Candle Cow Bar reservation has been rescheduled",
          ...content,
        });
        if (result.success) {
          emailStatus = "accepted";
        } else {
          console.error("Reschedule confirmation email failed:", updated.id);
        }
      }
    } catch (emailError) {
      console.error(
        "Reschedule confirmation email failed:",
        updated.id,
        emailError instanceof Error ? emailError.name : "Unknown error",
      );
    }

    return NextResponse.json({
      reservation_id: updated.id,
      datetime: updated.datetime,
      email_status: emailStatus,
    });
  } catch (error) {
    console.error(
      "Reservation rescheduling failed:",
      error instanceof Error ? error.name : "Unknown error",
    );
    return NextResponse.json(
      { error: "Unable to reschedule reservation." },
      { status: 503 },
    );
  }
}
