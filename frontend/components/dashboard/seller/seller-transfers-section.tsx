import Link from "next/link";

import { DashboardErrorState } from "@/components/dashboard/dashboard-error-state";
import { DashboardFilterBar } from "@/components/dashboard/dashboard-filter-bar";
import { DashboardEmptyState } from "@/components/dashboard/dashboard-tabs";
import { formatDateTime, getStatusBadgeClass } from "@/components/dashboard/dashboard-utils";
import { UrlPagination } from "@/components/filters/url-pagination";
import { AppImage } from "@/components/image/app-image";
import { Badge } from "@/components/ui/badge";
import { fetchSellerTransfers } from "@/lib/services/seller-service";

const ADMIN_STATUS_ITEMS = [
	{ id: "pending", label: "Pending", value: "pending" },
	{ id: "approved", label: "Approved", value: "approved" },
	{ id: "rejected", label: "Rejected", value: "rejected" },
] as const;

export interface SellerTransfersSectionProps {
	filters: OwnershipTransferSearchFilter;
}

export async function SellerTransfersSection({ filters }: SellerTransfersSectionProps) {
	const result = await fetchSellerTransfers(filters);

	const filterBar = (
		<DashboardFilterBar
			filterGroups={[
				{ paramName: "adminStatus", allLabel: "All Reviews", items: ADMIN_STATUS_ITEMS },
			]}
			clearParamNames={["adminStatus", "page"]}
		/>
	);

	if (result.hasError) {
		return (
			<div className="flex flex-col gap-4">
				{filterBar}
				<DashboardErrorState title="Unable to load ownership transfers" />
			</div>
		);
	}

	if (result.data.length === 0) {
		return (
			<div className="flex flex-col gap-4">
				{filterBar}
				<DashboardEmptyState
					title="No ownership transfers submitted"
					description="Submit ownership transfer proof from the Bookings tab after a buyer books your property."
				/>
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-4">
			{filterBar}

			<div className="grid grid-cols-1 gap-4">
				{result.data.map((transfer) => (
					<article
						key={transfer.id}
						className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
						<div className="flex flex-wrap items-start justify-between gap-3">
							<div>
								<Link
									href={`/properties/${transfer.booking.property.id}`}
									className="text-base font-semibold text-foreground hover:underline">
									{transfer.booking.property.title}
								</Link>
								<p className="text-xs text-muted-foreground">
									Submitted {formatDateTime(transfer.createdAt)}
								</p>
							</div>
							<div className="flex flex-wrap items-center gap-2">
								<Badge className={getStatusBadgeClass(transfer.adminStatus)}>
									Admin: {transfer.adminStatus}
								</Badge>
								<Badge
									className={getStatusBadgeClass(
										transfer.buyerVerified ? "approved" : "pending",
									)}>
									Buyer: {transfer.buyerVerified ? "Approved" : "Pending"}
								</Badge>
								{transfer.payoutReleased && (
									<Badge className="bg-status-resolved text-status-resolved-foreground">
										Payout Released
									</Badge>
								)}
							</div>
						</div>

						{transfer.sellerNote && (
							<p className="text-sm text-muted-foreground">{transfer.sellerNote}</p>
						)}

						{transfer.sellerProofImages.length > 0 && (
							<div className="flex flex-wrap gap-2">
								{transfer.sellerProofImages.map((img, idx) => (
									<div
										key={img}
										className="relative size-20 overflow-hidden rounded-lg border border-border bg-muted">
										<AppImage
											src={img}
											alt={`Proof document ${idx + 1}`}
											sizePreset="thumbnail"
											fill
											className="object-cover"
										/>
									</div>
								))}
							</div>
						)}
					</article>
				))}
			</div>

			<UrlPagination meta={result.meta} />
		</div>
	);
}
