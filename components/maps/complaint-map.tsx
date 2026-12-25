"use client";

import type { CircleMarker, LayerGroup } from "leaflet";
import { Flame } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { CitizenText, cx } from "@/components/ui";
import { CITY } from "@/lib/city";
import type { Status } from "@/lib/domain";
import { mountMap, type MapHandle } from "./leaflet";

export type MapPoint = {
  id: string; lat: number; lng: number; title: string; meta: string; status: Status; statusLabel: string; critical: boolean; href?: string;
};
export type MapHotspot = { lat: number; lng: number; radius: number; count: number; label: string };

const TONES = [
  { label: "New or under review", color: "#d97f06", statuses: ["submitted", "in_review"] },
  { label: "Assigned or in progress", color: "#2f6fd0", statuses: ["assigned", "in_progress"] },
  { label: "Resolved", color: "#0f9f84", statuses: ["resolved"] },
  { label: "Closed", color: "#6f7d92", statuses: ["rejected"] },
];
const toneOf = (s: Status) => TONES.find((t) => t.statuses.includes(s))!;
const CRITICAL = "#b42318";
const LIST_LIMIT = 100;

/** Built with textContent because titles are written by the public. */
function popup(title: string, lines: string[], status?: { label: string; color: string }, href?: string) {
  const root = document.createElement("div");
  const heading = document.createElement("strong");
  heading.textContent = title;
  heading.dir = "auto";
  heading.style.cssText = "display:block;font-size:15px";
  root.append(heading);
  for (const line of lines) {
    const p = document.createElement("div");
    p.textContent = line;
    p.style.cssText = "color:#526077;margin-top:2px";
    root.append(p);
  }
  if (status) {
    const p = document.createElement("div");
    p.style.cssText = "display:flex;align-items:center;gap:6px;margin-top:8px;font-weight:600";
    const dot = document.createElement("span");
    dot.style.cssText = `width:10px;height:10px;border-radius:50%;background:${status.color}`;
    p.append(dot, status.label);
    root.append(p);
  }
  if (href) {
    const a = document.createElement("a");
    a.href = href;
    a.textContent = "Open complaint";
    a.style.cssText = "display:inline-block;margin-top:8px";
    root.append(a);
  }
  return root;
}

/** `list` adds a panel beside the map with the same complaints, so they can be read and reached without the map. */
export function ComplaintMap({ points, hotspots = [], className = "h-[28rem]", label, legend = true, list = false }: {
  points: MapPoint[]; hotspots?: MapHotspot[]; className?: string; label: string; legend?: boolean; list?: boolean;
}) {
  const element = useRef<HTMLDivElement>(null);
  const markers = useRef(new Map<string, CircleMarker>());
  const [handle, setHandle] = useState<MapHandle | null>(null);
  const [failed, setFailed] = useState(false);
  const [showHotspots, setShowHotspots] = useState(true);
  const [hidden, setHidden] = useState<string[]>([]);
  const visible = useMemo(() => points.filter((p) => !hidden.includes(toneOf(p.status).label)), [points, hidden]);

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
    const byId = markers.current;
    if (showHotspots) {
      for (const h of hotspots) {
        const open = () => popup(`${h.count} complaints close together`, [h.label]);
        L.circle([h.lat, h.lng], { radius: h.radius + 80, color: CRITICAL, weight: 1.5, dashArray: "5 4", fillColor: CRITICAL, fillOpacity: 0.12 })
          .bindPopup(open)
          .addTo(group);
        // The count sits on the rim, where it does not cover the complaints inside.
        const north = h.lat + (h.radius + 80) / 111_000;
        L.marker([north, h.lng], {
          icon: L.divIcon({ className: "hotspot-count", html: String(h.count), iconSize: [28, 28] }),
          title: `Hotspot: ${h.count} complaints`, alt: `Hotspot: ${h.count} complaints`,
        }).bindPopup(open).addTo(group);
      }
    }
    for (const p of visible) {
      const tone = toneOf(p.status);
      const marker = L.circleMarker([p.lat, p.lng], {
        radius: p.critical ? 9 : 7, color: p.critical ? CRITICAL : "#ffffff", weight: p.critical ? 3 : 2, fillColor: tone.color, fillOpacity: 1,
      })
        .bindPopup(() => popup(p.title, [p.meta], { label: p.critical ? `${p.statusLabel}, critical` : p.statusLabel, color: tone.color }, p.href))
        .addTo(group);
      byId.set(p.id, marker);
    }
    return () => {
      byId.clear();
      group.remove();
    };
  }, [handle, visible, hotspots, showHotspots]);

  useEffect(() => {
    if (!handle) return;
    const { L, map } = handle;
    if (points.length === 1) map.setView([points[0].lat, points[0].lng], 16);
    else if (points.length) map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])), { padding: [24, 24], maxZoom: 15 });
    else map.setView([CITY.center.lat, CITY.center.lng], CITY.zoom);
  }, [handle, points]);

  function focus(p: MapPoint) {
    if (!handle) return;
    handle.map.setView([p.lat, p.lng], Math.max(handle.map.getZoom(), 15), { animate: false });
    markers.current.get(p.id)?.openPopup();
    // On a phone the list is below the map, so bring the map back into view.
    element.current?.scrollIntoView({ block: "nearest" });
  }

  const used = TONES.filter((t) => points.some((p) => t.statuses.includes(p.status)));
  return (
    <div className={cx(list && "overflow-hidden rounded-lg border border-line bg-white lg:grid lg:grid-cols-[minmax(0,1fr)_21rem]")}>
      <div className="min-w-0">
        <div className={cx("relative isolate overflow-hidden", !list && "rounded-md")}>
          <div ref={element} role="region" aria-label={label} className={className} />
          {failed && (
            <p role="alert" className="absolute inset-0 grid place-items-center bg-[#e3e9f0] p-6 text-center">
              The map could not load. Check your connection and reload the page.
            </p>
          )}
          {hotspots.length > 0 && (
            <button
              type="button"
              aria-pressed={showHotspots}
              onClick={() => setShowHotspots((v) => !v)}
              className="absolute top-3 right-3 z-10 inline-flex min-h-10 items-center gap-2 rounded-md border border-line bg-white px-3 text-sm font-semibold shadow-sm hover:bg-canvas"
            >
              <Flame aria-hidden className="size-4 text-danger" />
              {showHotspots ? "Hide hotspots" : "Show hotspots"}
            </button>
          )}
        </div>
        {legend && used.length > 0 && (
          <div className={cx("flex flex-wrap items-center gap-x-1 gap-y-1 text-sm", list ? "border-t border-line px-2 py-2" : "pt-2")}>
            {used.map((t) => {
              const on = !hidden.includes(t.label);
              return (
                <button
                  key={t.label} type="button" aria-pressed={on} title={on ? "Hide on the map" : "Show on the map"}
                  onClick={() => setHidden((v) => (on ? [...v, t.label] : v.filter((x) => x !== t.label)))}
                  className={cx("inline-flex min-h-9 items-center gap-2 rounded-md px-2 hover:bg-canvas", !on && "text-muted line-through")}
                >
                  <span aria-hidden className="size-3 rounded-full border-2" style={{ background: on ? t.color : "transparent", borderColor: t.color }} />
                  {t.label}
                </button>
              );
            })}
            {points.some((p) => p.critical) && (
              <span className="inline-flex min-h-9 items-center gap-2 px-2">
                <span aria-hidden className="size-3.5 rounded-full border-[3px] border-danger" />Critical
              </span>
            )}
          </div>
        )}
      </div>
      {list && (
        <div className="relative border-t border-line max-lg:h-80 lg:border-t-0 lg:border-l">
          <div className="absolute inset-0 flex flex-col">
            <h2 className="border-b border-line px-4 py-3 font-semibold">
              On the map <span className="font-normal text-muted tabular-nums">{visible.length}</span>
            </h2>
            {visible.length ? (
              <ul className="min-h-0 flex-1 divide-y divide-line overflow-y-auto">
                {visible.slice(0, LIST_LIMIT).map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => focus(p)} className="block w-full px-4 py-3 text-left -outline-offset-4 hover:bg-canvas">
                      <span className="block font-medium"><CitizenText>{p.title}</CitizenText></span>
                      <span className="mt-0.5 block text-sm text-muted">{p.meta}</span>
                      <span className="mt-1 flex items-center gap-1.5 text-sm">
                        <span aria-hidden className="size-2.5 rounded-full" style={{ background: toneOf(p.status).color }} />
                        {p.statusLabel}{p.critical && <strong className="text-danger">Critical</strong>}
                      </span>
                    </button>
                  </li>
                ))}
                {visible.length > LIST_LIMIT && <li className="px-4 py-3 text-sm text-muted">Showing the first {LIST_LIMIT}. Filter by area or category to see fewer.</li>}
              </ul>
            ) : (
              <p className="px-4 py-6 text-muted">No complaints match. Change the filters or turn a status back on.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
