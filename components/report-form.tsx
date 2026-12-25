"use client";

import { ImagePlus, CircleCheck, Circle, ListChecks, LoaderCircle, Phone, X } from "lucide-react";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { analyzeDraft, findNearby, submitComplaint, type AnalyzeResult, type NearbyReport } from "@/app/actions/complaints";
import { shrinkImage } from "@/lib/shrink-image";
import { LocationPicker, type Location } from "./maps/location-picker";
import { Alert, CategoryIcon, CitizenText, cx, PriorityLabel } from "./ui";

type CategoryOption = { id: string; name: string; nameUr: string };
type Suggestion = Extract<AnalyzeResult, { ok: true }>;

function Section({ step, title, children }: { step: number; title: string; children: ReactNode }) {
  return (
    <section className="card p-5 sm:p-7">
      <h2 className="flex items-center gap-3 text-xl font-semibold">
        <span aria-hidden className="grid size-7 place-items-center rounded-full bg-navy-900 text-sm text-white">{step}</span>{title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function ReportForm({ categories, readsPhotos }: { categories: CategoryOption[]; readsPhotos: boolean }) {
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [location, setLocation] = useState<Location | null>(null);
  const [address, setAddress] = useState("");
  const [nearby, setNearby] = useState<NearbyReport[]>([]);
  const [error, setError] = useState<{ place: "photo" | "analysis" | "submit"; text: string } | null>(null);
  const [analyzing, startAnalysis] = useTransition();
  const [submitting, startSubmit] = useTransition();
  const [readingPhoto, setReadingPhoto] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  // Look for existing reports once we know the place and the kind of problem.
  useEffect(() => {
    if (!location || !categoryId) return;
    let stale = false;
    const timer = setTimeout(async () => {
      const found = await findNearby({ ...location, categoryId, description }).catch(() => []);
      if (!stale) setNearby(found);
    }, 500);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [location, categoryId, description]);

  /** An analysis describes one exact text and photo, so any edit retires it. */
  const invalidate = () => setSuggestion(null);

  async function choosePhoto(file: File | undefined) {
    if (!file) return;
    setError(null);
    setReadingPhoto(true);
    try {
      const small = await shrinkImage(file);
      if (photo) URL.revokeObjectURL(photo.url);
      setPhoto({ file: small, url: URL.createObjectURL(small) });
      invalidate();
    } catch {
      setError({ place: "photo", text: "This photo could not be opened. Use a JPEG, PNG or WebP image." });
    }
    setReadingPhoto(false);
    if (fileInput.current) fileInput.current.value = "";
  }

  function draft() {
    const form = new FormData();
    form.set("description", description);
    if (photo) form.set("image", photo.file);
    return form;
  }

  function analyze() {
    setError(null);
    startAnalysis(async () => {
      const result = await analyzeDraft(draft()).catch(
        (): AnalyzeResult => ({ ok: false, error: "We could not reach the server. Check your connection and try again." }),
      );
      if (!result.ok) return setError({ place: "analysis", text: result.error });
      setSuggestion(result);
      setTitle(result.analysis.title);
      setCategoryId(result.analysis.categoryId);
    });
  }

  function submit() {
    setError(null);
    const form = draft();
    form.set("title", title);
    form.set("categoryId", categoryId);
    form.set("address", address);
    if (location) {
      form.set("lat", String(location.lat));
      form.set("lng", String(location.lng));
    }
    if (suggestion) form.set("token", suggestion.token);
    startSubmit(async () => {
      const result = await submitComplaint(form);
      // On success the server redirects, so there is only a result when something is wrong.
      if (result?.error) setError({ place: "submit", text: result.error });
    });
  }

  const ready = description.trim().length >= 10;
  const checklist = [
    { label: "Description", need: "a description", done: ready },
    { label: "Title", need: "a title", done: title.trim().length >= 3 },
    { label: "Category", need: "a category", done: Boolean(categoryId) },
    { label: "Location", need: "a location", done: Boolean(location) },
    { label: "Photo (optional)", done: Boolean(photo) },
  ];
  const missing = checklist.flatMap((c) => (c.need && !c.done ? [c.need] : []));

  return (
    <form className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <div className="min-w-0 space-y-5">
      <Section step={1} title="What is wrong?">
        <label htmlFor="description" className="label">Describe the problem</label>
        <textarea
          id="description" dir="auto" rows={5} maxLength={2000} className="input" value={description}
          onChange={(e) => { setDescription(e.target.value); invalidate(); }}
          placeholder="For example: The manhole outside the school gate has no cover."
        />
        <p className="hint">Say what it is and why it matters. Avoid names and phone numbers.</p>

        <p className="label mt-6">Photo <span className="font-normal text-muted">(optional, but it helps a lot)</span></p>
        <input ref={fileInput} id="photo" type="file" accept="image/jpeg,image/png,image/webp" className="peer sr-only" onChange={(e) => choosePhoto(e.target.files?.[0])} />
        {photo ? (
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element -- local preview of a file that has not been uploaded */}
            <img src={photo.url} alt="Your photo" className="max-h-80 w-full rounded-lg bg-canvas object-contain" />
            <button type="button" onClick={() => { URL.revokeObjectURL(photo.url); setPhoto(null); invalidate(); }} className="btn absolute top-3 right-3 bg-white shadow-md hover:bg-teal-50">
              <X aria-hidden className="size-4" /> Remove
            </button>
          </div>
        ) : (
          <label
            htmlFor="photo"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); choosePhoto(e.dataTransfer.files[0]); }}
            className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[#b4bfce] px-4 py-6 text-center hover:border-teal-700 hover:bg-teal-50 peer-focus-visible:outline-3 peer-focus-visible:outline-active"
          >
            {readingPhoto ? <LoaderCircle aria-hidden className="size-6 animate-spin text-teal-700" /> : <ImagePlus aria-hidden className="size-6 text-teal-700" />}
            <span className="font-semibold">{readingPhoto ? "Preparing your photo…" : "Take or choose a photo"}</span>
            <span className="text-sm text-muted">JPEG, PNG or WebP</span>
          </label>
        )}
        {error?.place === "photo" && <div className="mt-3"><Alert>{error.text}</Alert></div>}

        <div className="mt-6 border-t border-line pt-5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <button type="button" onClick={analyze} disabled={!ready || analyzing} aria-busy={analyzing} className="btn-outline">
              {analyzing ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <ListChecks aria-hidden className="size-4" />}
              {analyzing ? "Analysing…" : suggestion ? "Analyse again" : "Suggest category and title"}
            </button>
            <p className="min-w-0 flex-1 basis-60 text-sm text-muted">
              {readsPhotos ? "Your text and photo are sent to Anthropic's Claude to suggest these." : "Uses the built-in text engine. It does not look at the photo."}
            </p>
          </div>
          {error?.place === "analysis" && <div className="mt-4"><Alert>{error.text}</Alert></div>}
          <div aria-live="polite">
            {suggestion && (
              <div className="mt-5 rounded-md border border-teal-200 bg-teal-50 p-4">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                  <span className="font-semibold">{categories.find((c) => c.id === suggestion.analysis.categoryId)?.name}</span>
                  <PriorityLabel priority={suggestion.analysis.priority} />
                  <span className="text-sm">{Math.round(suggestion.analysis.confidence * 100)}% confident</span>
                </div>
                <p className="mt-1.5 text-[15px]">{suggestion.analysis.reasoning}</p>
                {suggestion.degraded && <p className="mt-2 text-sm font-medium">The AI model is not reachable right now, so this comes from the built-in text engine.</p>}
                {suggestion.hadPhoto && !suggestion.analysis.imageAnalyzed && <p className="mt-2 text-sm font-medium">The photo was not analysed. Staff will look at it.</p>}
                {suggestion.analysis.imageMatchesText === false && <p className="mt-2 text-sm font-medium">The photo does not seem to show what you described. Check that it is the right one.</p>}
                <p className="mt-2 text-sm">Check the details below and change anything that is wrong. Staff make the final decision on priority.</p>
              </div>
            )}
          </div>
        </div>
      </Section>

      <Section step={2} title="Check the details">
        <label htmlFor="title" className="label">Short title</label>
        <input id="title" dir="auto" maxLength={120} className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
        <p className="hint">Shown on the public city map.</p>
        <fieldset className="mt-6">
          <legend className="label">Category</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {categories.map((c) => (
              <label key={c.id} className={cx("flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2 has-focus-visible:outline-3 has-focus-visible:outline-active", categoryId === c.id ? "border-teal-700 bg-teal-50 ring-1 ring-teal-700" : "border-line hover:border-teal-700")}>
                <input type="radio" name="category" value={c.id} checked={categoryId === c.id} onChange={() => setCategoryId(c.id)} className="sr-only" />
                <CategoryIcon id={c.id} className="size-5 shrink-0 text-teal-700" />
                <span className="min-w-0 flex-1 font-medium">{c.name}</span>
                <span lang="ur" dir="rtl" className="urdu text-sm text-muted">{c.nameUr}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </Section>

      <Section step={3} title="Where is it?">
        <LocationPicker value={location} onChange={setLocation} />
        <label htmlFor="address" className="label mt-5">Landmark or address <span className="font-normal text-muted">(optional)</span></label>
        <input id="address" dir="auto" maxLength={200} className="input" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street 4, opposite the mosque" />
      </Section>

      <div aria-live="polite">
        {nearby.length > 0 && location && categoryId && (
          <Alert tone="info">
            <p className="font-semibold">Someone may have reported this already</p>
            <ul className="mt-1.5 space-y-1">
              {nearby.map((n) => <li key={n.id}><CitizenText>{n.title}</CitizenText>, about {n.distance} m away, reported {n.reported}</li>)}
            </ul>
            <p className="mt-1.5">If yours is the same problem, you do not need to send it again. If it is different or worse now, go ahead.</p>
          </Alert>
        )}
      </div>

      {error?.place === "submit" && <Alert>{error.text}</Alert>}
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={submitting || analyzing || missing.length > 0} aria-busy={submitting} aria-describedby="missing" className="btn-primary min-h-12 px-6 text-base">
          {submitting && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
          {submitting ? "Submitting…" : "Submit complaint"}
        </button>
        <p id="missing" className="text-sm text-muted">
          {missing.length > 0 && `Still needed: ${new Intl.ListFormat("en").format(missing)}.`}
        </p>
      </div>
      </div>

      <aside className="space-y-5 max-lg:hidden lg:sticky lg:top-24">
        <section className="card p-5">
          <h2 className="font-semibold">Your report</h2>
          <ul className="mt-3 space-y-2.5 text-[15px]">
            {checklist.map((c) => (
              <li key={c.label} className={cx("flex items-center gap-2.5", !c.done && "text-muted")}>
                {c.done ? <CircleCheck aria-hidden className="size-5 text-teal-600" /> : <Circle aria-hidden className="size-5 text-[#a3b0c2]" />}
                {c.label}<span className="sr-only">{c.done ? ": done" : ": not filled in"}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="card p-5 text-[15px]">
          <h2 className="font-semibold">After you submit</h2>
          <p className="mt-2 text-muted">You get a reference number. Staff review the complaint, assign a crew, and you are notified at every change.</p>
        </section>
        <p className="flex gap-3 rounded-lg border border-[#f0b9b1] bg-[#fdf0ee] p-4 text-[15px] text-[#7d1d12]">
          <Phone aria-hidden className="mt-0.5 size-5 shrink-0" />
          <span>Is someone in danger now? Do not wait for a reply here. Call <a href="tel:1122" className="font-semibold underline underline-offset-4">Rescue 1122</a>.</span>
        </p>
      </aside>
    </form>
  );
}
