import { Eye } from "lucide-react";
import Link from "next/link";

import {
	normalizeOwnershipTransferSearchFilters,
	searchOwnershipTransfers,
} from "@/lib/services/ownership-transfer-service";
import { cn } from "@/lib/utils";

const STATUS_TABS = [
	{ label: "All", value: undefined, href: "/admin/transfers" },
	{ label: "Pending Review", value: "pending", href: "/admin/transfers?adminStatus=pending" },
	{ label: "Approved", value: "approved", href: "/admin/transfers?adminStatus=approved" },
	{ label: "Rejected", value: "rejected", href: "/admin/transfers?adminStatus=rejected" },
] as const;

function getAdminStatusBadgeClass(status: ModerationStatus) {
	switch (status) {
		case "approved":
			return "bg-status-resolved text-status-resolved-foreground";
		case "rejected":
			return "bg-destructive/15 text-destructive";
		case "pending":
		default:
			return "bg-status-pending text-status-pending-foreground";
	}
}

export default async function AdminTransfersPage({
	searchParams,
}: {
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
	const rawParams = await searchParams;
	const filters = await normalizeOwnershipTransferSearchFilters(rawParams);
	const result = await searchOwnershipTransfers(filters);
	const activeStatus = filters.adminStatus;

	return (
		<div className="space-y-6">
			<div>
				<h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
					Ownership Transfers
				</h1>
				<p className="mt-1 text-sm text-muted-foreground">
					Inspect seller proof documents and review transfer records in detail.
				</p>
			</div>

			{/* Status filter tabs (0-JS <Link> navigation) */}
			<nav
				aria-label="Filter transfers by admin review status"
				className="flex flex-wrap gap-2">
				{STATUS_TABS.map((tab) => {
					const isActive = activeStatus === tab.value;
					return (
						<Link
							key={tab.label}
							href={tab.href}
							className={cn(
								"rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors",
								isActive
									? "border-primary bg-primary text-primary-foreground"
									: "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground",
							)}>
							{tab.label}
						</Link>
					);
				})}
			</nav>

			{result.data.length === 0 ? (
				<div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
					No ownership transfers match this filter.
				</div>
			) : (
				<div className="overflow-x-auto rounded-xl border border-border bg-card shadow-(--shadow-card)">
					<table className="w-full min-w-[720px] border-collapse text-left text-sm">
						<thead>
							<tr className="border-b border-border bg-muted/40 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
								<th className="px-4 py-3">Property</th>
								<th className="px-4 py-3">Buyer</th>
								<th className="px-4 py-3">Admin Review</th>
								<th className="px-4 py-3">Buyer Verified</th>
								<th className="px-4 py-3">Payout</th>
								<th className="px-4 py-3 text-right">Inspect</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-border">
							{result.data.map((item) => (
								<tr key={item.id} className="transition-colors hover:bg-muted/20">
									<td className="px-4 py-3">
										<p className="font-medium text-foreground">
											{item.booking.property.title}
										</p>
										<p className="text-xs text-muted-foreground">
											{item.booking.property.city}
										</p>
									</td>
									<td className="px-4 py-3 text-muted-foreground">
										{item.booking.buyer.name}
									</td>
									<td className="px-4 py-3">
										<span
											className={cn(
												"inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize",
												getAdminStatusBadgeClass(item.adminStatus),
											)}>
											{item.adminStatus}
										</span>
									</td>
									<td className="px-4 py-3 text-xs font-medium text-muted-foreground">
										{item.buyerVerified ? "Verified" : "Awaiting Buyer"}
									</td>
									<td className="px-4 py-3 text-xs font-medium text-muted-foreground">
										{item.payoutReleased ? "Released" : "Held in Escrow"}
									</td>
									<td className="px-4 py-3 text-right">
										<Link
											href={`/admin/transfers/${item.id}`}
											aria-label={`View ownership transfer for ${item.booking.property.title}`}
											className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors hover:border-primary hover:bg-accent">
											<Eye className="size-4" aria-hidden="true" />
										</Link>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</div>
	);
}
