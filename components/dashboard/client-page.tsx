"use client";

import type { ComponentType } from "react";
import { useHydrated } from "@/lib/utilities/persisted-store";

/**
 * App pages read browser-only state (localStorage, the clock, the URL), so their
 * content renders after hydration. Wrapping at the page level — rather than
 * hiding `children` in the layout — keeps every route segment in the render
 * tree, which Next.js needs for instant-navigation validation.
 */
export const clientPage = <P extends object>(Page: ComponentType<P>) => {
  const ClientPage = (props: P) => (useHydrated() ? <Page {...props} /> : null);
  ClientPage.displayName = `ClientPage(${Page.displayName ?? Page.name ?? "Page"})`;
  return ClientPage;
};
