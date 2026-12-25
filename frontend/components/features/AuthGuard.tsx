"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useAuth } from "@/lib/providers/AuthProvider";
import { Card, Skeleton } from "@/components/ui/Feedback";
import { IconLock } from "@/components/ui/Icons";

function AuthGuardInner({
  requireAdmin = false,
  children,
}: {
  requireAdmin?: boolean;
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!user) {
    const qs = searchParams.toString();
    const currentTarget = `${pathname}${qs ? `?${qs}` : ""}`;
    const safeNext = currentTarget.startsWith("/") ? currentTarget : requireAdmin ? "/admin" : "/dashboard";
    return (
      <Card className="mx-auto my-12 flex max-w-md flex-col items-center gap-4 p-8 text-center">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-olive-tint text-primary">
          <IconLock className="h-5 w-5" />
        </span>
        <h2 className="font-display text-[22px] font-semibold text-ink">
          Sign in required
        </h2>
        <p className="text-[14px] text-ink-secondary">
          Please sign in with your Baseraa account to access this workspace.
        </p>
        <Link
          href={`/auth?next=${encodeURIComponent(safeNext)}`}
          className="inline-flex h-10 items-center justify-center rounded-[10px] bg-primary px-6 text-[14px] font-medium text-on-primary hover:bg-primary-hover"
        >
          Go to Sign In
        </Link>
      </Card>
    );
  }

  if (requireAdmin && user.role !== "admin") {
    return (
      <Card className="mx-auto my-12 flex max-w-md flex-col items-center gap-4 p-8 text-center">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-status-rejected-bg text-status-rejected">
          <IconLock className="h-5 w-5" />
        </span>
        <h2 className="font-display text-[22px] font-semibold text-ink">
          Admin access required
        </h2>
        <p className="text-[14px] text-ink-secondary">
          Your account (<span className="font-mono-num">{user.accountCode}</span>)
          does not have administrator privileges.
        </p>
        <Link
          href="/dashboard"
          className="inline-flex h-10 items-center justify-center rounded-[10px] border border-outline px-5 text-[14px] font-medium text-ink hover:bg-surface-secondary"
        >
          Return to My Workspace
        </Link>
      </Card>
    );
  }

  return <>{children}</>;
}

export function AuthGuard(props: {
  requireAdmin?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-4">
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <AuthGuardInner {...props} />
    </Suspense>
  );
}
