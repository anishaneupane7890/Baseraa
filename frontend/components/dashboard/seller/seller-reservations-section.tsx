import Link from "next/link";

import { DashboardErrorState } from "@/components/dashboard/dashboard-error-state";
import { DashboardFilterBar } from "@/components/dashboard/dashboard-filter-bar";
import { DashboardEmptyState } from "@/components/dashboard/dashboard-tabs";
import {
	formatCurrency,
	formatDateTime,
	getStatusBadgeClass,
} from "@/components/dashboard/dashboard-utils";
import { UrlPagination } from "@/components/filters/url-pagination";
import { Badge } from "@/components/ui/badge";
import { fetchSellerReservations } from "@/lib/services/seller-service";

const RESERVATION_STATUS_ITEMS = [
	{ id: "reserved", label: "Reserved", value: "reserved" },
	{ id: "booked", label: "Booked", value: "booked" },
	{ id: "cancelled", label: "Cancelled", value: "cancelled" },
] as const;

export interface SellerReservationsSectionProps {
	filters: BookingReservationSearchFilter;
}

export async function SellerReservationsSection({ filters }: SellerReservationsSectionProps) {
	const result = await fetchSellerReservations(filters);

	const filterBar = (
		<DashboardFilterBar
			filterGroups={[
				{
					paramName: "bookingStatus",
					allLabel: "All Statuses",
					items: RESERVATION_STATUS_ITEMS,
				},
			]}
			clearParamNames={["bookingStatus", "page"]}
		/>
	);

	if (result.hasError) {
		return (
			<div className="flex flex-col gap-4">
				{filterBar}
				<DashboardErrorState title="Unable to load incoming reservations" />
			</div>
		);
	}

	if (result.data.length === 0) {
		return (
			<div className="flex flex-col gap-4">
				{filterBar}
				<DashboardEmptyState
					title="No incoming reservations"
					description="Buyer reservations for your listed properties will appear here."
				/>
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-4">
			{filterBar}

			<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
				{result.data.map((res) => (
					<article
						key={res.id}
						className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
						<div className="flex items-start justify-between gap-3">
							<div>
								<Link
									href={`/properties/${res.property.id}`}
									className="text-base font-semibold text-foreground hover:underline">
									{res.property.title}
								</Link>
								<p className="text-xs text-muted-foreground">
									Buyer: {res.buyer.name}
								</p>
							</div>
							<Badge className={getStatusBadgeClass(res.bookingStatus)}>
								{res.bookingStatus}
							</Badge>
						</div>

						<dl className="grid grid-cols-2 gap-2 text-sm">
							<div>
								<dt className="text-xs text-muted-foreground">Booking Fee</dt>
								<dd className="font-medium text-foreground">
									{formatCurrency(
										res.bookingPricePaid,
										res.property.currencyCode,
									)}
								</dd>
							</div>
							<div>
								<dt className="text-xs text-muted-foreground">Proposed Meeting</dt>
								<dd className="font-medium text-foreground">
									{formatDateTime(res.proposedMeetingTime)}
								</dd>
							</div>
						</dl>
					</article>
				))}
			</div>

			<UrlPagination meta={result.meta} />
		</div>
	);
}
