"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * False until React controls the page. Forms with an onSubmit handler keep their button disabled
 * until then, or the browser would submit them itself and put the fields in the address bar.
 */
export const useHydrated = () => useSyncExternalStore(subscribe, () => true, () => false);
