import { Suspense } from "react";
import { ProfileRoute } from "@/features/profile/ProfileRoute";

// The id is read from the address, which needs a Suspense boundary while the page is prepared.
export default function Page() {
  return (
    <Suspense fallback={<div className="flex h-64 items-center justify-center text-sm text-ink-3">Loading beneficiary…</div>}>
      <ProfileRoute />
    </Suspense>
  );
}
