"use client";

import type { LayerGroup } from "leaflet";
import { Flame } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CITY } from "@/lib/city";
import type { Status } from "@/lib/domain";
import { mountMap, type MapHandle } from "./leaflet";

export type MapPoint = {
  id: string; lat: number; lng: number; title: string; meta: string; status: Status; statusLabel: string; href?: string;
};
export type MapHotspot = { lat: number; lng: number; radius: number; count: number; label: string };

const TONES = [
  { label: "New or in review", color: "#f47230", statuses: ["submitted", "in_review"] },
  { label: "Assigned or in progress", color: "#257de0", statuses: ["assigned", "in_progress"] },
  { label: "Resolved", color: "#00b894", statuses: ["resolved"] },
  { label: "Closed", color: "#7a8883", statuses: ["rejected"] },
];
const toneOf = (s: Status) => TONES.find((t) => t.statuses.includes(s))!.color;

/** Built with textContent because titles are written by the public. */
function popup(title: string, lines: string[], href?: string) {
  const root = document.createElement("div");
  const heading = document.createElement("strong");
  heading.textContent = title;
  heading.dir = "auto";
  heading.style.display = "block";
  root.append(heading);
  for (const line of lines) {
    const p = document.createElement("div");
    p.textContent = line;
    root.append(p);
  }
  if (href) {
    const a = document.createElement("a");
    a.href = href;
    a.textContent = "Open complaint";
    root.append(a);
  }
  return root;
}

export function ComplaintMap({ points, hotspots = [], className = "h-[28rem]", label, legend = true }: {
  points: MapPoint[]; hotspots?: MapHotspot[]; className?: string; label: string; legend?: boolean;
}) {
  const element = useRef<HTMLDivElement>(null);
  const [handle, setHandle] = useState<MapHandle | null>(null);
  const [failed, setFailed] = useState(false);
  const [showHotspots, setShowHotspots] = useState(true);

  useEffect(() => {
    const unmount = mountMap(element.current!, { preferCanvas: true }, setHandle, () => setFailed(true));
    return () => {
      unmount();
      setHandle(null);
    };
  }, []);

  useEffect(() => {
    if (!handle) return;
    const { L, map } = handle;
    const group: LayerGroup = L.layerGroup().addTo(map);
    if (showHotspots) {
      for (const h of hotspots) {
        L.circle([h.lat, h.lng], { radius: h.radius + 80, color: "#b3261e", weight: 1.5, fillColor: "#e2553d", fillOpacity: 0.16 })
          .bindPopup(() => popup(`${h.count} complaints close together`, [h.label]))
          .addTo(group);
      }
    }
    for (const p of points) {
      L.circleMarker([p.lat, p.lng], { radius: 7, color: "#ffffff", weight: 2, fillColor: toneOf(p.status), fillOpacity: 1 })
        .bindPopup(() => popup(p.title, [p.meta, p.statusLabel], p.href))
        .addTo(group);
    }
    return () => void group.remove();
  }, [handle, points, hotspots, showHotspots]);

  useEffect(() => {
    if (!handle) return;
    const { L, map } = handle;
    if (points.length === 1) map.setView([points[0].lat, points[0].lng], 16);
    else if (points.length) map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])), { padding: [24, 24], maxZoom: 15 });
    else map.setView([CITY.center.lat, CITY.center.lng], CITY.zoom);
  }, [handle, points]);

  const used = TONES.filter((t) => points.some((p) => t.statuses.includes(p.status)));
  return (
    <div>
      <div className="relative isolate overflow-hidden rounded-lg">
        <div ref={element} role="region" aria-label={label} className={className} />
        {failed && (
          <p role="alert" className="absolute inset-0 grid place-items-center bg-[#dfe8e4] p-6 text-center">
            The map could not load. Check your connection and reload the page.
          </p>
        )}
        {hotspots.length > 0 && (
          <button
            type="button"
            aria-pressed={showHotspots}
            onClick={() => setShowHotspots((v) => !v)}
            className="absolute top-3 right-3 z-10 inline-flex min-h-10 items-center gap-2 rounded-md bg-white px-3 text-sm font-semibold shadow-md hover:bg-brand-50"
          >
            <Flame aria-hidden className="size-4 text-[#b3261e]" />
            {showHotspots ? "Hide hotspots" : "Show hotspots"}
          </button>
        )}
      </div>
      {legend && used.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted">
          {used.map((t) => (
            <li key={t.label} className="flex items-center gap-2">
              <span aria-hidden className="size-3 rounded-full" style={{ background: t.color }} />
              {t.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
