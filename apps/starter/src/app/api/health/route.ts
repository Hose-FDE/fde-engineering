import { NextResponse } from "next/server";

export function GET() {
  const requestId = crypto.randomUUID();
  return NextResponse.json(
    { ok: true, data: { status: "ok", service: "fde-starter" }, requestId },
    { headers: { "X-Request-Id": requestId, "Cache-Control": "no-store" } },
  );
}
