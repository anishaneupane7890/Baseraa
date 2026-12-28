import {
	ArrowLeftRight,
	ArrowRight,
	Building2,
	CalendarCheck,
	FileText,
	Users,
	Wallet,
} from "lucide-react";
import Link from "next/link";

import { StatsGrid } from "@/components/admin/stats-grid";
import { fetchAdminStats } from "@/lib/services/admin-service";

const QUICK_SECTIONS = [
	{
		title: "Ownership Transfers",
		description:
			"Inspect seller proof documents, approve or reject transfers, and release escrow payouts.",
		href: "/admin/transfers",
		icon: ArrowLeftRight,
	},
	{
		title: "User Moderation",
		description: "Search platform accounts, toggle admin roles, and ban or unban users.",
		href: "/admin/users",
		icon: Users,
	},
	{
		title: "Escrow & Cancellations",
		description:
			"Review pending booking cancellation requests and monitor active escrow deals.",
		href: "/admin/escrow",
		icon: Wallet,
	},
	{
		title: "Properties",
		description:
			"Audit active listings across categories and remove policy-violating properties.",
		href: "/admin/properties",
		icon: Building2,
	},
	{
		title: "Appointments",
		description: "Monitor scheduled property site visits by status across buyers and sellers.",
		href: "/admin/appointments",
		icon: CalendarCheck,
	},
	{
		title: "Blog Management",
		description: "Publish market trends, buyer guides, and featured editorial articles.",
		href: "/admin/blog",
		icon: FileText,
	},
] as const;

export default async function AdminOverviewPage() {
	const stats = await fetchAdminStats();

	return (
		<div className="space-y-8">
			<div>
				<h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
					Admin Overview
				</h1>
				<p className="mt-1 text-sm text-muted-foreground">
					Platform health, escrow verification queue, and moderation controls.
				</p>
			</div>

			{stats ? (
				<StatsGrid stats={stats} />
			) : (
				<div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
					Unable to load platform statistics right now. Please refresh the page.
				</div>
			)}

			<section aria-label="Admin sections" className="space-y-4">
				<h2 className="font-display text-lg font-semibold text-foreground">
					Quick Navigation
				</h2>
				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{QUICK_SECTIONS.map((section) => {
						const Icon = section.icon;
						return (
							<Link
								key={section.href}
								href={section.href}
								className="group flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-(--shadow-card) transition-colors hover:border-primary/50 hover:bg-accent/30">
								<div>
									<div className="flex items-center justify-between gap-2">
										<div className="flex size-9 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
											<Icon className="size-4" aria-hidden="true" />
										</div>
										<ArrowRight
											className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
											aria-hidden="true"
										/>
									</div>
									<h3 className="mt-3 text-base font-semibold text-foreground">
										{section.title}
									</h3>
									<p className="mt-1 text-xs leading-relaxed text-muted-foreground">
										{section.description}
									</p>
								</div>
							</Link>
						);
					})}
				</div>
			</section>
		</div>
	);
}
