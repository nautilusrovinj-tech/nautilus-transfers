import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

import { resolveRole } from "@/lib/auth/server-role";

/** Pages anyone may open without signing in. */
const PUBLIC_PATHS = ["/login", "/install"];

/** Back-office pages: dispatchers only. */
const DISPATCHER_PATHS = [
  "/dashboard",
  "/dispatch",
  "/calendar",
  "/transfers",
  "/drivers",
  "/vehicles",
  "/partners",
  "/reports",
];

function matches(pathname: string, paths: string[]) {
  return paths.some(
    (p) => pathname === p || pathname.startsWith(p + "/")
  );
}

function homeFor(role: string | null) {
  if (role === "dispatcher") return "/dashboard";
  if (role === "driver") return "/driver";
  if (role === "partner") return "/partner";
  return "/login";
}

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // API routes check permissions themselves (the cron job has no cookie).
  if (pathname.startsWith("/api")) {
    return response;
  }

  const redirectTo = (path: string) => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = "";
    const redirect = NextResponse.redirect(url);
    // Keep any refreshed session cookies.
    response.cookies.getAll().forEach((cookie) =>
      redirect.cookies.set(cookie)
    );
    return redirect;
  };

  if (!user) {
    return matches(pathname, PUBLIC_PATHS)
      ? response
      : redirectTo("/login");
  }

  const isDispatcherArea = matches(pathname, DISPATCHER_PATHS);
  const isDriverArea = matches(pathname, ["/driver"]);
  const isPartnerArea = matches(pathname, ["/partner"]);

  if (isDispatcherArea || isDriverArea || isPartnerArea) {
    const role = await resolveRole(supabase, user);

    const allowed =
      (isDispatcherArea && role === "dispatcher") ||
      (isDriverArea && (role === "driver" || role === "dispatcher")) ||
      (isPartnerArea && (role === "partner" || role === "dispatcher"));

    if (!allowed) {
      const home = homeFor(role);
      if (!pathname.startsWith(home)) {
        return redirectTo(home);
      }
    }
  }

  return response;
}
