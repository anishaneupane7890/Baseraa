import { Calendar, Home, MapPin, Pencil } from "lucide-react";
import Link from "next/link";

import { DashboardEmptyState } from "@/components/dashboard/dashboard-tabs";
import {
	formatCurrency,
	formatDateTime,
	getStatusBadgeClass,
} from "@/components/dashboard/dashboard-utils";
import { AppointmentDecisionButtons } from "@/components/dashboard/seller/appointment-decision-buttons";
import { DeletePropertyButton } from "@/components/dashboard/seller/delete-property-button";
import { SubmitTransferForm } from "@/components/dashboard/seller/submit-transfer-form";
import { AppImage } from "@/components/image/app-image";
import { Badge } from "@/components/ui/badge";
import {
	fetchSellerAppointments,
	fetchSellerBookings,
	fetchSellerProperties,
	fetchSellerReservations,
	fetchSellerTransfers,
} from "@/lib/services/seller-service";

const DEFAULT_FILTER = { page: 1, limit: 20 } as const;

export async function SellerListingsSection() {
	const result = await fetchSellerProperties(DEFAULT_FILTER);

	if (result.data.length === 0) {
		return (
			<DashboardEmptyState
				title="No listings published yet"
				description="Create your first property listing to reach verified buyers on Baseraa."
				actionHref="/properties/new"
				actionLabel="List a Property"
			/>
		);
	}

	return (
		<div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
			{result.data.map((property) => {
				const cover = property.photos?.[0];
				return (
					<article
						key={property.id}
						className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-(--shadow-card)">
						<Link
							href={`/properties/${property.id}`}
							className="relative aspect-16/10 w-full bg-muted">
							{cover ? (
								<AppImage
									src={cover}
									alt={property.title}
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
									href={`/properties/${property.id}`}
									className="line-clamp-1 text-base font-semibold text-foreground hover:underline">
									{property.title}
								</Link>
								<Badge className={getStatusBadgeClass(property.status)}>
									{property.status}
								</Badge>
							</div>
							<p className="flex items-center gap-1 text-xs text-muted-foreground">
								<MapPin className="size-3.5 shrink-0" aria-hidden="true" />
								<span className="truncate">
									{property.locality}, {property.city}
								</span>
							</p>
							<p className="text-base font-bold text-foreground">
								{formatCurrency(property.price, property.currencyCode)}
							</p>
							<div className="mt-auto flex items-center justify-end gap-2 pt-3">
								<Link
									href={`/properties/${property.id}/edit`}
									className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted">
									<Pencil className="size-3.5" aria-hidden="true" />
									Edit
								</Link>
								<DeletePropertyButton propertyId={property.id} />
							</div>
						</div>
					</article>
				);
			})}
		</div>
	);
}

export async function SellerReservationsSection() {
	const result = await fetchSellerReservations(DEFAULT_FILTER);

	if (result.data.length === 0) {
		return (
			<DashboardEmptyState
				title="No incoming reservations"
				description="Buyer reservations for your listed properties will appear here."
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
							<p className="text-xs text-muted-foreground">Buyer: {res.buyer.name}</p>
						</div>
						<Badge className={getStatusBadgeClass(res.bookingStatus)}>
							{res.bookingStatus}
						</Badge>
					</div>

					<dl className="grid grid-cols-2 gap-2 text-sm">
						<div>
							<dt className="text-xs text-muted-foreground">Booking Fee</dt>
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
				</article>
			))}
		</div>
	);
}

export async function SellerBookingsSection() {
	const result = await fetchSellerBookings(DEFAULT_FILTER);

	if (result.data.length === 0) {
		return (
			<DashboardEmptyState
				title="No property bookings yet"
				description="When buyers complete a full booking on your listings, you can submit ownership transfer proof here."
			/>
		);
	}

	return (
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
								Buyer: {booking.buyer.name} • {formatDateTime(booking.createdAt)}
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

					{!booking.cancelledAt && <SubmitTransferForm bookingId={booking.id} />}
				</article>
			))}
		</div>
	);
}

export async function SellerTransfersSection() {
	const result = await fetchSellerTransfers(DEFAULT_FILTER);

	if (result.data.length === 0) {
		return (
			<DashboardEmptyState
				title="No ownership transfers submitted"
				description="Submit ownership transfer proof from the Bookings tab after a buyer books your property."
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
								<Badge className={getStatusBadgeClass(adminStatus)}>
									Admin: {adminStatus}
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
				);
			})}
		</div>
	);
}

export async function SellerAppointmentsSection() {
	const result = await fetchSellerAppointments(DEFAULT_FILTER);

	if (result.data.length === 0) {
		return (
			<DashboardEmptyState
				title="No site visit requests"
				description="Incoming buyer visit appointments for your properties will appear here."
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
							<p className="text-xs text-muted-foreground">
								Buyer: {appt.buyer.name}
							</p>
							<p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
								<Calendar className="size-3.5 shrink-0" aria-hidden="true" />
								<span>{formatDateTime(appt.slot.start)}</span>
							</p>
						</div>
						<Badge className={getStatusBadgeClass(appt.status)}>{appt.status}</Badge>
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
	);
}
