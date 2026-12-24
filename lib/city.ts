/**
 * Everything specific to the city the platform is deployed for.
 * To run CivicFix for another city, change this file only.
 *
 * Area centres are approximate service-area centroids used to label a pin with
 * its nearest area. They are not official administrative boundaries.
 */
export const CITY = {
  name: "Lahore",
  nameUr: "لاہور",
  timeZone: "Asia/Karachi",
  center: { lat: 31.5204, lng: 74.3387 },
  zoom: 12,
  bounds: { south: 31.2, west: 74.0, north: 31.75, east: 74.65 },
} as const;

export type Area = { id: string; name: string; nameUr: string; lat: number; lng: number };

export const AREAS: Area[] = [
  { id: "gulberg", name: "Gulberg", nameUr: "گلبرگ", lat: 31.5102, lng: 74.3441 },
  { id: "model-town", name: "Model Town", nameUr: "ماڈل ٹاؤن", lat: 31.4834, lng: 74.323 },
  { id: "johar-town", name: "Johar Town", nameUr: "جوہر ٹاؤن", lat: 31.4697, lng: 74.2728 },
  { id: "iqbal-town", name: "Allama Iqbal Town", nameUr: "علامہ اقبال ٹاؤن", lat: 31.511, lng: 74.287 },
  { id: "samanabad", name: "Samanabad", nameUr: "سمن آباد", lat: 31.533, lng: 74.3 },
  { id: "walled-city", name: "Walled City", nameUr: "اندرون شہر", lat: 31.582, lng: 74.315 },
  { id: "shahdara", name: "Shahdara", nameUr: "شاہدرہ", lat: 31.621, lng: 74.287 },
  { id: "shalimar", name: "Shalimar", nameUr: "شالیمار", lat: 31.585, lng: 74.382 },
  { id: "mughalpura", name: "Mughalpura", nameUr: "مغلپورہ", lat: 31.564, lng: 74.368 },
  { id: "cantt", name: "Lahore Cantt", nameUr: "لاہور کینٹ", lat: 31.515, lng: 74.39 },
  { id: "dha", name: "DHA", nameUr: "ڈی ایچ اے", lat: 31.47, lng: 74.408 },
  { id: "kot-lakhpat", name: "Kot Lakhpat", nameUr: "کوٹ لکھپت", lat: 31.456, lng: 74.348 },
  { id: "township", name: "Township", nameUr: "ٹاؤن شپ", lat: 31.448, lng: 74.306 },
];

export function isInCity(lat: number, lng: number) {
  const b = CITY.bounds;
  return lat >= b.south && lat <= b.north && lng >= b.west && lng <= b.east;
}

export function distanceMeters(aLat: number, aLng: number, bLat: number, bLng: number) {
  const rad = Math.PI / 180;
  const dLat = (bLat - aLat) * rad;
  const dLng = (bLng - aLng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

export function nearestArea(lat: number, lng: number): Area {
  return AREAS.reduce((best, area) =>
    distanceMeters(lat, lng, area.lat, area.lng) < distanceMeters(lat, lng, best.lat, best.lng)
      ? area
      : best,
  );
}

export const areaName = (id: string) => AREAS.find((a) => a.id === id)?.name ?? id;
