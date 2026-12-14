import { Suspense } from "react";
import { BeneficiariesPage } from "@/features/beneficiaries/BeneficiariesPage";

// The list reads `?outcome=` from the address, which needs a Suspense boundary while the page is prepared.
export default function Page() {
  return (
    <Suspense fallback={<div className="flex h-64 items-center justify-center text-sm text-ink-3">Loading beneficiaries…</div>}>
      <BeneficiariesPage />
    </Suspense>
  );
}
