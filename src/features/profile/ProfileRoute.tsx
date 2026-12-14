"use client";

import { useSearchParams } from "next/navigation";
import { ProfilePage } from "./ProfilePage";

/** The profile page's address carries the person's id (`?id=`); without one there is nothing to show. */
export function ProfileRoute() {
  const id = useSearchParams().get("id")?.trim();
  if (!id) {
    return <div className="flex h-64 items-center justify-center text-sm text-ink-3">No beneficiary selected. Open one from the Beneficiaries list.</div>;
  }
  return <ProfilePage id={id} />;
}
