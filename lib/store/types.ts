import type {
  Analysis,
  Category,
  Complaint,
  ComplaintEvent,
  Department,
  Language,
  Notification,
  Officer,
  Priority,
  PublicComplaint,
  Status,
  TrackResult,
  User,
} from "../domain";

export type SignUpInput = { email: string; password: string; fullName: string; phone: string | null };

export type NewComplaint = {
  title: string;
  description: string;
  language: Language;
  categoryId: string;
  priority: Priority;
  lat: number;
  lng: number;
  address: string;
  area: string;
  image: { bytes: Buffer; type: ImageType } | null;
  ai: Analysis | null;
};

export type ImageType = "image/jpeg" | "image/png" | "image/webp";

export type ComplaintFilter = {
  q?: string;
  status?: Status | "open" | "overdue";
  category?: string;
  priority?: Priority;
  area?: string;
  sort?: "newest" | "oldest" | "priority" | "due";
  page?: number;
  pageSize?: number;
};

export type ComplaintPatch = {
  status?: Status;
  priority?: Priority;
  categoryId?: string;
  departmentId?: string | null;
  officerId?: string | null;
  duplicateOf?: string | null;
  note?: string;
  notePublic?: boolean;
};

export type SignUpResult = { status: "signed_in" } | { status: "confirm_email" };

/**
 * The one interface the application talks to. `demo.ts` implements it on a local file and
 * `supabase.ts` on PostgreSQL. Callers in lib/data.ts check the viewer's role first;
 * Supabase then enforces the same rules again through row level security.
 */
export interface Store {
  getCurrentUser(): Promise<User | null>;
  signUp(input: SignUpInput): Promise<SignUpResult>;
  signIn(email: string, password: string): Promise<User>;
  signOut(): Promise<void>;

  listDepartments(): Promise<Department[]>;
  listCategories(): Promise<Category[]>;
  updateCategory(
    id: string,
    patch: Pick<Category, "defaultPriority" | "slaHours" | "isActive" | "departmentId">,
  ): Promise<void>;
  listOfficers(): Promise<Officer[]>;
  createOfficer(name: string, departmentId: string): Promise<void>;
  setOfficerActive(id: string, isActive: boolean): Promise<void>;

  createComplaint(user: User, input: NewComplaint): Promise<Complaint>;
  getComplaint(id: string): Promise<Complaint | null>;
  listOwn(userId: string): Promise<Complaint[]>;
  search(filter: ComplaintFilter): Promise<{ items: Complaint[]; total: number }>;
  listAll(since: Date | null): Promise<Complaint[]>;
  listPublic(): Promise<PublicComplaint[]>;
  track(reference: string): Promise<TrackResult | null>;
  updateComplaint(admin: User, current: Complaint, patch: ComplaintPatch): Promise<void>;
  listEvents(complaintId: string, includeInternal: boolean): Promise<ComplaintEvent[]>;
  getCitizen(id: string): Promise<Pick<User, "fullName" | "phone" | "email"> | null>;

  /** Image bytes for the demo store, or a short-lived signed URL from Supabase Storage. */
  getImage(complaint: Complaint): Promise<{ bytes: Buffer; type: string } | { url: string } | null>;

  listNotifications(userId: string): Promise<Notification[]>;
  countUnread(userId: string): Promise<number>;
  markNotificationsRead(userId: string): Promise<void>;
}
