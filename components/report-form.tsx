"use client";

import { ImagePlus, LoaderCircle, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { analyzeDraft, findNearby, submitComplaint, type AnalyzeResult, type NearbyReport } from "@/app/actions/complaints";
import { shrinkImage } from "@/lib/shrink-image";
import { LocationPicker, type Location } from "./maps/location-picker";
import { Alert, CategoryIcon, CitizenText, cx, PriorityLabel } from "./ui";

type CategoryOption = { id: string; name: string; nameUr: string };
type Suggestion = Extract<AnalyzeResult, { ok: true }>;

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="card p-5 sm:p-7">
      <h2 className="text-xl font-semibold">{title}</h2>
      {hint && <p className="mt-1 text-[15px] text-muted">{hint}</p>}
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
  const missing = [
    !ready && "a description",
    title.trim().length < 3 && "a title",
    !categoryId && "a category",
    !location && "a location",
  ].filter(Boolean) as string[];

  return (
    <form className="mt-8 space-y-5" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <Section title="What is wrong?">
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
            <button type="button" onClick={() => { URL.revokeObjectURL(photo.url); setPhoto(null); invalidate(); }} className="btn absolute top-3 right-3 bg-white shadow-md hover:bg-brand-50">
              <X aria-hidden className="size-4" /> Remove
            </button>
          </div>
        ) : (
          <label
            htmlFor="photo"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); choosePhoto(e.dataTransfer.files[0]); }}
            className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[#b9c5c0] px-4 py-6 text-center hover:border-brand-700 hover:bg-brand-50 peer-focus-visible:outline-3 peer-focus-visible:outline-active"
          >
            {readingPhoto ? <LoaderCircle aria-hidden className="size-6 animate-spin text-brand-700" /> : <ImagePlus aria-hidden className="size-6 text-brand-700" />}
            <span className="font-semibold">{readingPhoto ? "Preparing your photo…" : "Take or choose a photo"}</span>
            <span className="text-sm text-muted">JPEG, PNG or WebP</span>
          </label>
        )}
        {error?.place === "photo" && <div className="mt-3"><Alert>{error.text}</Alert></div>}

        <div className="mt-6 border-t border-line pt-5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <button type="button" onClick={analyze} disabled={!ready || analyzing} aria-busy={analyzing} className="btn-primary">
              {analyzing ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <Sparkles aria-hidden className="size-4" />}
              {analyzing ? "Analysing…" : suggestion ? "Analyse again" : "Suggest category and title"}
            </button>
            <p className="min-w-0 flex-1 basis-60 text-sm text-muted">
              {readsPhotos ? "Your text and photo are sent to Anthropic's Claude to suggest these." : "Uses the built-in text engine. It does not look at the photo."}
            </p>
          </div>
          {error?.place === "analysis" && <div className="mt-4"><Alert>{error.text}</Alert></div>}
          <div aria-live="polite">
            {suggestion && (
              <div className="mt-5 rounded-lg bg-lime-soft p-4 text-brand-950">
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

      <Section title="Check the details">
        <label htmlFor="title" className="label">Short title</label>
        <input id="title" dir="auto" maxLength={120} className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
        <p className="hint">Shown on the public city map.</p>
        <fieldset className="mt-6">
          <legend className="label">Category</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {categories.map((c) => (
              <label key={c.id} className={cx("flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2 has-focus-visible:outline-3 has-focus-visible:outline-active", categoryId === c.id ? "border-brand-900 bg-brand-50 ring-1 ring-brand-900" : "border-line hover:border-brand-700")}>
                <input type="radio" name="category" value={c.id} checked={categoryId === c.id} onChange={() => setCategoryId(c.id)} className="sr-only" />
                <CategoryIcon id={c.id} className="size-5 shrink-0 text-brand-700" />
                <span className="min-w-0 flex-1 font-medium">{c.name}</span>
                <span lang="ur" dir="rtl" className="urdu text-sm text-muted">{c.nameUr}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </Section>

      <Section title="Where is it?">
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
        <button type="submit" disabled={submitting || analyzing || missing.length > 0} aria-busy={submitting} aria-describedby="missing" className="btn-accent min-h-12 px-6 text-base">
          {submitting && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
          {submitting ? "Submitting…" : "Submit complaint"}
        </button>
        <p id="missing" className="text-sm text-muted">
          {missing.length > 0 && `Still needed: ${new Intl.ListFormat("en").format(missing)}.`}
        </p>
      </div>
    </form>
  );
}
