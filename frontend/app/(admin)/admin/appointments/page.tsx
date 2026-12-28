import Link from "next/link";

import {
	normalizeAppointmentSearchFilters,
	searchAppointments,
} from "@/lib/services/appointment-service";
import { cn } from "@/lib/utils";

const STATUS_TABS = [
	{ label: "All", value: undefined, href: "/admin/appointments" },
	{ label: "Pending", value: "pending", href: "/admin/appointments?status=pending" },
	{ label: "Approved", value: "approved", href: "/admin/appointments?status=approved" },
	{ label: "Rejected", value: "rejected", href: "/admin/appointments?status=rejected" },
	{ label: "Cancelled", value: "cancelled", href: "/admin/appointments?status=cancelled" },
] as const;

function getAppointmentStatusClass(status: AppointmentStatus) {
	switch (status) {
		case "approved":
			return "bg-status-resolved text-status-resolved-foreground";
		case "rejected":
		case "cancelled":
			return "bg-destructive/15 text-destructive";
		case "pending":
		default:
			return "bg-status-pending text-status-pending-foreground";
	}
}

export default async function AdminAppointmentsPage({
	searchParams,
}: {
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
	const rawParams = await searchParams;
	const filters = await normalizeAppointmentSearchFilters(rawParams);
	const result = await searchAppointments(filters);

	return (
		<div className="space-y-6">
			<div>
				<h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
					Appointments
				</h1>
				<p className="mt-1 text-sm text-muted-foreground">
					Oversight of all scheduled property site visits across buyers and sellers.
				</p>
			</div>

			<nav aria-label="Filter appointments by status" className="flex flex-wrap gap-2">
				{STATUS_TABS.map((tab) => (
					<Link
						key={tab.label}
						href={tab.href}
						className={cn(
							"rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors",
							filters.status === tab.value
								? "border-primary bg-primary text-primary-foreground"
								: "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground",
						)}>
						{tab.label}
					</Link>
				))}
			</nav>

			{result.data.length === 0 ? (
				<div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
					No appointments match this filter.
				</div>
			) : (
				<div className="overflow-x-auto rounded-xl border border-border bg-card shadow-(--shadow-card)">
					<table className="w-full min-w-[720px] border-collapse text-left text-sm">
						<thead>
							<tr className="border-b border-border bg-muted/40 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
								<th className="px-4 py-3">Property</th>
								<th className="px-4 py-3">Buyer</th>
								<th className="px-4 py-3">Scheduled For</th>
								<th className="px-4 py-3">Status</th>
								<th className="px-4 py-3">Notes</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-border">
							{result.data.map((appt) => (
								<tr key={appt.id} className="transition-colors hover:bg-muted/20">
									<td className="px-4 py-3">
										<Link
											href={`/properties/${appt.property.id}`}
											className="font-medium text-foreground hover:text-primary">
											{appt.property.title}
										</Link>
										<p className="text-xs text-muted-foreground">
											{appt.property.city}
										</p>
									</td>
									<td className="px-4 py-3 text-muted-foreground">
										{appt.buyer.name}
									</td>
									<td className="px-4 py-3 font-mono-num text-xs text-foreground">
										{new Date(appt.slot.start).toLocaleString()}
									</td>
									<td className="px-4 py-3">
										<span
											className={cn(
												"inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize",
												getAppointmentStatusClass(appt.status),
											)}>
											{appt.status}
										</span>
									</td>
									<td className="max-w-xs truncate px-4 py-3 text-xs text-muted-foreground">
										{appt.note || "—"}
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
