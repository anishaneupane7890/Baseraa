import Link from "next/link";

import { DashboardErrorState } from "@/components/dashboard/dashboard-error-state";
import { DashboardFilterBar } from "@/components/dashboard/dashboard-filter-bar";
import { DashboardEmptyState } from "@/components/dashboard/dashboard-tabs";
import { formatCurrency, formatDateTime } from "@/components/dashboard/dashboard-utils";
import { SubmitTransferForm } from "@/components/dashboard/seller/submit-transfer-form";
import { UrlPagination } from "@/components/filters/url-pagination";
import { Badge } from "@/components/ui/badge";
import { fetchSellerBookings } from "@/lib/services/seller-service";

export interface SellerBookingsSectionProps {
	filters: PropertyBookingSearchFilter;
}

export async function SellerBookingsSection({ filters }: SellerBookingsSectionProps) {
	const result = await fetchSellerBookings(filters);

	const filterBar = (
		<DashboardFilterBar
			searchPlaceholder="Search bookings by payment reference..."
			clearParamNames={["searchQuery", "page"]}
		/>
	);

	if (result.hasError) {
		return (
			<div className="flex flex-col gap-4">
				{filterBar}
				<DashboardErrorState title="Unable to load property bookings" />
			</div>
		);
	}

	if (result.data.length === 0) {
		return (
			<div className="flex flex-col gap-4">
				{filterBar}
				<DashboardEmptyState
					title="No property bookings yet"
					description="When buyers complete a full booking on your listings, you can submit ownership transfer proof here."
				/>
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-4">
			{filterBar}

			<div className="grid grid-cols-1 gap-4">
				{result.data.map((booking) => (
					<article
						key={booking.id}
						className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
						<div className="flex flex-wrap items-start justify-between gap-3">
							<div>
								<Link
									href={`/properties/${booking.property.id}`}
									className="text-base font-semibold text-foreground hover:underline">
									{booking.property.title}
								</Link>
								<p className="text-xs text-muted-foreground">
									Buyer: {booking.buyer.name} •{" "}
									{formatDateTime(booking.createdAt)}
								</p>
							</div>
							{booking.cancelledAt ? (
								<Badge variant="destructive">Cancelled</Badge>
							) : booking.cancelRequested ? (
								<Badge className="bg-status-pending text-status-pending-foreground">
									Cancel Requested
								</Badge>
							) : (
								<Badge className="bg-status-resolved text-status-resolved-foreground">
									Booked
								</Badge>
							)}
						</div>

						<dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
							<div>
								<dt className="text-xs text-muted-foreground">Amount Paid</dt>
								<dd className="font-medium text-foreground">
									{formatCurrency(
										booking.amountPaid,
										booking.property.currencyCode,
									)}
								</dd>
							</div>
							<div>
								<dt className="text-xs text-muted-foreground">Payment Reference</dt>
								<dd className="truncate font-mono text-xs text-foreground">
									{booking.paymentReference ?? "—"}
								</dd>
							</div>
						</dl>

						{!booking.cancelledAt && <SubmitTransferForm bookingId={booking.id} />}
					</article>
				))}
			</div>

			<UrlPagination meta={result.meta} />
		</div>
	);
}
