import { AREAS, areaName } from "../city";
import { CATEGORIES } from "../catalog";
import type {
  Category,
  Complaint,
  ComplaintEvent,
  Language,
  Notification,
  Officer,
  Priority,
  Status,
  User,
} from "../domain";
import { statusNotification } from "../notify";
import { REFERENCE_ALPHABET } from "../reference";

export type DemoUser = User & { passwordHash: string | null; createdAt: string };

export type DemoState = {
  version: number;
  users: DemoUser[];
  categories: Category[];
  officers: Officer[];
  complaints: Complaint[];
  events: ComplaintEvent[];
  notifications: (Notification & { userId: string })[];
};

export const SEED_VERSION = 1;
export const DEMO_ADMIN_ID = "00000000-0000-4000-8000-000000000001";
export const DEMO_CITIZEN_ID = "00000000-0000-4000-8000-000000000002";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

type Template = { t: string; d: string; l: Language; p?: Priority };

/** Invented reports used only to populate the demo. */
const TEMPLATES: Record<string, Template[]> = {
  roads: [
    { t: "Deep pothole on main road", d: "A deep pothole has formed in the left lane. Motorcycles swerve into traffic to avoid it.", l: "en", p: "high" },
    { t: "Road surface broken after pipe work", d: "The road was dug up for a pipeline and never repaired. Dust and loose stones everywhere.", l: "en" },
    { t: "سڑک پر بڑا گڑھا", d: "مین روڈ پر بہت بڑا گڑھا بن گیا ہے، موٹر سائیکل سوار گر رہے ہیں۔ براہ کرم جلد مرمت کروائیں۔", l: "ur", p: "high" },
    { t: "Speed breaker too high near school", d: "Unmarked speed breaker near the school gate is damaging cars and causing falls at night.", l: "en" },
    { t: "Sarak toot gayi hai", d: "Gali ki sarak bilkul toot gayi hai, barish mein paani khara ho jata hai aur guzarna mushkil hai.", l: "roman_ur" },
  ],
  waste: [
    { t: "Garbage container overflowing", d: "The container has not been emptied for five days. The smell is unbearable and stray dogs scatter the waste.", l: "en", p: "high" },
    { t: "گلی میں کچرے کا ڈھیر", d: "ایک ہفتے سے کچرا نہیں اٹھایا گیا۔ بدبو اور مچھروں کی وجہ سے بچے بیمار ہو رہے ہیں۔", l: "ur", p: "high" },
    { t: "Construction debris dumped on footpath", d: "Someone dumped bricks and rubble on the footpath, so people walk on the road.", l: "en" },
    { t: "Kachra nahi uthaya ja raha", d: "Hamari gali se kachra teen din se nahi uthaya gaya. Meherbani kar ke gaari bhejein.", l: "roman_ur" },
  ],
  water: [
    { t: "No water supply since yesterday", d: "The whole street has had no water since yesterday morning. Elderly residents are affected.", l: "en" },
    { t: "Drinking water is dirty", d: "Tap water is brown with a bad smell. We think sewage is mixing with the supply line.", l: "en", p: "critical" },
    { t: "پانی کی پائپ لائن لیک", d: "پائپ لائن پھٹ گئی ہے اور صاف پانی سڑک پر ضائع ہو رہا ہے۔", l: "ur" },
    { t: "Low water pressure in the evening", d: "Water pressure drops to almost nothing after 6 pm every day.", l: "en", p: "medium" },
  ],
  drainage: [
    { t: "Open manhole on busy street", d: "The manhole cover is missing next to a bus stop. It is very dangerous after dark, a child almost fell in.", l: "en", p: "critical" },
    { t: "Sewage overflowing into street", d: "Sewer line is blocked and dirty water is entering houses.", l: "en" },
    { t: "گٹر ابل رہا ہے", d: "گٹر کا گندا پانی گلی میں کھڑا ہے، نمازیوں اور بچوں کا گزرنا مشکل ہے۔", l: "ur" },
    { t: "Khula manhole", d: "Bazaar ke paas manhole ka dhakkan nahi hai, bohat khatarnak hai, koi bacha gir sakta hai.", l: "roman_ur", p: "critical" },
    { t: "Rainwater not draining", d: "Water stands for days after rain because the storm drain is choked with plastic.", l: "en" },
  ],
  lighting: [
    { t: "Street lights not working", d: "Six street lights in a row are off. The road is completely dark and women feel unsafe.", l: "en" },
    { t: "اسٹریٹ لائٹس خراب ہیں", d: "دو ہفتوں سے گلی کی لائٹس بند ہیں، رات کو چوری کا خطرہ رہتا ہے۔", l: "ur" },
    { t: "Exposed wire on light pole", d: "The cover is missing and a live wire is hanging at the height of children.", l: "en", p: "critical" },
    { t: "Lights stay on all day", d: "Street lights here are on during the day and waste electricity.", l: "en", p: "low" },
  ],
  parks: [
    { t: "Broken swings in children's park", d: "Two swings have broken chains and sharp edges.", l: "en", p: "medium" },
    { t: "Tree branch about to fall", d: "A large dry branch hangs over the parking area and may fall in the next storm.", l: "en", p: "high" },
    { t: "پارک کی حالت خراب", d: "پارک میں گھاس سوکھ گئی ہے اور بینچ ٹوٹے ہوئے ہیں۔", l: "ur" },
  ],
  encroachment: [
    { t: "Footpath blocked by stalls", d: "Shops have extended onto the footpath and pedestrians must walk on the road.", l: "en" },
    { t: "Dukandaron ka footpath par qabza", d: "Dukandaron ne poore footpath par samaan rakha hua hai, paidal chalna mushkil hai.", l: "roman_ur" },
  ],
  other: [
    { t: "Stray dogs near market", d: "A pack of stray dogs is chasing people near the market in the early morning.", l: "en", p: "medium" },
    { t: "Loud generator at night", d: "A commercial generator runs until 2 am beside a residential block.", l: "en" },
  ],
};

/** Places where the demo generates clusters, so hotspot detection has something to find. */
const CLUSTERS: { area: string; category: string; dLat: number; dLng: number }[] = [
  { area: "walled-city", category: "drainage", dLat: 0.002, dLng: 0.001 },
  { area: "johar-town", category: "roads", dLat: -0.003, dLng: 0.004 },
  { area: "samanabad", category: "waste", dLat: 0.001, dLng: -0.002 },
  { area: "township", category: "lighting", dLat: 0.002, dLng: 0.003 },
  { area: "shahdara", category: "water", dLat: -0.002, dLng: 0.002 },
];

const STREETS = ["Main Boulevard", "Street 4", "Block C", "near the central mosque", "opposite the girls' school", "Service Road", "near the vegetable market", "Block H, Street 12"];

function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildSeed(now = Date.now()): DemoState {
  const rand = mulberry32(20261224);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)];
  const uuid = () => {
    const hex = Array.from({ length: 32 }, () => Math.floor(rand() * 16).toString(16)).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20)}`;
  };
  const iso = (t: number) => new Date(t).toISOString();
  const start = iso(now - 130 * DAY);

  const person = (id: string, fullName: string, email: string, role: User["role"]): DemoUser => ({
    id, fullName, email, role, phone: null, passwordHash: null, createdAt: start,
  });
  const residents = Array.from({ length: 24 }, (_, i) =>
    person(uuid(), `Demo Resident ${i + 1}`, `resident${i + 1}@demo.invalid`, "citizen"),
  );
  const users = [
    person(DEMO_ADMIN_ID, "Demo Administrator", "admin@demo.invalid", "admin"),
    person(DEMO_CITIZEN_ID, "Demo Citizen", "citizen@demo.invalid", "citizen"),
    ...residents,
  ];

  const officers: Officer[] = [
    ["Works crew A", "works"], ["Works crew B", "works"],
    ["Collection team North", "waste"], ["Collection team South", "waste"],
    ["Water line team", "water"], ["Sewer jetting team", "water"],
    ["Lighting team", "electrical"], ["Horticulture team", "horticulture"],
    ["Enforcement squad", "enforcement"], ["Help desk", "services"],
  ].map(([name, departmentId]) => ({ id: uuid(), name, departmentId, isActive: true }));

  const complaints: Complaint[] = [];
  const events: ComplaintEvent[] = [];
  const notifications: DemoState["notifications"] = [];
  const weights: [string, number][] = [["roads", 26], ["waste", 24], ["drainage", 17], ["water", 13], ["lighting", 12], ["parks", 4], ["encroachment", 3], ["other", 2]];

  for (let i = 0; i < 190; i++) {
    const cluster = rand() < 0.36 ? pick(CLUSTERS) : null;
    let roll = rand() * 101;
    const categoryId = cluster?.category ?? weights.find(([, w]) => (roll -= w) <= 0)?.[0] ?? "other";
    const category = CATEGORIES.find((c) => c.id === categoryId)!;
    const template = pick(TEMPLATES[categoryId]);
    const area = cluster ? AREAS.find((a) => a.id === cluster.area)! : pick(AREAS);
    const spread = cluster ? 0.0028 : 0.017;
    const offset = () => (rand() + rand() - 1) * spread;
    const lat = +(area.lat + (cluster?.dLat ?? 0) + offset()).toFixed(6);
    const lng = +(area.lng + (cluster?.dLng ?? 0) + offset()).toFixed(6);

    // Slightly more reports in recent weeks than at the start of the window.
    const created = now - Math.pow(rand(), 1.25) * 120 * DAY - rand() * 5 * HOUR;
    const priority = template.p ?? category.defaultPriority;
    const speed = { critical: 0.35, high: 0.65, medium: 0.95, low: 1.2 }[priority];
    const slow = categoryId === "roads" ? 1.35 : categoryId === "drainage" ? 1.2 : 0.85;
    const target = category.slaHours * HOUR * speed * slow * (0.35 + rand() * 1.1);
    const reviewed = created + (0.05 + rand() * 0.12) * target;
    const assigned = reviewed + (0.05 + rand() * 0.15) * target;
    const working = assigned + (0.1 + rand() * 0.25) * target;
    const finished = created + target;
    const reject = rand() < 0.05;
    const stuck = rand() < 0.1;

    const steps: [Status, number][] = [];
    const add = (status: Status, at: number) => void (at < now && steps.push([status, at]));
    add("in_review", reviewed);
    if (reject) add("rejected", assigned);
    else {
      add("assigned", assigned);
      add("in_progress", working);
      if (!stuck) add("resolved", finished);
    }

    const id = uuid();
    const mine = i % 24 === 0;
    const citizenId = mine ? DEMO_CITIZEN_ID : pick(residents).id;
    const status = steps.at(-1)?.[0] ?? "submitted";
    const crew = pick(officers.filter((o) => o.departmentId === category.departmentId));
    const hasCrew = steps.some(([s]) => s === "assigned");
    const reference = `CFX-${Array.from({ length: 7 }, () => REFERENCE_ALPHABET[Math.floor(rand() * REFERENCE_ALPHABET.length)]).join("")}`;

    complaints.push({
      id, reference, citizenId,
      title: template.t, description: template.d, language: template.l,
      categoryId, priority, status, lat, lng,
      address: `${pick(STREETS)}, ${areaName(area.id)}`,
      area: area.id, hasImage: false,
      departmentId: hasCrew ? category.departmentId : null,
      officerId: hasCrew ? crew.id : null,
      duplicateOf: null, ai: null,
      createdAt: iso(created),
      updatedAt: iso(steps.at(-1)?.[1] ?? created),
      dueAt: iso(created + category.slaHours * HOUR),
      resolvedAt: status === "resolved" ? iso(finished) : null,
    });

    const event = (type: ComplaintEvent["type"], at: number, extra: Partial<ComplaintEvent> = {}) =>
      events.push({
        id: uuid(), complaintId: id, type, fromValue: null, toValue: null, note: null,
        actorName: "Demo Administrator", isPublic: true, createdAt: iso(at), ...extra,
      });
    event("created", created, { actorName: "Citizen", toValue: "submitted" });
    let previous: Status = "submitted";
    for (const [next, at] of steps) {
      if (next === "assigned") event("assignment", at - 1000, { toValue: `${category.departmentId}:${crew.id}` });
      event("status", at, { fromValue: previous, toValue: next });
      if (next === "rejected") event("note", at + 1000, { note: "Outside the municipality's responsibility. Please contact the utility company." });
      if (mine) notifications.push({ id: uuid(), userId: citizenId, complaintId: id, ...statusNotification(reference, next), readAt: now - at > 4 * DAY ? iso(at + DAY) : null, createdAt: iso(at) });
      previous = next;
    }
  }

  return { version: SEED_VERSION, users, categories: structuredClone(CATEGORIES), officers, complaints, events, notifications };
}
