import { ArrowLeft, LayoutDashboard, ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
	title: "Access Forbidden — Baseraa",
	description: "You do not have permission to view this page.",
};

export default function ForbiddenPage() {
	return (
		<div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center gap-6 py-12 text-center">
			<div className="flex size-16 items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive">
				<ShieldAlert className="size-8" aria-hidden="true" />
			</div>

			<div className="flex flex-col gap-2">
				<p className="font-mono text-xs font-semibold uppercase tracking-widest text-muted-foreground">
					Error 403
				</p>
				<h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
					Access Forbidden
				</h1>
				<p className="text-sm leading-relaxed text-muted-foreground">
					You don&apos;t have permission to access this page. If you believe this is a
					mistake, please sign in with an authorized account or return to your dashboard.
				</p>
			</div>

			<div className="flex flex-wrap items-center justify-center gap-3">
				<Link
					href="/"
					className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary">
					<ArrowLeft className="size-4" aria-hidden="true" />
					<span>Back to Home</span>
				</Link>

				<Link
					href="/dashboard"
					className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
					<LayoutDashboard className="size-4" aria-hidden="true" />
					<span>Go to Dashboard</span>
				</Link>
			</div>
		</div>
	);
}
