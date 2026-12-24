import "server-only";
import { randomBytes, randomUUID, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { DEPARTMENTS } from "../catalog";
import { isPublicDemo } from "../config";
import { UserError, type Complaint, type ComplaintEvent, type User } from "../domain";
import { applyFilter } from "../filter";
import { statusNotification } from "../notify";
import { newReference } from "../reference";
import { readToken, signToken } from "../secret";
import { dataDir } from "./data-dir";
import { buildSeed, DEMO_ADMIN_ID, DEMO_CITIZEN_ID, SEED_VERSION, type DemoState, type DemoUser } from "./seed";
import type { Store } from "./types";

const scrypt = promisify(scryptCb) as (p: string, s: Buffer, n: number) => Promise<Buffer>;
const SESSION_COOKIE = "cfx_demo_session";
const SESSION_SECONDS = 60 * 60 * 24 * 7;

/** Pages, actions and route handlers can load this module separately; they must share one state. */
const shared = globalThis as typeof globalThis & { __civicfixDemo?: DemoState };

const file = () => join(dataDir(), "demo-db.json");
const uploads = () => join(dataDir(), "uploads");

function db(): DemoState {
  if (shared.__civicfixDemo) return shared.__civicfixDemo;
  if (existsSync(file())) {
    const saved = JSON.parse(readFileSync(file(), "utf8")) as DemoState;
    if (saved.version === SEED_VERSION) return (shared.__civicfixDemo = saved);
  }
  shared.__civicfixDemo = buildSeed();
  save();
  return shared.__civicfixDemo;
}

function save() {
  mkdirSync(dataDir(), { recursive: true });
  const temp = `${file()}.${process.pid}.tmp`;
  writeFileSync(temp, JSON.stringify(shared.__civicfixDemo));
  renameSync(temp, file());
}

const publicUser = ({ id, email, fullName, phone, role }: DemoUser): User => ({ id, email, fullName, phone, role });

async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await scrypt(password, salt, 64)).toString("hex")}`;
}

async function checkPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":").map((v) => Buffer.from(v, "hex"));
  return timingSafeEqual(await scrypt(password, salt, 64), hash);
}

async function startSession(userId: string) {
  (await cookies()).set(SESSION_COOKIE, signToken("session", userId, SESSION_SECONDS), {
    httpOnly: true,
    sameSite: "lax",
    secure: Boolean(process.env.VERCEL),
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

/** One-click entry for the demo. There is no password to publish, and it cannot exist with Supabase on. */
export async function enterDemo(role: User["role"]) {
  await startSession(role === "admin" ? DEMO_ADMIN_ID : DEMO_CITIZEN_ID);
}

const EXTENSION = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;

export const demoStore: Store = {
  async getCurrentUser() {
    const id = readToken<string>("session", (await cookies()).get(SESSION_COOKIE)?.value);
    const user = id && db().users.find((u) => u.id === id);
    return user ? publicUser(user) : null;
  },

  async signUp({ email, password, fullName, phone }) {
    if (db().users.some((u) => u.email === email)) {
      throw new UserError("An account with this email already exists. Sign in instead.");
    }
    const passwordHash = await hashPassword(password);
    const user: DemoUser = {
      id: randomUUID(), email, fullName, phone, role: "citizen", passwordHash,
      createdAt: new Date().toISOString(),
    };
    db().users.push(user);
    save();
    await startSession(user.id);
    return { status: "signed_in" };
  },

  async signIn(email, password) {
    const user = db().users.find((u) => u.email === email);
    // Hash even when there is no such user, so timing does not reveal which emails exist.
    const stored = user?.passwordHash ?? (await hashPassword(randomBytes(8).toString("hex")));
    if (!(await checkPassword(password, stored)) || !user) {
      throw new UserError("The email or password is not correct.");
    }
    await startSession(user.id);
    return publicUser(user);
  },

  async signOut() {
    (await cookies()).delete(SESSION_COOKIE);
  },

  listDepartments: async () => DEPARTMENTS,
  listCategories: async () => [...db().categories].sort((a, b) => a.sortOrder - b.sortOrder),
  async updateCategory(id, patch) {
    const category = db().categories.find((c) => c.id === id);
    if (!category) throw new UserError("That category no longer exists.");
    Object.assign(category, patch);
    save();
  },
  listOfficers: async () => [...db().officers].sort((a, b) => a.name.localeCompare(b.name)),
  async createOfficer(name, departmentId) {
    db().officers.push({ id: randomUUID(), name, departmentId, isActive: true });
    save();
  },
  async setOfficerActive(id, isActive) {
    const officer = db().officers.find((o) => o.id === id);
    if (officer) officer.isActive = isActive;
    save();
  },

  async createComplaint(user, { image, ...input }) {
    const id = randomUUID();
    if (image) {
      await mkdir(uploads(), { recursive: true });
      await writeFile(join(uploads(), `${id}.${EXTENSION[image.type]}`), image.bytes);
    }
    const now = new Date().toISOString();
    const sla = db().categories.find((c) => c.id === input.categoryId)!.slaHours;
    const complaint: Complaint = {
      ...input,
      id,
      reference: newReference(),
      citizenId: user.id,
      status: "submitted",
      hasImage: Boolean(image),
      departmentId: null,
      officerId: null,
      duplicateOf: null,
      createdAt: now,
      updatedAt: now,
      dueAt: new Date(Date.now() + sla * 3_600_000).toISOString(),
      resolvedAt: null,
    };
    db().complaints.push(complaint);
    addEvent(id, "created", "Citizen", { toValue: "submitted" });
    save();
    return complaint;
  },

  getComplaint: async (id) => db().complaints.find((c) => c.id === id) ?? null,
  listOwn: async (userId) =>
    applyFilter(db().complaints.filter((c) => c.citizenId === userId), {}),
  async search(filter) {
    const all = applyFilter(db().complaints, filter);
    const size = filter.pageSize ?? 20;
    const from = ((filter.page ?? 1) - 1) * size;
    return { items: all.slice(from, from + size), total: all.length };
  },
  listAll: async (since) =>
    db().complaints.filter((c) => !since || Date.parse(c.createdAt) >= since.getTime()),
  listPublic: async () =>
    db()
      .complaints.filter((c) => c.status !== "rejected")
      .map(({ id, title, categoryId, priority, status, lat, lng, area, createdAt }) => ({
        id, title, categoryId, priority, status, lat, lng, area, createdAt,
      })),

  async track(reference) {
    const c = db().complaints.find((x) => x.reference === reference);
    if (!c) return null;
    return {
      reference, title: c.title, categoryId: c.categoryId, status: c.status, area: c.area,
      createdAt: c.createdAt, updatedAt: c.updatedAt, dueAt: c.dueAt, departmentId: c.departmentId,
      history: db()
        .events.filter((e) => e.complaintId === c.id && (e.type === "status" || e.type === "created"))
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .map((e) => ({ status: e.toValue as Complaint["status"], at: e.createdAt })),
    };
  },

  async updateComplaint(admin, { id }, { note, notePublic, ...patch }) {
    const c = db().complaints.find((x) => x.id === id);
    if (!c) throw new UserError("That complaint no longer exists.");
    const before = { ...c };
    for (const [key, value] of Object.entries(patch)) {
      if (value !== undefined) Object.assign(c, { [key]: value });
    }
    const changed = (key: keyof Complaint) => before[key] !== c[key];
    const who = admin.fullName;

    if (changed("categoryId")) {
      const sla = db().categories.find((x) => x.id === c.categoryId)!.slaHours;
      c.dueAt = new Date(Date.parse(c.createdAt) + sla * 3_600_000).toISOString();
      addEvent(id, "category", who, { fromValue: before.categoryId, toValue: c.categoryId });
    }
    if (changed("priority")) {
      addEvent(id, "priority", who, { fromValue: before.priority, toValue: c.priority, isPublic: false });
    }
    if (changed("departmentId") || changed("officerId")) {
      addEvent(id, "assignment", who, { toValue: c.departmentId && `${c.departmentId}:${c.officerId ?? ""}` });
    }
    if (changed("duplicateOf")) {
      addEvent(id, "duplicate", who, { toValue: c.duplicateOf, isPublic: false });
    }
    if (changed("status")) {
      c.resolvedAt = c.status === "resolved" ? new Date().toISOString() : null;
      addEvent(id, "status", who, { fromValue: before.status, toValue: c.status });
      notify(c, statusNotification(c.reference, c.status));
    }
    if (note) {
      addEvent(id, "note", who, { note, isPublic: Boolean(notePublic) });
      if (notePublic) notify(c, { title: `${c.reference}: new message`, body: note });
    }
    c.updatedAt = new Date().toISOString();
    save();
  },

  listEvents: async (complaintId, includeInternal) =>
    db()
      .events.filter((e) => e.complaintId === complaintId && (includeInternal || e.isPublic))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),

  async getCitizen(id) {
    const user = db().users.find((u) => u.id === id);
    if (!user) return null;
    // Accounts with a password were made by visitors; the built-in demo people have none.
    if (isPublicDemo && user.passwordHash) return { fullName: "Demo visitor", phone: null, email: "hidden@demo.invalid" };
    return { fullName: user.fullName, phone: user.phone, email: user.email };
  },

  async getImage(complaint) {
    for (const [type, extension] of Object.entries(EXTENSION)) {
      const path = join(uploads(), `${complaint.id}.${extension}`);
      if (existsSync(path)) return { bytes: await readFile(path), type };
    }
    return null;
  },

  listNotifications: async (userId) =>
    db()
      .notifications.filter((n) => n.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 50),
  countUnread: async (userId) =>
    db().notifications.filter((n) => n.userId === userId && !n.readAt).length,
  async markNotificationsRead(userId) {
    const now = new Date().toISOString();
    for (const n of db().notifications) if (n.userId === userId) n.readAt ??= now;
    save();
  },
};

function addEvent(
  complaintId: string,
  type: ComplaintEvent["type"],
  actorName: string,
  extra: Partial<ComplaintEvent> = {},
) {
  db().events.push({
    id: randomUUID(), complaintId, type, fromValue: null, toValue: null, note: null,
    actorName, isPublic: true, createdAt: new Date().toISOString(), ...extra,
  });
}

function notify(c: Complaint, message: { title: string; body: string }) {
  db().notifications.push({
    id: randomUUID(), userId: c.citizenId, complaintId: c.id, ...message, readAt: null,
    createdAt: new Date().toISOString(),
  });
}
