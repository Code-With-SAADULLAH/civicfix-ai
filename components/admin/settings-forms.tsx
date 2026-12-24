"use client";

import { LoaderCircle } from "lucide-react";
import { startTransition, useActionState, useId, type FormEvent } from "react";
import { addOfficer, updateCategory, type ActionState } from "@/app/actions/admin";
import { CategoryIcon } from "@/components/ui";
import { SubmitButton } from "@/components/ui/submit-button";
import { useHydrated } from "@/components/ui/use-hydrated";
import { PRIORITIES, PRIORITY_META, type Category, type Department } from "@/lib/domain";

function Message({ state }: { state: ActionState }) {
  return (
    <p role="status" className={state.error ? "text-sm font-medium text-[#9b2415]" : "text-sm font-medium text-brand-700"}>
      {state.error ?? state.ok}
    </p>
  );
}

export function CategoryForm({ category: c, departments }: { category: Category; departments: Department[] }) {
  const id = useId();
  const hydrated = useHydrated();
  const [state, action, pending] = useActionState<ActionState, FormData>(updateCategory.bind(null, c.id), {});
  // Submitted by hand: React would otherwise reset the fields to their old values.
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  };
  return (
    <form onSubmit={submit} className="px-5 py-5">
      <h3 className="flex items-center gap-2.5 font-semibold">
        <CategoryIcon id={c.id} className="size-5 text-brand-600" />{c.name}
        <span lang="ur" dir="rtl" className="urdu text-sm font-normal text-muted">{c.nameUr}</span>
      </h3>
      <div className="mt-3 grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-[1.6fr_1fr_1fr_auto_auto]">
        <div>
          <label htmlFor={`${id}-d`} className="label">Department</label>
          <select id={`${id}-d`} name="departmentId" defaultValue={c.departmentId} className="input">
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-p`} className="label">Usual priority</label>
          <select id={`${id}-p`} name="defaultPriority" defaultValue={c.defaultPriority} className="input">
            {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_META[p].label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-h`} className="label">Target (hours)</label>
          <input id={`${id}-h`} name="slaHours" type="number" min={1} max={2160} required defaultValue={c.slaHours} className="input" />
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-[15px]">
          <input type="checkbox" name="isActive" defaultChecked={c.isActive} className="size-5 accent-brand-700" />In use
        </label>
        <button type="submit" disabled={pending || !hydrated} aria-busy={pending} aria-label={`Save ${c.name}`} className="btn-outline">
          {pending && <LoaderCircle aria-hidden className="size-4 animate-spin" />}Save
        </button>
      </div>
      <div className="mt-2 empty:hidden">{!pending && (state.ok || state.error) && <Message state={state} />}</div>
    </form>
  );
}

export function CrewForm({ departments }: { departments: Department[] }) {
  const [state, action] = useActionState<ActionState, FormData>(addOfficer, {});
  return (
    <form action={action} className="border-t border-line px-5 py-5">
      <h3 className="font-semibold">Add a crew</h3>
      <div className="mt-3 grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <div>
          <label htmlFor="crew-name" className="label">Name</label>
          <input id="crew-name" name="name" required minLength={2} maxLength={80} className="input" />
        </div>
        <div>
          <label htmlFor="crew-dept" className="label">Department</label>
          <select id="crew-dept" name="departmentId" className="input">
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <SubmitButton>Add crew</SubmitButton>
      </div>
      <div className="mt-2"><Message state={state} /></div>
    </form>
  );
}
