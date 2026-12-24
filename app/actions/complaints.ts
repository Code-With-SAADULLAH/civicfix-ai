"use server";

import { createHash } from "node:crypto";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { analyzeComplaint } from "@/lib/ai";
import { detectLanguage } from "@/lib/ai/language";
import { isInCity, nearestArea } from "@/lib/city";
import { getCatalog, requireUser, store } from "@/lib/data";
import { UserError, type Analysis } from "@/lib/domain";
import { findDuplicates } from "@/lib/duplicates";
import { formatRelative } from "@/lib/format";
import { readImage } from "@/lib/image";
import { rateLimit } from "@/lib/rate-limit";
import { readToken, signToken } from "@/lib/secret";

const description = z
  .string()
  .trim()
  .min(10, "Describe the problem in at least 10 characters.")
  .max(2000, "Use at most 2,000 characters.");

const messageOf = (error: unknown) => {
  if (error instanceof UserError) return error.message;
  console.error(error);
  return "Something went wrong on our side. Your text is still here; try again in a moment.";
};

type Draft = Awaited<ReturnType<typeof readDraft>>;
async function readDraft(form: FormData) {
  const parsed = description.safeParse(form.get("description"));
  if (!parsed.success) throw new UserError(parsed.error.issues[0].message);
  return { description: parsed.data, image: await readImage(form.get("image")) };
}

/** Ties an analysis to the exact text, photo and user it was made for. */
const fingerprint = (userId: string, { description, image }: Draft) =>
  createHash("sha256").update(userId).update("\0").update(description).update("\0").update(image?.bytes ?? "").digest("hex");

async function activeCategories() {
  return (await getCatalog()).categories.filter((c) => c.isActive);
}

export type AnalyzeResult =
  | { ok: true; analysis: Analysis; token: string; degraded: boolean; hadPhoto: boolean }
  | { ok: false; error: string };

export async function analyzeDraft(form: FormData): Promise<AnalyzeResult> {
  const user = await requireUser("/report");
  try {
    rateLimit(`analyze:${user.id}`, 20, 3_600_000, "You have used the analysis many times this hour. Choose the category yourself and submit.");
    const draft = await readDraft(form);
    const { analysis, degraded } = await analyzeComplaint(draft.description, draft.image, await activeCategories());
    const token = signToken("analysis", { analysis, for: fingerprint(user.id, draft) }, 3600);
    return { ok: true, analysis, token, degraded, hadPhoto: Boolean(draft.image) };
  } catch (error) {
    return { ok: false, error: messageOf(error) };
  }
}

export type NearbyReport = { id: string; title: string; distance: number; reported: string };

export async function findNearby(input: { lat: number; lng: number; categoryId: string; description: string }): Promise<NearbyReport[]> {
  await requireUser("/report");
  if (!isInCity(Number(input.lat), Number(input.lng))) return [];
  const matches = findDuplicates(
    { ...input, description: String(input.description).slice(0, 2000) },
    await store.listPublic(),
  );
  return matches.slice(0, 3).map(({ item, distance }) => ({
    id: item.id, title: item.title, distance: Math.round(distance), reported: formatRelative(item.createdAt),
  }));
}

const Submission = z.object({
  title: z.string().trim().min(3, "Give the complaint a short title.").max(120, "Use at most 120 characters for the title."),
  categoryId: z.string().min(1, "Choose a category."),
  lat: z.coerce.number("Choose the location on the map."),
  lng: z.coerce.number("Choose the location on the map."),
  address: z.string().trim().max(200, "Use at most 200 characters for the address."),
});

export async function submitComplaint(form: FormData): Promise<{ error: string }> {
  const user = await requireUser("/report");
  let id: string;
  try {
    rateLimit(`submit:${user.id}`, 15, 24 * 3_600_000, "You have reached today's limit of 15 complaints. Try again tomorrow.");
    const draft = await readDraft(form);
    if (!form.get("lat") || !form.get("lng")) throw new UserError("Choose the location on the map.");
    const parsed = Submission.safeParse(Object.fromEntries(form));
    if (!parsed.success) throw new UserError(parsed.error.issues[0].message);
    const { title, categoryId, lat, lng, address } = parsed.data;
    if (!isInCity(lat, lng)) throw new UserError("Choose a location inside the city.");
    const categories = await activeCategories();
    if (!categories.some((c) => c.id === categoryId)) throw new UserError("Choose a category from the list.");

    // Reuse the analysis the citizen saw if nothing changed since; otherwise analyse again.
    const signed = readToken<{ analysis: Analysis; for: string }>("analysis", String(form.get("token") ?? ""));
    const ai =
      signed?.for === fingerprint(user.id, draft)
        ? signed.analysis
        : (await analyzeComplaint(draft.description, draft.image, categories)).analysis;

    const complaint = await store.createComplaint(user, {
      title, categoryId, lat, lng, address,
      description: draft.description,
      language: detectLanguage(draft.description),
      priority: ai.priority,
      area: nearestArea(lat, lng).id,
      image: draft.image,
      ai,
    });
    id = complaint.id;
  } catch (error) {
    return { error: messageOf(error) };
  }
  redirect(`/complaints/${id}?submitted=1`);
}

export async function markNotificationsRead() {
  const user = await requireUser("/notifications");
  await store.markNotificationsRead(user.id);
  refresh();
}
