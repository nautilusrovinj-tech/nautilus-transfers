import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { verifyTrackingToken } from "@/lib/tracking/token";

interface IncomingPoint {
  lat: number;
  lng: number;
  accuracy?: number | null;
  speed?: number | null;
  heading?: number | null;
  time: number;
}

const MAX_POINTS = 200;

function isNum(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

/**
 * POST /api/driver/location
 * Authorization: Bearer <tracking token>
 * { points: [{ lat, lng, accuracy, speed, heading, time }] }
 *
 * Stores points only while the transfer is "In Progress".
 * Replies { stop: true } when the app should stop tracking.
 */
export async function POST(request: Request) {
  const auth = request.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const claims = token ? verifyTrackingToken(token) : null;

  if (!claims) {
    return NextResponse.json({ error: "Invalid tracking token.", stop: true }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const points: IncomingPoint[] = Array.isArray(body?.points)
    ? body.points.slice(0, MAX_POINTS)
    : [];

  const admin = createAdminClient();

  const { data: transfer } = await admin
    .from("transfers")
    .select("status, driver_id")
    .eq("id", claims.transferId)
    .maybeSingle();

  if (
    !transfer ||
    transfer.driver_id !== claims.driverId ||
    transfer.status !== "In Progress"
  ) {
    return NextResponse.json({ ok: true, stop: true });
  }

  const now = Date.now();

  const rows = points
    .filter(
      (p) =>
        isNum(p.lat) &&
        isNum(p.lng) &&
        Math.abs(p.lat) <= 90 &&
        Math.abs(p.lng) <= 180 &&
        isNum(p.time) &&
        p.time > now - 24 * 3600 * 1000 &&
        p.time < now + 5 * 60 * 1000
    )
    .sort((a, b) => a.time - b.time)
    .map((p) => ({
      transfer_id: claims.transferId,
      driver_id: claims.driverId,
      lat: p.lat,
      lng: p.lng,
      accuracy: isNum(p.accuracy) ? p.accuracy : null,
      speed: isNum(p.speed) ? p.speed : null,
      heading: isNum(p.heading) ? p.heading : null,
      recorded_at: new Date(p.time).toISOString(),
    }));

  if (rows.length) {
    const { error } = await admin.from("driver_locations").insert(rows);
    if (error) {
      console.error("Location insert failed:", error.message);
      return NextResponse.json({ error: "Could not save locations." }, { status: 500 });
    }
  }

  return NextResponse.json({ ok: true, saved: rows.length });
}
