import Link from "next/link";

import { RequestCancelBookingForm } from "@/components/dashboard/buyer/request-cancel-booking-form";
import { DashboardErrorState } from "@/components/dashboard/dashboard-error-state";
import { DashboardFilterBar } from "@/components/dashboard/dashboard-filter-bar";
import { DashboardEmptyState } from "@/components/dashboard/dashboard-tabs";
import { formatCurrency, formatDateTime } from "@/components/dashboard/dashboard-utils";
import { UrlPagination } from "@/components/filters/url-pagination";
import { Badge } from "@/components/ui/badge";
import { fetchBuyerBookings } from "@/lib/services/buyer-service";

export interface BuyerBookingsSectionProps {
	filters: PropertyBookingSearchFilter;
}

export async function BuyerBookingsSection({ filters }: BuyerBookingsSectionProps) {
	const result = await fetchBuyerBookings(filters);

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
				<DashboardErrorState title="Unable to load your property bookings" />
			</div>
		);
	}

	if (result.data.length === 0) {
		return (
			<div className="flex flex-col gap-4">
				{filterBar}
				<DashboardEmptyState
					title="No property bookings yet"
					description="Completed full property bookings will appear here."
					actionHref="/properties"
					actionLabel="Browse Properties"
				/>
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-4">
			{filterBar}

			<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
				{result.data.map((booking) => (
					<article
						key={booking.id}
						className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
						<div className="flex items-start justify-between gap-3">
							<div>
								<Link
									href={`/properties/${booking.property.id}`}
									className="text-base font-semibold text-foreground hover:underline">
									{booking.property.title}
								</Link>
								<p className="text-xs text-muted-foreground">
									Booked on {formatDateTime(booking.createdAt)}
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
									Active
								</Badge>
							)}
						</div>

						<dl className="grid grid-cols-2 gap-2 text-sm">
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

						{!booking.cancelledAt && !booking.cancelRequested && (
							<RequestCancelBookingForm bookingId={booking.id} />
						)}
					</article>
				))}
			</div>

			<UrlPagination meta={result.meta} />
		</div>
	);
}
