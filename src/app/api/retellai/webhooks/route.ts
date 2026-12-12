import { NextResponse } from "next/server";
import { Retell } from "retell-sdk";

export async function POST(request: Request) {
  const apiKey = process.env.RETELL_API_KEY;
  if (!apiKey) {
    console.error("Retell webhook is not configured.");
    return NextResponse.json(
      { error: "Webhook service is unavailable." },
      { status: 503 },
    );
  }

  const signature = request.headers.get("x-retell-signature");
  const rawBody = await request.text();
  if (!signature || !(await Retell.verify(rawBody, apiKey, signature))) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (
    !payload ||
    typeof payload !== "object" ||
    !("event" in payload) ||
    typeof payload.event !== "string"
  ) {
    return NextResponse.json({ error: "Invalid event." }, { status: 400 });
  }

  if (payload.event !== "call_analyzed") {
    return new Response(null, { status: 204 });
  }

  if (
    !("call" in payload) ||
    !payload.call ||
    typeof payload.call !== "object" ||
    !("call_id" in payload.call) ||
    typeof payload.call.call_id !== "string" ||
    !payload.call.call_id.trim()
  ) {
    return NextResponse.json({ error: "Invalid call ID." }, { status: 400 });
  }

  console.log("Retell call analyzed:", payload);
  return new Response(null, { status: 204 });
}
