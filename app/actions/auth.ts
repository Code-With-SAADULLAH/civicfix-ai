"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { isDemoMode } from "@/lib/config";
import { store } from "@/lib/data";
import { UserError } from "@/lib/domain";
import { rateLimit } from "@/lib/rate-limit";
import { safePath } from "@/lib/safe-path";
import { enterDemo } from "@/lib/store/demo";

export type AuthState = {
  error?: string;
  notice?: string;
  /** Signed in: the page to open next. */
  goTo?: string;
  fields?: Partial<Record<"fullName" | "email" | "phone" | "password", string>>;
  values?: { fullName?: string; email?: string; phone?: string };
};

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.").max(200));

const Registration = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(80, "Use at most 80 characters."),
  email,
  phone: z
    .string()
    .trim()
    .regex(/^(\+?[0-9][0-9 -]{8,18})?$/, "Enter a valid phone number, or leave this empty."),
  password: z.string().min(8, "Use at least 8 characters.").max(72, "Use at most 72 characters."),
});

const text = (form: FormData, key: string) => String(form.get(key) ?? "");

async function limitAttempts(key: string) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const message = "Too many attempts. Wait a few minutes and try again.";
  rateLimit(`auth:${ip}`, 40, 10 * 60_000, message);
  rateLimit(`auth:${ip}:${key}`, 8, 10 * 60_000, message);
}

const messageOf = (error: unknown) => {
  if (error instanceof UserError) return error.message;
  console.error(error);
  return "Something went wrong on our side. Try again in a moment.";
};

export async function register(_state: AuthState, form: FormData): Promise<AuthState> {
  const values = { fullName: text(form, "fullName"), email: text(form, "email"), phone: text(form, "phone") };
  const parsed = Registration.safeParse({ ...values, password: text(form, "password") });
  if (!parsed.success) {
    const fields: AuthState["fields"] = {};
    for (const issue of parsed.error.issues) fields[issue.path[0] as "email"] ??= issue.message;
    return { fields, values };
  }
  try {
    await limitAttempts(parsed.data.email);
    const result = await store.signUp({ ...parsed.data, phone: parsed.data.phone || null });
    if (result.status === "confirm_email") {
      return { notice: `We sent a confirmation link to ${parsed.data.email}. Open it, then sign in.` };
    }
  } catch (error) {
    return { error: messageOf(error), values };
  }
  return { goTo: safePath(form.get("next"), "/complaints") };
}

export async function login(_state: AuthState, form: FormData): Promise<AuthState> {
  const parsed = email.safeParse(text(form, "email"));
  const values = { email: text(form, "email") };
  if (!parsed.success) return { fields: { email: "Enter a valid email address." }, values };
  let role;
  try {
    await limitAttempts(parsed.data);
    ({ role } = await store.signIn(parsed.data, text(form, "password")));
  } catch (error) {
    return { error: messageOf(error), values };
  }
  return { goTo: safePath(form.get("next"), role === "admin" ? "/admin" : "/complaints") };
}

export async function adminLogin(_state: AuthState, form: FormData): Promise<AuthState> {
  const parsed = email.safeParse(text(form, "email"));
  const values = { email: text(form, "email") };
  if (!parsed.success) return { fields: { email: "Enter a valid email address." }, values };
  try {
    await limitAttempts(parsed.data);
    const user = await store.signIn(parsed.data, text(form, "password"));
    if (user.role !== "admin") {
      await store.signOut();
      return { error: "This account does not have administrator access.", values };
    }
  } catch (error) {
    return { error: messageOf(error), values };
  }
  return { goTo: "/admin" };
}

export async function logout() {
  await store.signOut();
  return "/";
}

export async function enterDemoAs(role: "citizen" | "admin") {
  if (!isDemoMode) throw new Error("Demo sign-in is not available.");
  await enterDemo(role === "admin" ? "admin" : "citizen");
  return role === "admin" ? "/admin" : "/complaints";
}
