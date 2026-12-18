import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createTrackingToken } from "@/lib/tracking/token";

/**
 * POST /api/driver/tracking  { transferId }
 *
 * Called by the signed-in driver when a transfer starts (or when the app
 * resumes one in progress). Returns a tracking token for that transfer.
 */
export async function POST(request: Request) {
  const { transferId } = await request.json().catch(() => ({}));

  if (typeof transferId !== "string" || !transferId) {
    return NextResponse.json({ error: "transferId is required." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const admin = createAdminClient();

  const { data: driver } = await admin
    .from("drivers")
    .select("id")
    .ilike("email", user.email.replace(/[\\%_]/g, "\\$&"))
    .maybeSingle();

  if (!driver) {
    return NextResponse.json({ error: "Not a driver." }, { status: 403 });
  }

  const { data: transfer } = await admin
    .from("transfers")
    .select("id, driver_id, status")
    .eq("id", transferId)
    .maybeSingle();

  if (!transfer || transfer.driver_id !== driver.id) {
    return NextResponse.json({ error: "Not your transfer." }, { status: 403 });
  }

  if (transfer.status !== "In Progress") {
    return NextResponse.json(
      { error: "Transfer is not in progress.", stop: true },
      { status: 409 }
    );
  }

  return NextResponse.json({
    token: createTrackingToken(transfer.id, driver.id),
  });
}
