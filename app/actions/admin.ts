"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { buildStats, isPeriod, PERIODS, type Insight } from "@/lib/analytics";
import { hasClaude } from "@/lib/config";
import { getCatalog, isUuid, requireAdmin, store } from "@/lib/data";
import { PRIORITIES, STATUS_META, STATUSES, TRANSITIONS, UserError } from "@/lib/domain";
import { loadPeriod } from "@/lib/period";
import { rateLimit } from "@/lib/rate-limit";

export type ActionState = { ok?: string; error?: string };

const fail = (error: unknown): ActionState => {
  if (error instanceof UserError) return { error: error.message };
  console.error(error);
  return { error: "The change was not saved. Try again in a moment." };
};

const Update = z.object({
  status: z.enum(STATUSES),
  priority: z.enum(PRIORITIES),
  categoryId: z.string().min(1),
  departmentId: z.string(),
  officerId: z.string(),
  note: z.string().trim().max(1000, "Use at most 1,000 characters in the note."),
  notePublic: z.literal("on").optional(),
});

export async function updateComplaint(id: string, _state: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  try {
    if (!isUuid(id)) throw new UserError("That complaint no longer exists.");
    const parsed = Update.safeParse(Object.fromEntries(form));
    if (!parsed.success) throw new UserError(parsed.error.issues[0].message);
    const v = parsed.data;
    const [current, catalog, officers] = await Promise.all([store.getComplaint(id), getCatalog(), store.listOfficers()]);
    if (!current) throw new UserError("That complaint no longer exists.");

    const departmentId = v.departmentId || null;
    const officerId = v.officerId || null;
    if (!catalog.category(v.categoryId)) throw new UserError("Choose a category from the list.");
    if (departmentId && !catalog.department(departmentId)) throw new UserError("Choose a department from the list.");
    if (officerId && officers.find((o) => o.id === officerId)?.departmentId !== departmentId) {
      throw new UserError("That crew belongs to another department. Choose a crew from the selected department.");
    }
    if (v.status !== current.status && !TRANSITIONS[current.status].includes(v.status)) {
      throw new UserError(`A complaint cannot move from ${STATUS_META[current.status].label} to ${STATUS_META[v.status].label}.`);
    }
    if (["assigned", "in_progress"].includes(v.status) && !departmentId) {
      throw new UserError("Choose a department before assigning or starting work.");
    }
    if (v.status === "rejected" && current.status !== "rejected" && !(v.note && v.notePublic)) {
      throw new UserError("Tell the citizen why: write a note and tick “Send to the citizen”.");
    }

    const patch = {
      ...(v.status !== current.status && { status: v.status }),
      ...(v.priority !== current.priority && { priority: v.priority }),
      ...(v.categoryId !== current.categoryId && { categoryId: v.categoryId }),
      ...(departmentId !== current.departmentId && { departmentId }),
      ...(officerId !== current.officerId && { officerId }),
      ...(v.note && { note: v.note, notePublic: v.notePublic === "on" }),
    };
    if (!Object.keys(patch).length) return { error: "Nothing has changed yet." };
    await store.updateComplaint(admin, current, patch);
  } catch (error) {
    return fail(error);
  }
  refresh();
  return { ok: "Saved." };
}

export async function setDuplicate(id: string, duplicateOf: string | null): Promise<void> {
  const admin = await requireAdmin();
  if (!isUuid(id) || (duplicateOf !== null && !isUuid(duplicateOf)) || id === duplicateOf) return;
  const [current, original] = await Promise.all([
    store.getComplaint(id), duplicateOf ? store.getComplaint(duplicateOf) : null,
  ]);
  if (!current || (duplicateOf && !original)) return;
  await store.updateComplaint(admin, current, { duplicateOf });
  refresh();
}

const CategoryUpdate = z.object({
  defaultPriority: z.enum(PRIORITIES),
  slaHours: z.coerce.number().int().min(1, "The target must be at least 1 hour.").max(2160, "The target can be at most 2,160 hours (90 days)."),
  departmentId: z.string(),
  isActive: z.literal("on").optional(),
});

export async function updateCategory(id: string, _state: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    const parsed = CategoryUpdate.safeParse(Object.fromEntries(form));
    if (!parsed.success) throw new UserError(parsed.error.issues[0].message);
    const { department, category } = await getCatalog();
    if (!category(id) || !department(parsed.data.departmentId)) throw new UserError("Choose a department from the list.");
    await store.updateCategory(id, { ...parsed.data, isActive: parsed.data.isActive === "on" });
  } catch (error) {
    return fail(error);
  }
  refresh();
  return { ok: "Saved." };
}

export async function addOfficer(_state: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    const name = String(form.get("name") ?? "").trim();
    const departmentId = String(form.get("departmentId") ?? "");
    if (name.length < 2 || name.length > 80) throw new UserError("Enter a name between 2 and 80 characters.");
    if (!(await getCatalog()).department(departmentId)) throw new UserError("Choose a department.");
    await store.createOfficer(name, departmentId);
  } catch (error) {
    return fail(error);
  }
  refresh();
  return { ok: "Crew added." };
}

export async function setOfficerActive(id: string, isActive: boolean) {
  await requireAdmin();
  if (isUuid(id)) await store.setOfficerActive(id, isActive);
  refresh();
}

export async function generateInsights(period: string, area: string): Promise<{ insights?: Insight[]; error?: string }> {
  const admin = await requireAdmin();
  if (!hasClaude) return { error: "Add an ANTHROPIC_API_KEY to use Claude for insights." };
  try {
    rateLimit(`insights:${admin.id}`, 10, 3_600_000, "You have generated insights many times this hour. Try again later.");
    const p = isPeriod(period) ? period : "30";
    const [{ rows, previous }, { categories, departments }] = await Promise.all([loadPeriod(p, area), getCatalog()]);
    if (!rows.length) return { error: "There are no complaints in this period." };
    const { insightsWithClaude } = await import("@/lib/ai/claude");
    return { insights: await insightsWithClaude(buildStats(rows, previous, categories, departments, PERIODS[p])) };
  } catch (error) {
    if (error instanceof UserError) return { error: error.message };
    console.error("Insights failed:", error instanceof Error ? error.message : error);
    return { error: "Claude could not be reached. The computed insights are still shown." };
  }
}
