"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { PublicShell } from "@/components/layout/PublicShell";
import { Skeleton } from "@/components/ui/Feedback";

function PropertyRedirect() {
  const router = useRouter();
  const sp = useSearchParams();
  useEffect(() => {
    const id = sp.get("id");
    router.replace(id ? `/properties/${encodeURIComponent(id)}` : "/properties");
  }, [router, sp]);
  return (
    <div className="mx-auto max-w-3xl px-5 py-16">
      <Skeleton className="h-[240px] w-full" />
    </div>
  );
}

export default function LegacyPropertyPage() {
  return (
    <PublicShell>
      <Suspense fallback={<div className="py-16 text-center text-ink-secondary">Redirecting…</div>}>
        <PropertyRedirect />
      </Suspense>
    </PublicShell>
  );
}
