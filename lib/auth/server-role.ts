import type { SupabaseClient, User } from "@supabase/supabase-js";

export type AppRole = "dispatcher" | "driver" | "partner";

/**
 * Works out the signed-in user's role from the database.
 *
 * - a row in `drivers` with role "dispatcher" -> dispatcher
 * - any other row in `drivers`               -> driver
 * - a partner account (metadata or partners.user_id) -> partner
 * - anything else                            -> null (no access)
 */
export async function resolveRole(
  supabase: SupabaseClient,
  user: User
): Promise<AppRole | null> {
  if (user.email) {
    const { data: driver } = await supabase
      .from("drivers")
      .select("role")
      .eq("email", user.email)
      .maybeSingle();

    if (driver) {
      // "admin" and "dispatcher" both run the back office
      // (same rule as the database policies).
      return driver.role === "admin" || driver.role === "dispatcher"
        ? "dispatcher"
        : "driver";
    }
  }

  if (user.user_metadata?.partner_id) {
    return "partner";
  }

  const { data: partner } = await supabase
    .from("partners")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  return partner ? "partner" : null;
}
