import { NextResponse } from "next/server";
import fetchAvailableTimeSlots from "@/utils/Reservations/fetchAvailableTimeSlots";
import { Timeslot } from "@/types/Reservations";

const MAX_CAPACITY = 20;

function slotAvailability(slot: Timeslot, guests: number) {
  const remaining_capacity = MAX_CAPACITY - slot.total_guests;
  return {
    available: guests <= remaining_capacity,
    remaining_capacity,
  };
}

function response(body: object, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return response({ error: "Request body must be valid JSON." }, 400);
  }

  try {
    const {
      date,
      slot: requestedSlot,
      guests,
    } = body as {
      date: string;
      slot?: string;
      guests: number;
    };
    const slots = await fetchAvailableTimeSlots({ date });
    if (slots === null) {
      return response({ error: "Unable to check availability." }, 503);
    }

    if (
      requestedSlot === undefined ||
      (typeof requestedSlot === "string" && requestedSlot.trim() === "")
    ) {
      return response(
        slots.map((slot) => ({
          ...slot,
          ...slotAvailability(slot, guests),
        })),
      );
    }

    const slot = slots.find(
      (candidate) => Date.parse(candidate.value) === Date.parse(requestedSlot),
    );
    if (!slot) {
      return response({
        available: false,
        remaining_capacity: null,
        reason: "The selected time slot is not offered for this date.",
      });
    }

    const { available, remaining_capacity } = slotAvailability(slot, guests);
    return response({
      available,
      remaining_capacity,
      ...(!available && {
        reason: "There is not enough capacity for the requested party.",
      }),
    });
  } catch (error) {
    console.error("Failed to check timeslot availability:", error);
    return response({ error: "Unable to check availability." }, 503);
  }
}
