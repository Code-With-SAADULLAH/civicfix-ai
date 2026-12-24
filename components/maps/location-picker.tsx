"use client";

import type { Marker } from "leaflet";
import { LocateFixed } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AREAS, CITY, isInCity, nearestArea } from "@/lib/city";
import { mountMap, type MapHandle } from "./leaflet";

export type Location = { lat: number; lng: number };

/** Three ways to set the pin: tap the map, use the device's position, or choose an area from the list. */
export function LocationPicker({ value, onChange }: { value: Location | null; onChange: (l: Location) => void }) {
  const element = useRef<HTMLDivElement>(null);
  const marker = useRef<Marker | null>(null);
  const [handle, setHandle] = useState<MapHandle | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  const pick = useRef<(l: Location) => void>(() => {});
  useEffect(() => {
    pick.current = ({ lat, lng }) => {
      if (!isInCity(lat, lng)) {
        setMessage(`That place is outside ${CITY.name}. Choose a point inside the city.`);
        return;
      }
      setMessage(null);
      onChange({ lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) });
    };
  });

  useEffect(() => {
    const unmount = mountMap(
      element.current!,
      {},
      (h) => {
        h.map.on("click", (e) => pick.current(e.latlng));
        setHandle(h);
      },
      () => setMessage("The map could not load. Choose your area from the list instead."),
    );
    return () => {
      unmount();
      marker.current = null;
      setHandle(null);
    };
  }, []);

  useEffect(() => {
    if (!handle || !value) return;
    const { L, map } = handle;
    if (!marker.current) {
      const icon = L.divIcon({
        className: "",
        iconSize: [34, 42],
        iconAnchor: [17, 40],
        html: '<svg viewBox="0 0 34 42" width="34" height="42"><path d="M17 1C8.200 1 1 8 1 16.700 1 28.500 17 41 17 41s16-12.500 16-24.300C33 8 25.800 1 17 1Z" fill="#ff6f59" stroke="#fff" stroke-width="2"/><circle cx="17" cy="16.500" r="5.500" fill="#14211e"/></svg>',
      });
      marker.current = L.marker([value.lat, value.lng], { icon, draggable: true, title: "Problem location", alt: "Problem location" }).addTo(map);
      marker.current.on("dragend", () => pick.current(marker.current!.getLatLng()));
    }
    marker.current.setLatLng([value.lat, value.lng]);
    if (!map.getBounds().pad(-0.1).contains([value.lat, value.lng]) || map.getZoom() < 14) {
      map.setView([value.lat, value.lng], Math.max(map.getZoom(), 15));
    }
  }, [handle, value]);

  function locate() {
    if (!navigator.geolocation) return setMessage("This device cannot share its position. Tap the map instead.");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        pick.current({ lat: coords.latitude, lng: coords.longitude });
      },
      () => {
        setLocating(false);
        setMessage("We could not get your position. Tap the map or choose your area from the list.");
      },
      { enableHighAccuracy: true, timeout: 12_000 },
    );
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <button type="button" onClick={locate} disabled={locating} className="btn-outline">
          <LocateFixed aria-hidden className="size-4" />
          {locating ? "Finding you…" : "Use my location"}
        </button>
        <div className="min-w-48 flex-1">
          <label htmlFor="area-select" className="sr-only">Choose an area</label>
          <select
            id="area-select"
            className="input"
            value={value ? nearestArea(value.lat, value.lng).id : ""}
            onChange={(e) => {
              const area = AREAS.find((a) => a.id === e.target.value);
              if (area) pick.current(area);
            }}
          >
            <option value="" disabled>Or choose an area…</option>
            {AREAS.map((a) => <option key={a.id} value={a.id}>{a.name} · {a.nameUr}</option>)}
          </select>
        </div>
      </div>
      <div ref={element} role="region" aria-label="Map for choosing the problem location" className="isolate h-80 overflow-hidden rounded-lg border border-line" />
      <p role="status" className={`mt-2 text-sm ${message ? "font-medium text-[#9b2415]" : "text-muted"}`}>
        {message ?? (value ? `Pin set near ${nearestArea(value.lat, value.lng).name}. Drag it to the exact spot.` : "Tap the map where the problem is.")}
      </p>
    </div>
  );
}
