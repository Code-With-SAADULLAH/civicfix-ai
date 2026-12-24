import { getViewer, getVisibleComplaint, store } from "@/lib/data";

/** Photos are private: only the person who filed the complaint and administrators can load them. */
export async function GET(_request: Request, { params }: RouteContext<"/api/complaints/[id]/image">) {
  const { id } = await params;
  const user = await getViewer();
  const complaint = user && (await getVisibleComplaint(user, id));
  const image = complaint?.hasImage ? await store.getImage(complaint) : null;
  if (!image) return new Response("Not found", { status: 404 });
  if ("url" in image) {
    return new Response(null, { status: 302, headers: { location: image.url, "cache-control": "private, no-store" } });
  }
  return new Response(new Uint8Array(image.bytes), {
    headers: { "content-type": image.type, "cache-control": "private, max-age=300", "x-content-type-options": "nosniff" },
  });
}
