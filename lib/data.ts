import "server-only";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { cache } from "react";
import { assertConfigured, isDemoMode, isPublicDemo } from "./config";
import type { Complaint, User } from "./domain";
import { demoStore } from "./store/demo";
import { supabaseStore } from "./store/supabase";

export const store = isDemoMode ? demoStore : supabaseStore;

/** The signed-in user, read once per request. Null for visitors. */
export const getViewer = cache(async (): Promise<User | null> => {
  assertConfigured();
  await io();
  return store.getCurrentUser();
});

export async function requireUser(next?: string): Promise<User> {
  const user = await getViewer();
  if (!user) redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await getViewer();
  if (user?.role !== "admin") redirect("/admin/login");
  return user;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

/** A complaint only if this user may see it; otherwise null, the same as if it did not exist. */
export async function getVisibleComplaint(user: User, id: string): Promise<Complaint | null> {
  if (!isUuid(id)) return null;
  const complaint = await store.getComplaint(id);
  return complaint && (user.role === "admin" || complaint.citizenId === user.id) ? complaint : null;
}

/**
 * Where to load a complaint's photo from. Call it only after getVisibleComplaint or requireAdmin.
 * On Vercel the image route is a separate function that cannot see the hosted demo's temporary files, so there
 * the page carries the photo itself.
 */
export async function photoSrc(complaint: Complaint): Promise<string | null> {
  if (!complaint.hasImage) return null;
  if (!isPublicDemo) return `/api/complaints/${complaint.id}/image`;
  const image = await store.getImage(complaint);
  return image && "bytes" in image ? `data:${image.type};base64,${image.bytes.toString("base64")}` : null;
}

/** Categories, departments and lookups by id, read once per request. */
export const getCatalog = cache(async () => {
  assertConfigured();
  await io();
  const [categories, departments] = await Promise.all([store.listCategories(), store.listDepartments()]);
  return {
    categories,
    departments,
    category: (id: string) => categories.find((c) => c.id === id),
    department: (id: string | null) => departments.find((d) => d.id === id),
  };
});

/** What the public may see of every complaint, read once per request. */
export const getPublicComplaints = cache(async () => {
  assertConfigured();
  await io();
  return store.listPublic();
});
