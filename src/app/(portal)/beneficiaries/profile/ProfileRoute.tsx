"use client";

import { useSearchParams } from "next/navigation";
import { ProfilePage } from "@/features/profile/ProfilePage";

export function ProfileRoute() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id");

  if (!id) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-ink-3">
        No beneficiary ID was provided.
      </div>
    );
  }

  return <ProfilePage id={id} />;
}
