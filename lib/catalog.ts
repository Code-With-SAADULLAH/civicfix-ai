import type { Category, Department } from "./domain";

/**
 * Starting departments and categories. The same rows are inserted by
 * supabase/migrations/0002_catalog.sql; tests/sql.test.ts checks that they match.
 */
export const DEPARTMENTS: Department[] = [
  { id: "works", name: "Roads & Works", nameUr: "شعبہ تعمیرات" },
  { id: "waste", name: "Solid Waste Management", nameUr: "شعبہ صفائی" },
  { id: "water", name: "Water & Sanitation", nameUr: "شعبہ آب و نکاسی" },
  { id: "electrical", name: "Street Lighting", nameUr: "شعبہ برقیات" },
  { id: "horticulture", name: "Parks & Horticulture", nameUr: "شعبہ باغبانی" },
  { id: "enforcement", name: "Enforcement", nameUr: "شعبہ انفورسمنٹ" },
  { id: "services", name: "Citizen Services", nameUr: "شہری خدمات" },
];

export const CATEGORIES: Category[] = [
  { id: "roads", name: "Roads & potholes", nameUr: "سڑکیں اور گڑھے", departmentId: "works", defaultPriority: "medium", slaHours: 168, isActive: true, sortOrder: 1 },
  { id: "waste", name: "Garbage & waste", nameUr: "کچرا اور صفائی", departmentId: "waste", defaultPriority: "medium", slaHours: 48, isActive: true, sortOrder: 2 },
  { id: "water", name: "Water supply", nameUr: "پانی کی فراہمی", departmentId: "water", defaultPriority: "high", slaHours: 48, isActive: true, sortOrder: 3 },
  { id: "drainage", name: "Sewerage & drainage", nameUr: "سیوریج اور نکاسی آب", departmentId: "water", defaultPriority: "high", slaHours: 72, isActive: true, sortOrder: 4 },
  { id: "lighting", name: "Street lighting", nameUr: "اسٹریٹ لائٹس", departmentId: "electrical", defaultPriority: "medium", slaHours: 96, isActive: true, sortOrder: 5 },
  { id: "parks", name: "Parks & trees", nameUr: "پارک اور درخت", departmentId: "horticulture", defaultPriority: "low", slaHours: 168, isActive: true, sortOrder: 6 },
  { id: "encroachment", name: "Encroachment", nameUr: "تجاوزات", departmentId: "enforcement", defaultPriority: "low", slaHours: 240, isActive: true, sortOrder: 7 },
  { id: "other", name: "Other", nameUr: "دیگر", departmentId: "services", defaultPriority: "low", slaHours: 168, isActive: true, sortOrder: 8 },
];
