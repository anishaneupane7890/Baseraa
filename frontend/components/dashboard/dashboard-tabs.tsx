import Link from "next/link";

import { cn } from "@/lib/utils";

export interface DashboardTabItem {
	id: string;
	label: string;
	href: string;
	count?: number;
}

export interface DashboardTabsProps {
	tabs: DashboardTabItem[];
	activeTab: string;
}

export function DashboardTabs({ tabs, activeTab }: DashboardTabsProps) {
	return (
		<nav
			aria-label="Dashboard sections"
			className="flex items-center gap-1.5 overflow-x-auto border-b border-border pb-2">
			{tabs.map((tab) => {
				const isActive = tab.id === activeTab;
				return (
					<Link
						key={tab.id}
						href={tab.href}
						aria-current={isActive ? "page" : undefined}
						className={cn(
							"inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
							isActive
								? "bg-primary text-primary-foreground"
								: "text-muted-foreground hover:bg-muted hover:text-foreground",
						)}>
						<span>{tab.label}</span>
						{typeof tab.count === "number" && (
							<span
								className={cn(
									"rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums",
									isActive
										? "bg-primary-foreground/20 text-primary-foreground"
										: "bg-muted text-muted-foreground",
								)}>
								{tab.count}
							</span>
						)}
					</Link>
				);
			})}
		</nav>
	);
}

export function DashboardSectionSkeleton() {
	return (
		<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
			{Array.from({ length: 4 }).map((_, index) => (
				<div
					key={index}
					className="h-40 animate-pulse rounded-xl border border-border bg-card p-5"
				/>
			))}
		</div>
	);
}

export function DashboardEmptyState({
	title,
	description,
	actionHref,
	actionLabel,
}: {
	title: string;
	description: string;
	actionHref?: string;
	actionLabel?: string;
}) {
	return (
		<div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-card/50 px-6 py-12 text-center">
			<h3 className="text-base font-semibold text-foreground">{title}</h3>
			<p className="max-w-md text-sm text-muted-foreground">{description}</p>
			{actionHref && actionLabel && (
				<Link
					href={actionHref}
					className="mt-2 inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">
					{actionLabel}
				</Link>
			)}
		</div>
	);
}
