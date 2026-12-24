import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Store } from "@/lib/store/types";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
    delete: (name: string) => void jar.delete(name),
  }),
}));

let dir: string;
let store: Store;
beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), "civicfix-test-"));
  process.env.DEMO_DATA_DIR = dir;
  ({ demoStore: store } = await import("@/lib/store/demo"));
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const account = { email: "a@example.test", password: "a-test-password", fullName: "Aisha", phone: null };
const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);

describe("demo accounts", () => {
  it("registers citizens, never administrators, and refuses a second account", async () => {
    await store.signUp(account);
    expect(await store.getCurrentUser()).toMatchObject({ email: account.email, role: "citizen" });
    await expect(store.signUp(account)).rejects.toThrow(/already exists/);
  });
  it("rejects a wrong password, an unknown email and a forged cookie", async () => {
    await store.signOut();
    await expect(store.signIn(account.email, "wrong")).rejects.toThrow(/not correct/);
    await expect(store.signIn("nobody@example.test", "wrong")).rejects.toThrow(/not correct/);
    jar.set("cfx_demo_session", "eyJwIjoiYWRtaW4iLCJlIjo5OTk5OTk5OTk5fQ.forged");
    expect(await store.getCurrentUser()).toBeNull();
  });
});

describe("a complaint from start to finish", () => {
  it("is stored with its photo, handled, announced to the citizen and trackable", async () => {
    const citizen = await store.signIn(account.email, account.password);
    const c = await store.createComplaint(citizen, {
      title: "Open manhole", description: "No cover on the manhole", language: "en", categoryId: "drainage",
      priority: "critical", lat: 31.51, lng: 74.34, address: "", area: "gulberg", image: { bytes: jpeg, type: "image/jpeg" }, ai: null,
    });
    expect(await store.getImage(c)).toMatchObject({ type: "image/jpeg", bytes: jpeg });
    expect((await store.search({ q: c.reference.toLowerCase() })).total).toBe(1);

    const admin = { id: "admin", email: "", fullName: "Admin", phone: null, role: "admin" as const };
    await store.updateComplaint(admin, c, { status: "assigned", departmentId: "water", note: "call first", notePublic: false });
    await store.updateComplaint(admin, c, { status: "resolved", note: "New cover fitted", notePublic: true });

    const notes = (events: { note: string | null }[]) => events.map((e) => e.note).filter(Boolean);
    expect(notes(await store.listEvents(c.id, false))).toEqual(["New cover fitted"]);
    expect(notes(await store.listEvents(c.id, true))).toEqual(["call first", "New cover fitted"]);

    expect(await store.countUnread(citizen.id)).toBe(3);
    await store.markNotificationsRead(citizen.id);
    expect(await store.countUnread(citizen.id)).toBe(0);

    const tracked = await store.track(c.reference);
    expect(tracked?.history.map((h) => h.status)).toEqual(["submitted", "assigned", "resolved"]);
    expect(JSON.stringify(tracked)).not.toMatch(/call first|No cover|Aisha/);
    expect((await store.getComplaint(c.id))?.resolvedAt).toBeTruthy();
  });
  it("keeps private details and closed complaints off the public map", async () => {
    const all = await store.listPublic();
    expect(all.some((c) => c.status === "rejected")).toBe(false);
    for (const key of ["description", "address", "citizenId", "reference"]) expect(all[0]).not.toHaveProperty(key);
  });
});
