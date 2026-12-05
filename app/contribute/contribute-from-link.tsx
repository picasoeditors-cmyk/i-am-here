"use client";

import { ContributorExperience } from "@/components/contributors/contributor-experience";
import { clientPage } from "@/components/dashboard/client-page";

const ReadToken = () => {
  const token = new URLSearchParams(window.location.search).get("t") ?? "";
  return <ContributorExperience token={token} />;
};

export const ContributeFromLink = clientPage(ReadToken);
