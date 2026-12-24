"use client";

import type { ComponentProps } from "react";

/**
 * Opens a page with a full load. The client router keeps visited pages alive, so after a sign-in it would
 * replay the redirect to the sign-in page, and after a sign-out it would still hold the previous user's pages.
 */
export async function openFresh(path: string) {
  window.location.assign(path);
  // Keeps the button busy while the page loads; ends by itself if the visitor comes back with the back button.
  await new Promise((resolve) => setTimeout(resolve, 4000));
}

/** A form that changes who is signed in. Its action returns the page to open next. */
export function SessionForm({ action, ...props }: Omit<ComponentProps<"form">, "action"> & { action: () => Promise<string> }) {
  return <form action={async () => openFresh(await action())} {...props} />;
}
