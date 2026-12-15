import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

export { resolveRole } from "./server-role";
export type { AppRole } from "./server-role";
import { resolveRole, type AppRole } from "./server-role";

export async function getSessionWithRole() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { supabase, user: null, role: null as AppRole | null };
  }

  const role = await resolveRole(supabase, user);

  return { supabase, user, role };
}

/**
 * Use at the top of an API route that only dispatchers may call.
 * Returns a 401/403 response to send back, or null when allowed.
 */
export async function requireDispatcher(): Promise<NextResponse | null> {
  const { user, role } = await getSessionWithRole();

  if (!user) {
    return NextResponse.json(
      { success: false, error: "Not signed in." },
      { status: 401 }
    );
  }

  if (role !== "dispatcher") {
    return NextResponse.json(
      { success: false, error: "Only dispatchers can do this." },
      { status: 403 }
    );
  }

  return null;
}
