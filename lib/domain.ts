export const STATUSES = [
  "submitted",
  "in_review",
  "assigned",
  "in_progress",
  "resolved",
  "rejected",
] as const;
export type Status = (typeof STATUSES)[number];

export const PRIORITIES = ["low", "medium", "high", "critical"] as const;
export type Priority = (typeof PRIORITIES)[number];

export type Role = "citizen" | "admin";
export type Language = "en" | "ur" | "roman_ur";

export const STATUS_META: Record<Status, { label: string; labelUr: string; citizen: string }> = {
  submitted: {
    label: "Submitted",
    labelUr: "موصول",
    citizen: "We have received your complaint. It is waiting for review.",
  },
  in_review: {
    label: "Under review",
    labelUr: "زیرِ جائزہ",
    citizen: "The municipal team is checking the details.",
  },
  assigned: {
    label: "Assigned",
    labelUr: "تفویض شدہ",
    citizen: "Your complaint has been assigned to the responsible department.",
  },
  in_progress: {
    label: "In progress",
    labelUr: "کام جاری",
    citizen: "A field team is working on it.",
  },
  resolved: {
    label: "Resolved",
    labelUr: "حل شدہ",
    citizen: "The department has marked this problem as fixed.",
  },
  rejected: {
    label: "Closed, not actioned",
    labelUr: "بند",
    citizen: "This complaint was closed without action. See the note for the reason.",
  },
};

export const PRIORITY_META: Record<Priority, { label: string; labelUr: string; rank: number }> = {
  low: { label: "Low", labelUr: "کم", rank: 0 },
  medium: { label: "Medium", labelUr: "درمیانہ", rank: 1 },
  high: { label: "High", labelUr: "زیادہ", rank: 2 },
  critical: { label: "Critical", labelUr: "انتہائی اہم", rank: 3 },
};

/** Which status a complaint may move to next. Resolved and closed complaints can be reopened. */
export const TRANSITIONS: Record<Status, Status[]> = {
  submitted: ["in_review", "assigned", "in_progress", "resolved", "rejected"],
  in_review: ["assigned", "in_progress", "resolved", "rejected"],
  assigned: ["in_review", "in_progress", "resolved", "rejected"],
  in_progress: ["assigned", "resolved", "rejected"],
  resolved: ["in_progress"],
  rejected: ["in_review"],
};

export const OPEN_STATUSES: Status[] = ["submitted", "in_review", "assigned", "in_progress"];
export const isOpen = (s: Status) => OPEN_STATUSES.includes(s);

export type User = {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: Role;
};

export type Department = { id: string; name: string; nameUr: string };

export type Category = {
  id: string;
  name: string;
  nameUr: string;
  departmentId: string;
  defaultPriority: Priority;
  slaHours: number;
  isActive: boolean;
  sortOrder: number;
};

export type Officer = { id: string; name: string; departmentId: string; isActive: boolean };

export type Analysis = {
  /** "claude" = Claude vision model, "rules" = built-in keyword engine. */
  source: "claude" | "rules";
  categoryId: string;
  priority: Priority;
  confidence: number;
  title: string;
  /** Short English summary, so staff can read Urdu complaints and compare across languages. */
  summaryEn: string;
  reasoning: string;
  language: Language;
  /** True only when a model actually looked at the photo. */
  imageAnalyzed: boolean;
  imageMatchesText: boolean | null;
};

export type Complaint = {
  id: string;
  reference: string;
  citizenId: string;
  title: string;
  description: string;
  language: Language;
  categoryId: string;
  priority: Priority;
  status: Status;
  lat: number;
  lng: number;
  address: string;
  area: string;
  hasImage: boolean;
  departmentId: string | null;
  officerId: string | null;
  duplicateOf: string | null;
  ai: Analysis | null;
  createdAt: string;
  updatedAt: string;
  dueAt: string;
  resolvedAt: string | null;
};

/** What anyone may see: no description, photo, exact address or citizen identity. */
export type PublicComplaint = Pick<
  Complaint,
  "id" | "title" | "categoryId" | "priority" | "status" | "lat" | "lng" | "area" | "createdAt"
>;

export type EventType = "created" | "status" | "assignment" | "priority" | "category" | "duplicate" | "note";

export type ComplaintEvent = {
  id: string;
  complaintId: string;
  type: EventType;
  fromValue: string | null;
  toValue: string | null;
  note: string | null;
  actorName: string;
  isPublic: boolean;
  createdAt: string;
};

export type Notification = {
  id: string;
  complaintId: string | null;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
};

export type TrackResult = {
  reference: string;
  title: string;
  categoryId: string;
  status: Status;
  area: string;
  createdAt: string;
  updatedAt: string;
  dueAt: string;
  departmentId: string | null;
  history: { status: Status; at: string }[];
};

/** Raised for problems the user can fix; the message is safe to show in the interface. */
export class UserError extends Error {}
