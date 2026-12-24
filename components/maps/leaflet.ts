import type * as Leaflet from "leaflet";
import "leaflet/dist/leaflet.css";
import { CITY } from "@/lib/city";

export type MapHandle = { L: typeof Leaflet; map: Leaflet.Map };

/**
 * Creates a map and returns the function that removes it. Leaflet touches `window` when it loads,
 * so it is imported here, in the browser. If cleanup runs before the import finishes, no map is
 * created at all: Leaflet refuses to use the same element twice.
 */
export function mountMap(
  element: HTMLElement,
  options: Leaflet.MapOptions,
  onReady: (handle: MapHandle) => void,
  onError: () => void,
) {
  let cancelled = false;
  let map: Leaflet.Map | undefined;
  import("leaflet")
    .then((mod) => {
      if (cancelled) return;
      const L = (mod.default ?? mod) as typeof Leaflet;
      map = L.map(element, { scrollWheelZoom: false, ...options }).setView([CITY.center.lat, CITY.center.lng], CITY.zoom);
      // Wheel zoom only after a click, so the map does not trap someone scrolling the page.
      map.on("focus click", () => map?.scrollWheelZoom.enable());
      map.on("blur mouseout", () => map?.scrollWheelZoom.disable());
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      onReady({ L, map });
    })
    .catch((error) => {
      console.error("Map failed to load", error);
      if (!cancelled) onError();
    });
  return () => {
    cancelled = true;
    map?.remove();
  };
}
