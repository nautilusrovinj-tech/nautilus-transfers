"use client";

import "maplibre-gl/dist/maplibre-gl.css";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";

import { createClient } from "@/lib/supabase/client";
import { hhmm } from "@/lib/dispatch/insights";
import { Transfer } from "@/types/transfer";

interface Track {
  transfer_id: string;
  driver_id: string;
  distance_km: number;
  last_lat: number | null;
  last_lng: number | null;
  last_speed: number | null;
  last_at: string | null;
}

interface Props {
  /** Transfers currently "In Progress". */
  transfers: Transfer[];
  getDriverName: (id: string) => string;
}

const ROVINJ: [number, number] = [13.638, 45.081];
const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";

function initials(name: string) {
  return (
    name
      .split(" ")
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "?"
  );
}

function ago(iso: string | null, now: number) {
  if (!iso) return "no position yet";
  const mins = Math.round((now - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  return `${Math.floor(mins / 60)} h ago`;
}

/**
 * Live positions of drivers on transfers in progress.
 * Updates in real time from Supabase (transfer_tracks).
 */
export default function LiveMap({ transfers, getDriverName }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Map<string, Marker>>(new Map());
  const fittedRef = useRef(false);
  const [tracks, setTracks] = useState<Record<string, Track>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const ids = useMemo(() => transfers.map((t) => t.id).sort().join(","), [transfers]);

  // Load + subscribe to live positions.
  useEffect(() => {
    if (!ids) return;
    const supabase = createClient();
    const idList = ids.split(",");

    void supabase
      .from("transfer_tracks")
      .select("*")
      .in("transfer_id", idList)
      .then(({ data }) => {
        const next: Record<string, Track> = {};
        (data ?? []).forEach((t: Track) => (next[t.transfer_id] = t));
        setTracks(next);
      });

    const channel = supabase
      .channel("dispatch-live-map")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "transfer_tracks" },
        (payload) => {
          const row = payload.new as Track;
          if (row?.transfer_id && idList.includes(row.transfer_id)) {
            setTracks((prev) => ({ ...prev, [row.transfer_id]: row }));
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [ids]);

  // Refresh "x min ago" labels.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  // Create the map once.
  useEffect(() => {
    let cancelled = false;

    void import("maplibre-gl").then((maplibregl) => {
      if (cancelled || !containerRef.current || mapRef.current) return;

      // Load the tile worker from our own domain (see scripts/copy-maplibre-worker.mjs).
      maplibregl.setWorkerUrl(`${window.location.origin}/maplibre/maplibre-gl-worker.js`);

      const map = new maplibregl.Map({
        container: containerRef.current,
        style: MAP_STYLE,
        center: ROVINJ,
        zoom: 9,
        attributionControl: { compact: true },
      });
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
      map.on("error", (e) => console.warn("Live map:", e.error?.message ?? e));
      mapRef.current = map;
    });

    const markers = markersRef.current;

    return () => {
      cancelled = true;
      markers.forEach((m) => m.remove());
      markers.clear();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // Place / move markers.
  useEffect(() => {
    let cancelled = false;

    void import("maplibre-gl").then((maplibregl) => {
      const map = mapRef.current;
      if (cancelled || !map) return;

      const live = transfers.filter((t) => {
        const tr = tracks[t.id];
        return tr?.last_lat != null && tr?.last_lng != null;
      });

      // Remove markers for transfers no longer live.
      markersRef.current.forEach((marker, id) => {
        if (!live.some((t) => t.id === id)) {
          marker.remove();
          markersRef.current.delete(id);
        }
      });

      live.forEach((t) => {
        const tr = tracks[t.id];
        const pos: [number, number] = [tr.last_lng as number, tr.last_lat as number];
        const existing = markersRef.current.get(t.id);

        if (existing) {
          existing.setLngLat(pos);
          return;
        }

        const el = document.createElement("button");
        el.type = "button";
        el.setAttribute("aria-label", `${getDriverName(t.driverId) || "Driver"} position`);
        el.className =
          "flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#0B1F33] text-xs font-bold text-white shadow-lg";
        el.textContent = initials(getDriverName(t.driverId) || t.driver || "");
        el.addEventListener("click", () => setSelected(t.id));

        const marker = new maplibregl.Marker({ element: el }).setLngLat(pos).addTo(map);
        markersRef.current.set(t.id, marker);
      });

      // Fit to all drivers the first time we have positions.
      if (live.length && !fittedRef.current) {
        fittedRef.current = true;
        const bounds = new maplibregl.LngLatBounds();
        live.forEach((t) =>
          bounds.extend([tracks[t.id].last_lng as number, tracks[t.id].last_lat as number])
        );
        map.fitBounds(bounds, { padding: 60, maxZoom: 13, duration: 0 });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [tracks, transfers, getDriverName]);

  // Route line for the selected transfer.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const clear = () => {
      if (map.getLayer("route")) map.removeLayer("route");
      if (map.getSource("route")) map.removeSource("route");
    };

    if (!selected) {
      clear();
      return;
    }

    let cancelled = false;
    void createClient()
      .from("driver_locations")
      .select("lat,lng")
      .eq("transfer_id", selected)
      .order("recorded_at", { ascending: true })
      .limit(5000)
      .then(({ data }) => {
        if (cancelled || !data?.length) return;
        clear();
        map.addSource("route", {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: {
              type: "LineString",
              coordinates: data.map((p) => [p.lng, p.lat]),
            },
          },
        });
        map.addLayer({
          id: "route",
          type: "line",
          source: "route",
          paint: { "line-color": "#0E7C7B", "line-width": 4, "line-opacity": 0.85 },
          layout: { "line-cap": "round", "line-join": "round" },
        });
      });

    return () => {
      cancelled = true;
    };
  }, [selected, tracks]);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
        <h2 className="font-heading text-base font-semibold text-slate-900">
          Live map
        </h2>
        <span className="text-xs text-slate-500">
          {transfers.length} transfer{transfers.length !== 1 ? "s" : ""} in progress
        </span>
      </div>

      <div className="flex flex-col lg:flex-row">
        <div ref={containerRef} className="h-80 w-full lg:h-96 lg:flex-1" />

        <ul className="divide-y divide-slate-100 lg:w-72 lg:border-l lg:border-slate-200">
          {transfers.map((t) => {
            const tr = tracks[t.id];
            const active = selected === t.id;

            return (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => {
                    setSelected(active ? null : t.id);
                    if (tr?.last_lat != null && tr?.last_lng != null) {
                      mapRef.current?.flyTo({ center: [tr.last_lng, tr.last_lat], zoom: 13 });
                    }
                  }}
                  aria-pressed={active}
                  className={`w-full px-4 py-3 text-left text-sm transition hover:bg-slate-50 ${
                    active ? "bg-brand-soft" : ""
                  }`}
                >
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate font-semibold text-slate-900">
                      {getDriverName(t.driverId) || t.driver || "Driver"}
                    </span>
                    <span className="shrink-0 text-xs text-slate-500 tabular">
                      {hhmm(t.time)}
                    </span>
                  </span>
                  <span className="block truncate text-xs text-slate-600">
                    {t.pickup} → {t.destination}
                  </span>
                  <span
                    className={`mt-1 block text-xs ${
                      tr?.last_at &&
                      now - new Date(tr.last_at).getTime() > 5 * 60000
                        ? "font-semibold text-amber-800"
                        : "text-slate-500"
                    }`}
                  >
                    {ago(tr?.last_at ?? null, now)}
                    {tr ? ` · ${Number(tr.distance_km).toFixed(1)} km` : ""}
                    {tr?.last_speed != null && tr.last_speed > 1
                      ? ` · ${Math.round(tr.last_speed * 3.6)} km/h`
                      : ""}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
