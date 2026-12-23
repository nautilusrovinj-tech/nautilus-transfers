"use client";

import { Capacitor, CapacitorHttp, registerPlugin } from "@capacitor/core";
import type { BackgroundGeolocationPlugin } from "@capacitor-community/background-geolocation";

/**
 * Driver location tracking during a transfer.
 *
 * - In the Android app: background location via a foreground service
 *   (keeps working while Google Maps / Waze is open). Points are sent with
 *   the native HTTP client because Android throttles WebView requests after
 *   a few minutes in the background.
 * - In a normal browser: falls back to navigator.geolocation, which only
 *   works while the page is open on screen.
 *
 * Tracking runs only between "Start transfer" and "Complete transfer".
 */

interface Point {
  lat: number;
  lng: number;
  accuracy: number | null;
  speed: number | null;
  heading: number | null;
  time: number;
}

interface Session {
  transferId: string;
  token: string;
}

const STORAGE_KEY = "nautilus-tracking";
const FLUSH_EVERY_MS = 15_000;
const MAX_QUEUE = 1000;

// Created on first use so nothing native runs during server rendering.
let plugin: BackgroundGeolocationPlugin | null = null;
function geo() {
  plugin ??= registerPlugin<BackgroundGeolocationPlugin>("BackgroundGeolocation");
  return plugin;
}

let session: Session | null = null;
let watcherId: string | null = null;
let webWatchId: number | null = null;
let queue: Point[] = [];
let flushTimer: ReturnType<typeof setInterval> | null = null;
let sending = false;
let lastFlushAt = 0;

// Send from the location callback itself: Android pauses JavaScript timers
// while the app is in the background (screen off, Google Maps in front),
// but the background-location plugin keeps delivering positions.
const SEND_EVERY_MS = 10_000;

export function isNativeApp() {
  return typeof window !== "undefined" && Capacitor.isNativePlatform();
}

function emit() {
  window.dispatchEvent(new CustomEvent("nautilus-tracking"));
}

/** Transfer currently being tracked on this phone, if any. */
export function trackedTransferId(): string | null {
  return session?.transferId ?? null;
}

function save() {
  try {
    if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage unavailable */
  }
}

function load(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

async function requestToken(transferId: string): Promise<string | null> {
  const res = await fetch("/api/driver/tracking", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ transferId }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return typeof data.token === "string" ? data.token : null;
}

async function post(points: Point[]): Promise<{ ok: boolean; stop?: boolean }> {
  if (!session) return { ok: false };

  const url = `${window.location.origin}/api/driver/location`;
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${session.token}`,
  };

  if (isNativeApp()) {
    const res = await CapacitorHttp.post({ url, headers, data: { points } });
    const data = typeof res.data === "string" ? JSON.parse(res.data || "{}") : res.data;
    return { ok: res.status < 300, stop: data?.stop };
  }

  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({ points }),
    keepalive: true,
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, stop: data?.stop };
}

async function flush() {
  if (sending || !session || queue.length === 0) return;
  sending = true;
  lastFlushAt = Date.now();

  const batch = queue.slice(0, 200);

  try {
    const result = await post(batch);
    if (result.ok || result.stop) {
      queue = queue.slice(batch.length);
    }
    if (result.stop) {
      await stopTracking({ skipFlush: true });
    }
  } catch {
    // Offline or a network blip: keep the points and retry next time.
  } finally {
    sending = false;
  }
}

function enqueue(p: Point) {
  queue.push(p);
  if (queue.length > MAX_QUEUE) queue = queue.slice(-MAX_QUEUE);

  if (Date.now() - lastFlushAt >= SEND_EVERY_MS || queue.length >= 50) {
    void flush();
  }
}

// When the driver comes back to the app, send anything still waiting.
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void flush();
  });
}

async function startWatcher() {
  if (isNativeApp()) {
    if (watcherId) return;

    watcherId = await geo().addWatcher(
      {
        backgroundTitle: "Nautilus · transfer in progress",
        backgroundMessage:
          "Your location is shared with dispatch until you complete the transfer.",
        requestPermissions: true,
        stale: false,
        distanceFilter: 25,
      },
      (location, error) => {
        if (error) {
          if (error.code === "NOT_AUTHORIZED") {
            const open = window.confirm(
              "Location permission is needed to share your position with dispatch during transfers. Open settings?"
            );
            if (open) void geo().openSettings();
          }
          return;
        }
        if (!location) return;

        enqueue({
          lat: location.latitude,
          lng: location.longitude,
          accuracy: location.accuracy ?? null,
          speed: location.speed ?? null,
          heading: location.bearing ?? null,
          time: location.time ?? Date.now(),
        });
      }
    );
    return;
  }

  if (webWatchId !== null || !("geolocation" in navigator)) return;

  webWatchId = navigator.geolocation.watchPosition(
    (pos) =>
      enqueue({
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        accuracy: pos.coords.accuracy ?? null,
        speed: pos.coords.speed ?? null,
        heading: pos.coords.heading ?? null,
        time: pos.timestamp,
      }),
    () => {
      /* permission denied or unavailable */
    },
    { enableHighAccuracy: true, maximumAge: 10_000 }
  );
}

/** Start (or resume) tracking for a transfer the driver has started. */
export async function startTracking(transferId: string): Promise<boolean> {
  if (session?.transferId === transferId && (watcherId || webWatchId !== null)) {
    return true;
  }

  if (session && session.transferId !== transferId) {
    await stopTracking();
  }

  const stored = load();
  const token =
    stored?.transferId === transferId ? stored.token : await requestToken(transferId);

  if (!token) return false;

  session = { transferId, token };
  save();

  try {
    await startWatcher();
  } catch (err) {
    console.error("Could not start location tracking:", err);
    return false;
  }

  if (!flushTimer) {
    flushTimer = setInterval(() => void flush(), FLUSH_EVERY_MS);
  }

  emit();
  return true;
}

/** Stop tracking and send whatever is still queued. */
export async function stopTracking(options: { skipFlush?: boolean } = {}) {
  if (!options.skipFlush) await flush();

  if (watcherId) {
    await geo().removeWatcher({ id: watcherId }).catch(() => {});
    watcherId = null;
  }
  if (webWatchId !== null) {
    navigator.geolocation.clearWatch(webWatchId);
    webWatchId = null;
  }
  if (flushTimer) {
    clearInterval(flushTimer);
    flushTimer = null;
  }

  queue = [];
  session = null;
  save();
  emit();
}

/**
 * Keep tracking in line with the driver's transfers after the app
 * (re)opens: resume the one in progress, stop if none is.
 */
export async function syncTracking(inProgressTransferId: string | null) {
  if (inProgressTransferId) {
    await startTracking(inProgressTransferId);
  } else if (session || load()) {
    await stopTracking();
  }
}
