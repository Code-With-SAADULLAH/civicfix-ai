"use client";

import { startTransition, useActionState, useId, useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { updateComplaint, type ActionState } from "@/app/actions/admin";
import { Alert } from "@/components/ui";
import { useHydrated } from "@/components/ui/use-hydrated";
import { PRIORITIES, PRIORITY_META, STATUS_META, TRANSITIONS, type Priority, type Status } from "@/lib/domain";

type Current = {
  id: string; status: Status; priority: Priority; categoryId: string; departmentId: string; officerId: string; updatedAt: string;
};
type Props = {
  current: Current;
  categories: { id: string; name: string; departmentId: string }[];
  departments: { id: string; name: string }[];
  officers: { id: string; name: string; departmentId: string }[];
};

export function UpdateForm(props: Props) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateComplaint.bind(null, props.current.id), {});
  return (
    <div className="space-y-4">
      {/* Remounts with fresh values once a change is saved; keeps what was typed after an error. */}
      <Fields key={props.current.updatedAt} {...props} pending={pending} onSave={(data) => startTransition(() => action(data))} />
      {!pending && state.error && <Alert>{state.error}</Alert>}
      {!pending && state.ok && <Alert tone="success">{state.ok}</Alert>}
    </div>
  );
}

function Fields({ current, categories, departments, officers, pending, onSave }: Props & { pending: boolean; onSave: (data: FormData) => void }) {
  const id = useId();
  const hydrated = useHydrated();
  const [status, setStatus] = useState(current.status);
  const [categoryId, setCategoryId] = useState(current.categoryId);
  const [departmentId, setDepartmentId] = useState(current.departmentId);
  const [officerId, setOfficerId] = useState(current.officerId);
  const crews = officers.filter((o) => o.departmentId === departmentId);

  const chooseDepartment = (next: string) => {
    setDepartmentId(next);
    if (next !== departmentId) setOfficerId("");
  };
  const chooseCategory = (next: string) => {
    const home = (c: string) => categories.find((x) => x.id === c)?.departmentId ?? "";
    // Follow the category's own department unless staff chose a different one on purpose.
    if (departmentId && departmentId === home(categoryId)) chooseDepartment(home(next));
    setCategoryId(next);
  };
  const chooseStatus = (next: Status) => {
    setStatus(next);
    if (!departmentId && (next === "assigned" || next === "in_progress")) {
      chooseDepartment(categories.find((c) => c.id === categoryId)?.departmentId ?? "");
    }
  };
  // Submitted by hand because React clears a form after its action, which would lose the note on an error.
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSave(new FormData(e.currentTarget));
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor={`${id}-s`} className="label">Status</label>
        <select id={`${id}-s`} name="status" value={status} onChange={(e) => chooseStatus(e.target.value as Status)} className="input">
          {[current.status, ...TRANSITIONS[current.status]].map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor={`${id}-d`} className="label">Department</label>
        <select id={`${id}-d`} name="departmentId" value={departmentId} onChange={(e) => chooseDepartment(e.target.value)} className="input">
          <option value="">Not assigned</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor={`${id}-o`} className="label">Crew</label>
        <select id={`${id}-o`} name="officerId" value={officerId} onChange={(e) => setOfficerId(e.target.value)} className="input">
          <option value="">{departmentId ? "No crew yet" : "Choose a department first"}</option>
          {crews.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${id}-p`} className="label">Priority</label>
          <select id={`${id}-p`} name="priority" defaultValue={current.priority} className="input">
            {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_META[p].label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-c`} className="label">Category</label>
          <select id={`${id}-c`} name="categoryId" value={categoryId} onChange={(e) => chooseCategory(e.target.value)} className="input">
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor={`${id}-n`} className="label">Note</label>
        <textarea id={`${id}-n`} name="note" rows={3} maxLength={1000} dir="auto" className="input" />
        <label className="mt-2 flex min-h-8 cursor-pointer items-center gap-2.5 text-[15px]">
          <input type="checkbox" name="notePublic" className="size-5 accent-brand-700" />Send to the citizen
        </label>
      </div>
      <button type="submit" disabled={pending || !hydrated} aria-busy={pending} className="btn-primary w-full">
        {pending && <LoaderCircle aria-hidden className="size-4 animate-spin" />}Save changes
      </button>
    </form>
  );
}
