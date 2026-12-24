import { STATUS_META, type Status } from "./domain";

/** Mirrors the wording in the `complaints_after_update` trigger in supabase/migrations/0001_schema.sql. */
export function statusNotification(reference: string, status: Status) {
  return {
    title: `${reference}: ${STATUS_META[status].label}`,
    body: STATUS_META[status].citizen,
  };
}
