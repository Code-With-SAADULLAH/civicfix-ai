import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { CATEGORIES, DEPARTMENTS } from "@/lib/catalog";
import { STATUSES, TRANSITIONS } from "@/lib/domain";
import { statusNotification } from "@/lib/notify";

const ALI = "11111111-1111-4111-8111-111111111111";
const SARA = "22222222-2222-4222-8222-222222222222";
const ADMIN = "33333333-3333-4333-8333-333333333333";

let db: PGlite;
const sql = (name: string) => readFileSync(`supabase/migrations/${name}`, "utf8");

/** The parts of a Supabase project the migrations rely on. */
const SUPABASE_STUB = `
  create role anon nologin; create role authenticated nologin;
  create schema auth; create schema storage;
  grant usage on schema auth, storage to anon, authenticated;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create table storage.buckets (id text primary key, name text, public boolean,
    file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  grant select, insert, update, delete on storage.objects to anon, authenticated;
  create function storage.foldername(name text) returns text[] language sql immutable as
    $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
  -- Supabase historically grants everything on new tables; the migration must undo that itself.
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
`;

/** Runs statements the way PostgREST would for this visitor. */
async function as<T = Record<string, unknown>>(user: string | null, query: string, params: unknown[] = []) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [user ?? ""]);
    await tx.exec(`set local role ${user ? "authenticated" : "anon"}`);
    return (await tx.query<T>(query, params)).rows;
  });
}

const INSERT = `insert into complaints
  (citizen_id, title, description, language, category_id, priority, lat, lng, area, image_path)
  values ($1, 'Open manhole', 'A manhole cover is missing.', 'en', 'drainage', 'critical', 31.5, 74.3, 'gulberg', $2)
  returning *`;
type Row = { id: string; reference: string; status: string; due_at: Date; created_at: Date; resolved_at: Date | null };
const file = async (user: string) => (await as<Row>(user, INSERT, [user, null]))[0];
const patch = (user: string, id: string, p: object, note: string | null = null, pub = false) =>
  as(user, "select admin_update_complaint($1, $2, $3, $4)", [id, JSON.stringify(p), note, pub]);

beforeAll(async () => {
  db = await PGlite.create();
  await db.exec(SUPABASE_STUB);
  await db.exec(sql("0001_schema.sql"));
  await db.exec(sql("0002_catalog.sql"));
  for (const [id, name, extra] of [
    [ALI, "Ali", { role: "admin" }], // tries to register as an administrator
    [SARA, "Sara", {}],
    [ADMIN, "Admin", {}],
  ] as const) {
    await db.query("insert into auth.users values ($1, $2, $3)", [
      id, `${name}@example.test`, JSON.stringify({ full_name: name, ...extra }),
    ]);
  }
  await db.query("update profiles set role = 'admin' where id = $1", [ADMIN]);
});

describe("catalog", () => {
  it("matches the defaults used by demo mode", async () => {
    const departments = await as(null, "select id, name, name_ur from departments");
    expect(departments).toHaveLength(DEPARTMENTS.length);
    for (const d of DEPARTMENTS) {
      expect(departments).toContainEqual({ id: d.id, name: d.name, name_ur: d.nameUr });
    }
    const categories = await as(null, "select * from categories order by sort_order");
    expect(categories).toEqual(
      CATEGORIES.map((c) => ({
        id: c.id, name: c.name, name_ur: c.nameUr, department_id: c.departmentId,
        default_priority: c.defaultPriority, sla_hours: c.slaHours, is_active: true, sort_order: c.sortOrder,
      })),
    );
  });
});

describe("accounts", () => {
  it("makes every sign-up a citizen even if the request claims to be an admin", async () => {
    expect(await as(ALI, "select role from profiles where id = $1", [ALI])).toEqual([{ role: "citizen" }]);
  });
  it("does not let citizens change their role", async () => {
    await expect(as(ALI, "update profiles set role = 'admin' where id = $1", [ALI])).rejects.toThrow(/permission denied/);
  });
  it("hides other people's profiles", async () => {
    expect(await as(ALI, "select id from profiles")).toEqual([{ id: ALI }]);
    expect(await as(ADMIN, "select id from profiles")).toHaveLength(3);
  });
});

describe("filing complaints", () => {
  it("sets the reference, status and deadline on the server", async () => {
    const c = await file(ALI);
    expect(c.reference).toMatch(/^CFX-[2-9A-HJKMNP-TV-Z]{7}$/);
    expect(c.status).toBe("submitted");
    expect(+c.due_at - +c.created_at).toBe(72 * 3_600_000);
    expect(await as(ALI, "select type, to_value from complaint_events where complaint_id = $1", [c.id]))
      .toEqual([{ type: "created", to_value: "submitted" }]);
  });
  it("refuses anonymous visitors, filing for someone else, and forged columns", async () => {
    await expect(as(null, INSERT, [ALI, null])).rejects.toThrow(/permission denied/);
    await expect(as(ALI, INSERT, [SARA, null])).rejects.toThrow(/row-level security/);
    await expect(as(ALI, INSERT.replace("(citizen_id,", "(status, citizen_id,").replace("($1,", "('resolved', $1,"), [ALI, null]))
      .rejects.toThrow(/permission denied/);
  });
  it("refuses a photo path that belongs to someone else", async () => {
    await expect(as(ALI, INSERT, [ALI, `${SARA}/photo.jpg`])).rejects.toThrow(/Invalid image path/);
  });
  it("refuses a category that is switched off", async () => {
    await as(ADMIN, "update categories set is_active = false where id = 'drainage'");
    await expect(file(ALI)).rejects.toThrow(/not accepting/);
    await as(ADMIN, "update categories set is_active = true where id = 'drainage'");
  });
});

describe("privacy", () => {
  it("shows complaints only to their owner and to admins", async () => {
    const c = await file(ALI);
    const read = (who: string) => as(who, "select id from complaints where id = $1", [c.id]);
    expect(await read(ALI)).toHaveLength(1);
    expect(await read(SARA)).toHaveLength(0);
    expect(await read(ADMIN)).toHaveLength(1);
    await expect(as(null, "select * from complaints")).rejects.toThrow(/permission denied/);
  });
  it("gives the public only safe columns", async () => {
    const [row] = await as(null, "select * from list_public_complaints()");
    expect(Object.keys(row).sort()).toEqual(
      ["area", "category_id", "created_at", "id", "lat", "lng", "priority", "status", "title"],
    );
    const { reference } = await file(ALI);
    const [{ t }] = await as<{ t: object }>(null, "select track_complaint($1) t", [reference]);
    expect(t).toMatchObject({ reference, status: "submitted", history: [{ status: "submitted" }] });
    expect(JSON.stringify(t)).not.toContain("manhole cover");
    expect(t).not.toHaveProperty("citizen_id");
  });
  it("keeps photo folders private", async () => {
    const put = (who: string, owner: string) =>
      as(who, "insert into storage.objects (bucket_id, name) values ('complaint-images', $1)", [`${owner}/a.jpg`]);
    await put(ALI, ALI);
    await expect(put(SARA, ALI)).rejects.toThrow(/row-level security/);
    expect(await as(SARA, "select * from storage.objects")).toHaveLength(0);
    expect(await as(ADMIN, "select * from storage.objects")).toHaveLength(1);
  });
});

describe("administration", () => {
  it("rejects citizens", async () => {
    const c = await file(ALI);
    await expect(patch(ALI, c.id, { status: "resolved" })).rejects.toThrow(/Administrators only/);
    await expect(as(ALI, "update complaints set status = 'resolved'")).rejects.toThrow(/permission denied/);
    await expect(as(ALI, "insert into notifications (user_id, title, body) values ($1, 'x', 'x')", [SARA])).rejects.toThrow(/permission denied/);
    expect(await as(ALI, "select * from officers")).toHaveLength(0);
    await expect(as(ALI, "insert into officers (name, department_id) values ('Me', 'works')")).rejects.toThrow(/row-level security/);
    expect(await as(ALI, "update categories set sla_hours = 1 returning id")).toHaveLength(0);
  });

  it("records changes, notifies the citizen and hides internal notes", async () => {
    const c = await file(ALI);
    await as(ADMIN, "insert into officers (name, department_id) values ('Crew A', 'water')");
    const [{ id: officer }] = await as<{ id: string }>(ADMIN, "select id from officers");
    await patch(ADMIN, c.id, { status: "assigned", department_id: "water", officer_id: officer }, "Check the pump first");
    await patch(ADMIN, c.id, { status: "resolved", priority: "high" }, "Cover replaced", true);

    const types = async (who: string) =>
      (await as<{ type: string }>(who, "select type from complaint_events where complaint_id = $1 order by created_at", [c.id])).map((e) => e.type);
    expect(await types(ADMIN)).toEqual(["created", "assignment", "status", "note", "priority", "status", "note"]);
    expect(await types(ALI)).toEqual(["created", "assignment", "status", "status", "note"]);
    expect(await types(SARA)).toEqual([]);

    const inbox = await as<{ title: string; body: string }>(ALI,
      "select title, body from notifications where complaint_id = $1 order by created_at", [c.id]);
    expect(inbox).toEqual([
      statusNotification(c.reference, "assigned"),
      statusNotification(c.reference, "resolved"),
      { title: `${c.reference}: new message`, body: "Cover replaced" },
    ]);
    expect(await as(SARA, "select * from notifications")).toHaveLength(0);
    const [after] = await as<Row>(ALI, "select * from complaints where id = $1", [c.id]);
    expect(after.resolved_at).not.toBeNull();
  });

  it("lets citizens mark notifications read but not rewrite them", async () => {
    await as(ALI, "update notifications set read_at = now()");
    await expect(as(ALI, "update notifications set title = 'x'")).rejects.toThrow(/permission denied/);
  });

  it("writes the same status messages as the app", async () => {
    // Path through every status that can be entered by a transition.
    const c = await file(SARA);
    for (const s of ["in_review", "assigned", "in_progress", "resolved", "in_progress", "rejected"] as const) {
      await patch(ADMIN, c.id, { status: s });
      const [n] = await as(SARA, "select title, body from notifications order by created_at desc limit 1");
      expect(n).toEqual(statusNotification(c.reference, s));
    }
  });

  it("allows exactly the transitions defined in lib/domain.ts", async () => {
    for (const from of STATUSES) {
      for (const to of STATUSES.filter((s) => s !== from)) {
        const c = await file(SARA);
        await db.exec("alter table complaints disable trigger complaints_before_update");
        await db.query("update complaints set status = $1 where id = $2", [from, c.id]);
        await db.exec("alter table complaints enable trigger complaints_before_update");
        const allowed = await patch(ADMIN, c.id, { status: to }).then(() => true, () => false);
        expect(`${from}>${to}:${allowed}`).toBe(`${from}>${to}:${TRANSITIONS[from].includes(to)}`);
      }
    }
  });
});
