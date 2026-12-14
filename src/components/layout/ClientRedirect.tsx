"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

/** For pages that must redirect without a server (a static export). The link covers a slow or blocked script. */
export function ClientRedirect({ to }: { to: string }) {
  const router = useRouter();
  useEffect(() => { router.replace(to); }, [router, to]);
  return <Link href={to} className="sr-only">Continue</Link>;
}
