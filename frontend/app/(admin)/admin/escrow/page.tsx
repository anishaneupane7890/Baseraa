import { ArrowRight, Wallet } from "lucide-react";
import Link from "next/link";

import { ApproveCancelButton } from "@/components/admin/approve-cancel-button";
import {
	normalizePropertyBookingSearchFilters,
	searchPropertyBookings,
} from "@/lib/services/property-booking-service";

export default async function AdminEscrowPage({
	searchParams,
}: {
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
	const rawParams = await searchParams;
	const filters = await normalizePropertyBookingSearchFilters(rawParams);
	const result = await searchPropertyBookings({ ...filters, limit: 50 });

	const pendingCancelRequests = result.data.filter(
		(booking) => booking.cancelRequested && !booking.cancelledAt,
	);
	const activeBookings = result.data.filter((booking) => !booking.cancelledAt);

	return (
		<div className="space-y-8">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div>
					<h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
						Escrow &amp; Cancellations
					</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						Approve pending booking cancellation requests and track active escrow deals.
					</p>
				</div>

				<Link
					href="/admin/transfers"
					className="inline-flex items-center gap-2 rounded-lg border border-primary bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover">
					<span>Ownership Transfers Queue</span>
					<ArrowRight className="size-3.5" aria-hidden="true" />
				</Link>
			</div>

			{/* Pending Cancellation Requests */}
			<section className="space-y-3">
				<h2 className="font-display text-lg font-semibold text-foreground">
					Pending Cancellation Requests ({pendingCancelRequests.length})
				</h2>

				{pendingCancelRequests.length === 0 ? (
					<div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
						No pending booking cancellation requests right now.
					</div>
				) : (
					<div className="space-y-3">
						{pendingCancelRequests.map((booking) => (
							<div
								key={booking.id}
								className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 shadow-(--shadow-card)">
								<div className="space-y-1">
									<Link
										href={`/properties/${booking.property.id}`}
										className="text-sm font-semibold text-foreground hover:text-primary">
										{booking.property.title}
									</Link>
									<p className="text-xs text-muted-foreground">
										Buyer: {booking.buyer.name} · Amount:{" "}
										{booking.property.currencyCode}{" "}
										{booking.amountPaid.toLocaleString()}
									</p>
									{booking.cancelReason && (
										<p className="text-xs text-foreground">
											Reason: {booking.cancelReason}
										</p>
									)}
								</div>

								<ApproveCancelButton bookingId={booking.id} />
							</div>
						))}
					</div>
				)}
			</section>

			{/* Active Escrow Bookings */}
			<section className="space-y-3">
				<h2 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
					<Wallet className="size-4 text-primary" aria-hidden="true" />
					<span>Active Escrow Bookings ({activeBookings.length})</span>
				</h2>

				{activeBookings.length === 0 ? (
					<div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
						No active escrow bookings found.
					</div>
				) : (
					<div className="overflow-x-auto rounded-xl border border-border bg-card shadow-(--shadow-card)">
						<table className="w-full min-w-[680px] border-collapse text-left text-sm">
							<thead>
								<tr className="border-b border-border bg-muted/40 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
									<th className="px-4 py-3">Property</th>
									<th className="px-4 py-3">Buyer</th>
									<th className="px-4 py-3">Escrow Amount</th>
									<th className="px-4 py-3">Reference</th>
									<th className="px-4 py-3">Created</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-border">
								{activeBookings.map((booking) => (
									<tr
										key={booking.id}
										className="transition-colors hover:bg-muted/20">
										<td className="px-4 py-3 font-medium text-foreground">
											{booking.property.title}
										</td>
										<td className="px-4 py-3 text-muted-foreground">
											{booking.buyer.name}
										</td>
										<td className="px-4 py-3 font-mono-num text-xs font-semibold text-foreground">
											{booking.property.currencyCode}{" "}
											{booking.amountPaid.toLocaleString()}
										</td>
										<td className="px-4 py-3 font-mono text-xs text-muted-foreground">
											{booking.paymentReference ?? "—"}
										</td>
										<td className="px-4 py-3 text-xs text-muted-foreground">
											{new Date(booking.createdAt).toLocaleDateString()}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</section>
		</div>
	);
}
