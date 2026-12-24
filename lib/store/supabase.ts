import "server-only";
import { randomUUID } from "node:crypto";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import { supabaseConfig } from "../config";
import {
  OPEN_STATUSES,
  UserError,
  type Category,
  type Complaint,
  type ComplaintEvent,
  type PublicComplaint,
  type TrackResult,
  type User,
} from "../domain";
import type { Store } from "./types";

const BUCKET = "complaint-images";
const EXTENSION = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;
const PAGE = 1000; // PostgREST returns at most 1000 rows per request by default.
const MAX_ROWS = 20_000;

/** Acts as the signed-in user, so PostgreSQL's row level security applies to every query. */
const client = cache(async () => {
  const jar = await cookies();
  return createServerClient(supabaseConfig!.url, supabaseConfig!.key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) jar.set(name, value, options);
        } catch {
          // Server Components cannot write cookies; proxy.ts refreshes the session instead.
        }
      },
    },
  });
});

type Result<T> = { data: T | null; error: { message: string; code?: string } | null };

function unwrap<T>({ data, error }: Result<T>): T {
  if (error) {
    // 22023 is raised by our own triggers with a message written for people.
    if (error.code === "22023") throw new UserError(error.message);
    throw new Error(`Database request failed: ${error.message}`);
  }
  return data as T;
}

/* eslint-disable @typescript-eslint/no-explicit-any -- rows arrive untyped from PostgREST */
const toComplaint = (r: any): Complaint => ({
  id: r.id,
  reference: r.reference,
  citizenId: r.citizen_id,
  title: r.title,
  description: r.description,
  language: r.language,
  categoryId: r.category_id,
  priority: r.priority,
  status: r.status,
  lat: r.lat,
  lng: r.lng,
  address: r.address,
  area: r.area,
  hasImage: Boolean(r.image_path),
  departmentId: r.department_id,
  officerId: r.officer_id,
  duplicateOf: r.duplicate_of,
  ai: r.ai,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  dueAt: r.due_at,
  resolvedAt: r.resolved_at,
});

const toPublic = (r: any): PublicComplaint => ({
  id: r.id, title: r.title, categoryId: r.category_id, priority: r.priority, status: r.status,
  lat: r.lat, lng: r.lng, area: r.area, createdAt: r.created_at,
});

const toCategory = (r: any): Category => ({
  id: r.id, name: r.name, nameUr: r.name_ur, departmentId: r.department_id,
  defaultPriority: r.default_priority, slaHours: r.sla_hours, isActive: r.is_active,
  sortOrder: r.sort_order,
});

const toEvent = (r: any): ComplaintEvent => ({
  id: r.id, complaintId: r.complaint_id, type: r.type, fromValue: r.from_value,
  toValue: r.to_value, note: r.note, actorName: r.actor_name, isPublic: r.is_public,
  createdAt: r.created_at,
});

const toUser = (r: any): User => ({
  id: r.id, email: r.email, fullName: r.full_name, phone: r.phone, role: r.role,
});

async function readAll<T>(page: (from: number, to: number) => PromiseLike<Result<any[]>>, map: (r: any) => T) {
  const rows: T[] = [];
  while (rows.length < MAX_ROWS) {
    const batch = unwrap(await page(rows.length, rows.length + PAGE - 1));
    rows.push(...batch.map(map));
    if (batch.length < PAGE) break;
  }
  return rows;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** Quotes a search term for PostgREST's `or` syntax and escapes LIKE wildcards. */
export function likePattern(q: string) {
  const like = q.replace(/[\\%_]/g, (ch) => `\\${ch}`);
  return `"%${like.replace(/[\\"]/g, (ch) => `\\${ch}`)}%"`;
}

export const supabaseStore: Store = {
  async getCurrentUser() {
    const db = await client();
    const { data } = await db.auth.getClaims();
    if (!data?.claims?.sub) return null;
    const row = unwrap(await db.from("profiles").select("*").eq("id", data.claims.sub).maybeSingle());
    return row ? toUser(row) : null;
  },

  async signUp({ email, password, fullName, phone }) {
    const db = await client();
    const { data, error } = await db.auth.signUp({
      email, password, options: { data: { full_name: fullName, phone } },
    });
    if (error) throw new UserError(error.message);
    return { status: data.session ? "signed_in" : "confirm_email" };
  },

  async signIn(email, password) {
    const db = await client();
    const { data, error } = await db.auth.signInWithPassword({ email, password });
    if (error) {
      throw new UserError(
        error.code === "email_not_confirmed"
          ? "Confirm your email first. Check your inbox for the link."
          : error.code === "invalid_credentials"
            ? "The email or password is not correct."
            : "Sign-in is not available right now. Try again in a moment.",
      );
    }
    return toUser(unwrap(await db.from("profiles").select("*").eq("id", data.user.id).single()));
  },

  async signOut() {
    await (await client()).auth.signOut({ scope: "local" });
  },

  async listDepartments() {
    const rows = unwrap(await (await client()).from("departments").select("*").order("name"));
    return rows.map((r) => ({ id: r.id, name: r.name, nameUr: r.name_ur }));
  },
  async listCategories() {
    return unwrap(await (await client()).from("categories").select("*").order("sort_order")).map(toCategory);
  },
  async updateCategory(id, patch) {
    unwrap(
      await (await client())
        .from("categories")
        .update({
          default_priority: patch.defaultPriority,
          sla_hours: patch.slaHours,
          is_active: patch.isActive,
          department_id: patch.departmentId,
        })
        .eq("id", id),
    );
  },
  async listOfficers() {
    const rows = unwrap(await (await client()).from("officers").select("*").order("name"));
    return rows.map((r) => ({ id: r.id, name: r.name, departmentId: r.department_id, isActive: r.is_active }));
  },
  async createOfficer(name, departmentId) {
    unwrap(await (await client()).from("officers").insert({ name, department_id: departmentId }));
  },
  async setOfficerActive(id, isActive) {
    unwrap(await (await client()).from("officers").update({ is_active: isActive }).eq("id", id));
  },

  async createComplaint(user, input) {
    const db = await client();
    let imagePath: string | null = null;
    if (input.image) {
      imagePath = `${user.id}/${randomUUID()}.${EXTENSION[input.image.type]}`;
      const { error } = await db.storage
        .from(BUCKET)
        .upload(imagePath, input.image.bytes, { contentType: input.image.type });
      if (error) throw new UserError("The photo could not be uploaded. Try again, or submit without it.");
    }
    const row = await db
      .from("complaints")
      .insert({
        citizen_id: user.id, title: input.title, description: input.description,
        language: input.language, category_id: input.categoryId, priority: input.priority,
        lat: input.lat, lng: input.lng, address: input.address, area: input.area,
        image_path: imagePath, ai: input.ai,
      })
      .select()
      .single();
    return toComplaint(unwrap(row));
  },

  async getComplaint(id) {
    const row = unwrap(await (await client()).from("complaints").select("*").eq("id", id).maybeSingle());
    return row ? toComplaint(row) : null;
  },
  async listOwn(userId) {
    const db = await client();
    return readAll(
      (from, to) =>
        db.from("complaints").select("*").eq("citizen_id", userId)
          .order("created_at", { ascending: false }).order("id").range(from, to),
      toComplaint,
    );
  },
  async search(f) {
    const db = await client();
    let query = db.from("complaints").select("*", { count: "exact" });
    if (f.status === "open") query = query.in("status", OPEN_STATUSES);
    else if (f.status === "overdue") {
      query = query.in("status", OPEN_STATUSES).lt("due_at", new Date().toISOString());
    } else if (f.status) query = query.eq("status", f.status);
    if (f.category) query = query.eq("category_id", f.category);
    if (f.priority) query = query.eq("priority", f.priority);
    if (f.area) query = query.eq("area", f.area);
    if (f.q?.trim()) {
      const p = likePattern(f.q.trim());
      query = query.or(["reference", "title", "description", "address"].map((c) => `${c}.ilike.${p}`).join(","));
    }
    if (f.sort === "priority") query = query.order("priority", { ascending: false });
    if (f.sort === "due") query = query.order("due_at");
    query = query.order("created_at", { ascending: f.sort === "oldest" }).order("id");
    const size = f.pageSize ?? 20;
    const from = ((f.page ?? 1) - 1) * size;
    const result = await query.range(from, from + size - 1);
    // PGRST103: the page asked for is past the end of the results.
    if (result.error?.code === "PGRST103") return { items: [], total: result.count ?? 0 };
    return { items: unwrap(result).map(toComplaint), total: result.count ?? 0 };
  },
  async listAll(since) {
    const db = await client();
    return readAll((from, to) => {
      let query = db.from("complaints").select("*");
      if (since) query = query.gte("created_at", since.toISOString());
      return query.order("created_at", { ascending: false }).order("id").range(from, to);
    }, toComplaint);
  },
  async listPublic() {
    const db = await client();
    return readAll((from, to) => db.rpc("list_public_complaints").range(from, to), toPublic);
  },
  async track(reference) {
    const r = unwrap(await (await client()).rpc("track_complaint", { p_reference: reference }));
    if (!r) return null;
    return {
      reference: r.reference, title: r.title, categoryId: r.category_id, status: r.status,
      area: r.area, createdAt: r.created_at, updatedAt: r.updated_at, dueAt: r.due_at,
      departmentId: r.department_id, history: r.history ?? [],
    } satisfies TrackResult;
  },

  async updateComplaint(_admin, { id }, { note, notePublic, ...patch }) {
    const columns = {
      status: patch.status, priority: patch.priority, category_id: patch.categoryId,
      department_id: patch.departmentId, officer_id: patch.officerId, duplicate_of: patch.duplicateOf,
    };
    unwrap(
      await (await client()).rpc("admin_update_complaint", {
        p_id: id,
        // JSON drops undefined values, so only the changed columns are sent.
        p_patch: JSON.parse(JSON.stringify(columns)),
        p_note: note ?? null,
        p_note_public: Boolean(notePublic),
      }),
    );
  },
  async listEvents(complaintId, includeInternal) {
    let query = (await client()).from("complaint_events").select("*").eq("complaint_id", complaintId);
    if (!includeInternal) query = query.eq("is_public", true);
    return unwrap(await query.order("created_at")).map(toEvent);
  },
  async getCitizen(id) {
    const row = unwrap(await (await client()).from("profiles").select("*").eq("id", id).maybeSingle());
    return row ? toUser(row) : null;
  },

  async getImage(complaint) {
    const db = await client();
    const row: { image_path: string | null } | null = unwrap(
      await db.from("complaints").select("image_path").eq("id", complaint.id).maybeSingle(),
    );
    if (!row?.image_path) return null;
    const { data } = await db.storage.from(BUCKET).createSignedUrl(row.image_path, 300);
    return data ? { url: data.signedUrl } : null;
  },

  async listNotifications(userId) {
    const rows = unwrap(
      await (await client()).from("notifications").select("*").eq("user_id", userId)
        .order("created_at", { ascending: false }).limit(50),
    );
    return rows.map((r) => ({
      id: r.id, complaintId: r.complaint_id, title: r.title, body: r.body, readAt: r.read_at, createdAt: r.created_at,
    }));
  },
  async countUnread(userId) {
    const { count } = await (await client())
      .from("notifications").select("id", { count: "exact", head: true })
      .eq("user_id", userId).is("read_at", null);
    return count ?? 0;
  },
  async markNotificationsRead(userId) {
    unwrap(
      await (await client()).from("notifications").update({ read_at: new Date().toISOString() })
        .eq("user_id", userId).is("read_at", null),
    );
  },
};
