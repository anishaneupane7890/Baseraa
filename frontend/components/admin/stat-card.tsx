import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export interface StatCardProps {
	label: string;
	value: number | string;
	subtext?: string;
	icon: LucideIcon;
	tone?: "default" | "pending" | "resolved" | "destructive";
	className?: string;
}

const TONE_CLASSES: Record<NonNullable<StatCardProps["tone"]>, string> = {
	default: "bg-secondary text-secondary-foreground",
	pending: "bg-status-pending text-status-pending-foreground",
	resolved: "bg-status-resolved text-status-resolved-foreground",
	destructive: "bg-destructive/15 text-destructive",
};

export function StatCard({
	label,
	value,
	subtext,
	icon: Icon,
	tone = "default",
	className,
}: StatCardProps) {
	return (
		<div
			className={cn(
				"rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)",
				className,
			)}>
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0">
					<p className="text-xs font-medium text-muted-foreground">{label}</p>
					<p className="mt-1.5 font-mono-num text-2xl font-bold text-foreground">
						{value}
					</p>
				</div>
				<div
					className={cn(
						"flex size-9 shrink-0 items-center justify-center rounded-lg",
						TONE_CLASSES[tone],
					)}>
					<Icon className="size-4" aria-hidden="true" />
				</div>
			</div>
			{subtext && <p className="mt-2.5 text-xs text-muted-foreground">{subtext}</p>}
		</div>
	);
}
