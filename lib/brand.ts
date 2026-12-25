import { CITY } from "./city";

export const BRAND = {
  name: "CivicFix",
  tagline: "Better Cities, One Report at a Time.",
  category: "Civic Reporting & Municipal Management Platform",
  developer: "Saad Ullah",
  description: `Report potholes, garbage, water and lighting problems in ${CITY.name} in English, Urdu or Roman Urdu, and track each one until it is resolved.`,
} as const;
