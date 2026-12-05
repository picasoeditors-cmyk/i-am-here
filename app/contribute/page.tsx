import type { Metadata } from "next";
import { ContributeFromLink } from "./contribute-from-link";

export const metadata: Metadata = {
  title: "Share a memory",
  robots: { index: false, follow: false },
};

/** The invitation token travels in the query (`?t=`), so this page can be served as a static file. */
export default function ContributePage() {
  return <ContributeFromLink />;
}
