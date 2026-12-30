import { Calendar } from "lucide-react";
import Link from "next/link";

import { DashboardErrorState } from "@/components/dashboard/dashboard-error-state";
import { DashboardFilterBar } from "@/components/dashboard/dashboard-filter-bar";
import { DashboardEmptyState } from "@/components/dashboard/dashboard-tabs";
import { formatDateTime, getStatusBadgeClass } from "@/components/dashboard/dashboard-utils";
import { AppointmentDecisionButtons } from "@/components/dashboard/seller/appointment-decision-buttons";
import { UrlPagination } from "@/components/filters/url-pagination";
import { Badge } from "@/components/ui/badge";
import { fetchSellerAppointments } from "@/lib/services/seller-service";

const APPOINTMENT_STATUS_ITEMS = [
	{ id: "pending", label: "Pending", value: "pending" },
	{ id: "approved", label: "Approved", value: "approved" },
	{ id: "rejected", label: "Rejected", value: "rejected" },
	{ id: "cancelled", label: "Cancelled", value: "cancelled" },
] as const;

export interface SellerAppointmentsSectionProps {
	filters: AppointmentSearchFilter;
}

export async function SellerAppointmentsSection({ filters }: SellerAppointmentsSectionProps) {
	const result = await fetchSellerAppointments(filters);

	const filterBar = (
		<DashboardFilterBar
			searchPlaceholder="Search visits by buyer name, contact, or note..."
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
				<DashboardErrorState title="Unable to load site visit requests" />
			</div>
		);
	}

	if (result.data.length === 0) {
		return (
			<div className="flex flex-col gap-4">
				{filterBar}
				<DashboardEmptyState
					title="No site visit requests"
					description="Incoming buyer visit appointments for your properties will appear here."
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
								<p className="text-xs text-muted-foreground">
									Buyer: {appt.buyer.name}
								</p>
								<p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
									<Calendar className="size-3.5 shrink-0" aria-hidden="true" />
									<span>{formatDateTime(appt.slot.start)}</span>
								</p>
							</div>
							<Badge className={getStatusBadgeClass(appt.status)}>
								{appt.status}
							</Badge>
						</div>

						{appt.note && <p className="text-sm text-muted-foreground">{appt.note}</p>}

						{appt.status === "pending" && (
							<div className="mt-auto flex justify-end pt-2">
								<AppointmentDecisionButtons appointmentId={appt.id} />
							</div>
						)}
					</article>
				))}
			</div>

			<UrlPagination meta={result.meta} />
		</div>
	);
}
