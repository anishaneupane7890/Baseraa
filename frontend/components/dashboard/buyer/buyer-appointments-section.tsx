import { Calendar } from "lucide-react";
import Link from "next/link";

import { CancelAppointmentButton } from "@/components/dashboard/buyer/cancel-appointment-button";
import { DashboardErrorState } from "@/components/dashboard/dashboard-error-state";
import { DashboardFilterBar } from "@/components/dashboard/dashboard-filter-bar";
import { DashboardEmptyState } from "@/components/dashboard/dashboard-tabs";
import { formatDateTime, getStatusBadgeClass } from "@/components/dashboard/dashboard-utils";
import { UrlPagination } from "@/components/filters/url-pagination";
import { Badge } from "@/components/ui/badge";
import { fetchBuyerAppointments } from "@/lib/services/buyer-service";

const APPOINTMENT_STATUS_ITEMS = [
	{ id: "pending", label: "Pending", value: "pending" },
	{ id: "approved", label: "Approved", value: "approved" },
	{ id: "rejected", label: "Rejected", value: "rejected" },
	{ id: "cancelled", label: "Cancelled", value: "cancelled" },
] as const;

export interface BuyerAppointmentsSectionProps {
	filters: AppointmentSearchFilter;
}

export async function BuyerAppointmentsSection({ filters }: BuyerAppointmentsSectionProps) {
	const result = await fetchBuyerAppointments(filters);

	const filterBar = (
		<DashboardFilterBar
			searchPlaceholder="Search visits by name, contact, or note..."
			filterGroups={[
				{ paramName: "status", allLabel: "All Statuses", items: APPOINTMENT_STATUS_ITEMS },
			]}
			clearParamNames={["searchQuery", "status", "page"]}
		/>
	);

	if (result.hasError) {
		return (
			<div className="flex flex-col gap-4">
				{filterBar}
				<DashboardErrorState title="Unable to load your site visits" />
			</div>
		);
	}

	if (result.data.length === 0) {
		return (
			<div className="flex flex-col gap-4">
				{filterBar}
				<DashboardEmptyState
					title="No site visit appointments"
					description="Schedule a visit from any property listing page to coordinate with the seller."
					actionHref="/properties"
					actionLabel="Find a Property"
				/>
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-4">
			{filterBar}

			<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
				{result.data.map((appt) => (
					<article
						key={appt.id}
						className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
						<div className="flex items-start justify-between gap-3">
							<div>
								<Link
									href={`/properties/${appt.property.id}`}
									className="text-base font-semibold text-foreground hover:underline">
									{appt.property.title}
								</Link>
								<p className="flex items-center gap-1.5 text-xs text-muted-foreground">
									<Calendar className="size-3.5 shrink-0" aria-hidden="true" />
									<span>{formatDateTime(appt.slot.start)}</span>
								</p>
							</div>
							<Badge className={getStatusBadgeClass(appt.status)}>
								{appt.status}
							</Badge>
						</div>

						{appt.note && <p className="text-sm text-muted-foreground">{appt.note}</p>}

						{(appt.status === "pending" || appt.status === "approved") && (
							<div className="mt-auto flex justify-end pt-2">
								<CancelAppointmentButton appointmentId={appt.id} />
							</div>
						)}
					</article>
				))}
			</div>

			<UrlPagination meta={result.meta} />
		</div>
	);
}
