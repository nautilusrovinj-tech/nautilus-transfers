"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Compass } from "lucide-react";

import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const supabase = createClient();

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({ email, password });

      if (loginError || !data.user) {
        setError(
          loginError?.message === "Invalid login credentials"
            ? "Wrong email or password."
            : loginError?.message || "Sign-in failed."
        );
        return;
      }

      const user = data.user;

      // Partner accounts carry partner_id in their metadata.
      if (user.user_metadata?.partner_id) {
        localStorage.setItem("role", "partner");
        router.replace("/partner");
        router.refresh();
        return;
      }

      // Staff and drivers are matched by email in the drivers table.
      const { data: driver } = await supabase
        .from("drivers")
        .select("role")
        .eq("email", user.email ?? "")
        .maybeSingle();

      if (driver) {
        const staff =
          driver.role === "admin" || driver.role === "dispatcher";
        localStorage.setItem("role", staff ? "dispatcher" : "driver");
        router.replace(staff ? "/dashboard" : "/driver");
        router.refresh();
        return;
      }

      // Partner linked by user_id instead of metadata.
      const { data: partner } = await supabase
        .from("partners")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (partner) {
        localStorage.setItem("role", "partner");
        router.replace("/partner");
        router.refresh();
        return;
      }

      await supabase.auth.signOut();
      setError(
        "This account isn't linked to a driver, dispatcher or partner yet."
      );
    } catch (err) {
      console.error("Login error:", err);
      setError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-navy lg:flex-row">
      <div className="flex flex-col justify-between gap-10 px-8 py-10 text-white lg:w-1/2 lg:px-16 lg:py-14">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand">
            <Compass size={22} aria-hidden="true" />
          </div>
          <div>
            <div className="font-heading text-lg font-bold">Nautilus</div>
            <div className="text-xs text-slate-400">Transfers</div>
          </div>
        </div>
        <div className="hidden lg:block">
          <p className="font-heading text-4xl font-semibold leading-tight">
            Every pickup,
            <br />
            on time.
          </p>
          <p className="mt-4 max-w-sm text-slate-300">
            Dispatch, drivers and partners for Nautilus transfers in Rovinj
            and Istria.
          </p>
        </div>
        <p className="hidden text-xs text-slate-500 lg:block">
          rovinjtaxitransfers.com
        </p>
      </div>

      <div className="flex flex-1 items-start justify-center rounded-t-3xl bg-slate-100 px-5 py-10 lg:items-center lg:rounded-none">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm space-y-5"
          noValidate={false}
        >
          <div>
            <h1 className="font-heading text-3xl font-bold text-slate-900">
              Sign in
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Dispatchers, drivers and partners use the same login.
            </p>
          </div>

          <label className="block text-sm font-medium text-slate-700">
            Email
            <input
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
            />
          </label>

          <label className="block text-sm font-medium text-slate-700">
            Password
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
            />
          </label>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="h-12 w-full rounded-xl bg-brand text-base font-semibold text-white transition hover:bg-brand-hover disabled:opacity-60"
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
