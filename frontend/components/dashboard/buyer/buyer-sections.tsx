import { Calendar, Home, MapPin } from "lucide-react";
import Link from "next/link";

import { ApproveTransferForm } from "@/components/dashboard/buyer/approve-transfer-form";
import { CancelAppointmentButton } from "@/components/dashboard/buyer/cancel-appointment-button";
import { CancelReservationButton } from "@/components/dashboard/buyer/cancel-reservation-button";
import { RequestCancelBookingForm } from "@/components/dashboard/buyer/request-cancel-booking-form";
import { DashboardEmptyState } from "@/components/dashboard/dashboard-tabs";
import {
	formatCurrency,
	formatDateTime,
	getStatusBadgeClass,
} from "@/components/dashboard/dashboard-utils";
import { AppImage } from "@/components/image/app-image";
import { Badge } from "@/components/ui/badge";
import {
	fetchBuyerAppointments,
	fetchBuyerBookings,
	fetchBuyerReservations,
	fetchBuyerTransfers,
	fetchBuyerWishlists,
} from "@/lib/services/buyer-service";

const DEFAULT_FILTER = { page: 1, limit: 20 } as const;

export async function BuyerWishlistsSection() {
	const result = await fetchBuyerWishlists(DEFAULT_FILTER);

	if (result.data.length === 0) {
		return (
			<DashboardEmptyState
				title="No saved properties yet"
				description="Save properties you like while browsing to compare them here."
				actionHref="/properties"
				actionLabel="Browse Properties"
			/>
		);
	}

	return (
		<div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
			{result.data.map((item) => {
				const cover = item.property.photos?.[0];
				return (
					<article
						key={`${item.buyerId}-${item.propertyId}`}
						className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-(--shadow-card)">
						<Link
							href={`/properties/${item.property.id}`}
							className="relative aspect-16/10 w-full bg-muted">
							{cover ? (
								<AppImage
									src={cover}
									alt={item.property.title}
									sizePreset="card"
									fill
									className="object-cover"
								/>
							) : (
								<div className="flex h-full items-center justify-center text-muted-foreground">
									<Home className="size-8" aria-hidden="true" />
								</div>
							)}
						</Link>
						<div className="flex flex-1 flex-col gap-2 p-4">
							<div className="flex items-start justify-between gap-2">
								<Link
									href={`/properties/${item.property.id}`}
									className="line-clamp-1 text-base font-semibold text-foreground hover:underline">
									{item.property.title}
								</Link>
								<Badge className={getStatusBadgeClass(item.property.status)}>
									{item.property.status}
								</Badge>
							</div>
							<p className="flex items-center gap-1 text-xs text-muted-foreground">
								<MapPin className="size-3.5 shrink-0" aria-hidden="true" />
								<span className="truncate">
									{item.property.locality}, {item.property.city}
								</span>
							</p>
							<p className="mt-auto pt-2 text-base font-bold text-foreground">
								{formatCurrency(item.property.price, item.property.currencyCode)}
							</p>
						</div>
					</article>
				);
			})}
		</div>
	);
}

export async function BuyerReservationsSection() {
	const result = await fetchBuyerReservations(DEFAULT_FILTER);

	if (result.data.length === 0) {
		return (
			<DashboardEmptyState
				title="No reservations yet"
				description="Reserve a property to lock in a meeting and hold priority."
				actionHref="/properties"
				actionLabel="Explore Listings"
			/>
		);
	}

	return (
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
								{res.property.locality}, {res.property.city}
							</p>
						</div>
						<Badge className={getStatusBadgeClass(res.bookingStatus)}>
							{res.bookingStatus}
						</Badge>
					</div>

					<dl className="grid grid-cols-2 gap-2 text-sm">
						<div>
							<dt className="text-xs text-muted-foreground">Booking Fee Paid</dt>
							<dd className="font-medium text-foreground">
								{formatCurrency(res.bookingPricePaid, res.property.currencyCode)}
							</dd>
						</div>
						<div>
							<dt className="text-xs text-muted-foreground">Proposed Meeting</dt>
							<dd className="font-medium text-foreground">
								{formatDateTime(res.proposedMeetingTime)}
							</dd>
						</div>
					</dl>

					{res.bookingStatus === "reserved" && (
						<div className="mt-auto flex justify-end pt-2">
							<CancelReservationButton reservationId={res.id} />
						</div>
					)}
				</article>
			))}
		</div>
	);
}

export async function BuyerBookingsSection() {
	const result = await fetchBuyerBookings(DEFAULT_FILTER);

	if (result.data.length === 0) {
		return (
			<DashboardEmptyState
				title="No property bookings yet"
				description="Completed full property bookings will appear here."
				actionHref="/properties"
				actionLabel="Browse Properties"
			/>
		);
	}

	return (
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
								{formatCurrency(booking.amountPaid, booking.property.currencyCode)}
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
	);
}

export async function BuyerTransfersSection() {
	const result = await fetchBuyerTransfers(DEFAULT_FILTER);

	if (result.data.length === 0) {
		return (
			<DashboardEmptyState
				title="No ownership transfers yet"
				description="Once a seller submits ownership transfer proof for your booking, you can review and approve it here."
			/>
		);
	}

	return (
		<div className="grid grid-cols-1 gap-4">
			{result.data.map((transfer) => {
				const adminStatus =
					"adminStatus" in transfer &&
					(transfer.adminStatus === "pending" ||
						transfer.adminStatus === "approved" ||
						transfer.adminStatus === "rejected")
						? transfer.adminStatus
						: "pending";

				return (
					<article
						key={transfer.id}
						className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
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
								<Badge className={getStatusBadgeClass(adminStatus)}>
									Admin: {adminStatus}
								</Badge>
								{transfer.payoutReleased && (
									<Badge className="bg-status-resolved text-status-resolved-foreground">
										Payout Released
									</Badge>
								)}
							</div>
						</div>

						{transfer.sellerNote && (
							<p className="rounded-lg bg-muted/50 p-3 text-sm text-foreground">
								<span className="font-medium">Seller Note: </span>
								{transfer.sellerNote}
							</p>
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

						<ApproveTransferForm
							transferId={transfer.id}
							adminStatus={adminStatus}
							buyerVerified={transfer.buyerVerified}
						/>
					</article>
				);
			})}
		</div>
	);
}

export async function BuyerAppointmentsSection() {
	const result = await fetchBuyerAppointments(DEFAULT_FILTER);

	if (result.data.length === 0) {
		return (
			<DashboardEmptyState
				title="No site visit appointments"
				description="Schedule a visit from any property listing page to coordinate with the seller."
				actionHref="/properties"
				actionLabel="Find a Property"
			/>
		);
	}

	return (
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
						<Badge className={getStatusBadgeClass(appt.status)}>{appt.status}</Badge>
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
	);
}
