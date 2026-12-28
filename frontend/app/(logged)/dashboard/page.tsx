import { ArrowRight, Building2, ShoppingBag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import {
	fetchBuyerAppointments,
	fetchBuyerBookings,
	fetchBuyerReservations,
	fetchBuyerTransfers,
	fetchBuyerWishlists,
} from "@/lib/services/buyer-service";
import {
	fetchSellerAppointments,
	fetchSellerBookings,
	fetchSellerProperties,
	fetchSellerReservations,
	fetchSellerTransfers,
} from "@/lib/services/seller-service";

export const metadata: Metadata = {
	title: "Dashboard — Baseraa",
	description: "Manage your buyer and seller activity on Baseraa.",
};

const COUNT_QUERY = { page: 1, limit: 1 } as const;

export default async function DashboardPage() {
	const [
		buyerWishlists,
		buyerReservations,
		buyerBookings,
		buyerTransfers,
		buyerAppointments,
		sellerProperties,
		sellerReservations,
		sellerBookings,
		sellerTransfers,
		sellerAppointments,
	] = await Promise.all([
		fetchBuyerWishlists(COUNT_QUERY),
		fetchBuyerReservations(COUNT_QUERY),
		fetchBuyerBookings(COUNT_QUERY),
		fetchBuyerTransfers(COUNT_QUERY),
		fetchBuyerAppointments(COUNT_QUERY),
		fetchSellerProperties(COUNT_QUERY),
		fetchSellerReservations(COUNT_QUERY),
		fetchSellerBookings(COUNT_QUERY),
		fetchSellerTransfers(COUNT_QUERY),
		fetchSellerAppointments(COUNT_QUERY),
	]);

	const buyerStats = [
		{ label: "Wishlists", count: buyerWishlists.meta.totalItems },
		{ label: "Reservations", count: buyerReservations.meta.totalItems },
		{ label: "Bookings", count: buyerBookings.meta.totalItems },
		{ label: "Transfers", count: buyerTransfers.meta.totalItems },
		{ label: "Appointments", count: buyerAppointments.meta.totalItems },
	];

	const sellerStats = [
		{ label: "Listings", count: sellerProperties.meta.totalItems },
		{ label: "Reservations", count: sellerReservations.meta.totalItems },
		{ label: "Bookings", count: sellerBookings.meta.totalItems },
		{ label: "Transfers", count: sellerTransfers.meta.totalItems },
		{ label: "Appointments", count: sellerAppointments.meta.totalItems },
	];

	return (
		<div className="flex flex-col gap-6 py-4">
			<header className="flex flex-col gap-1">
				<h1 className="text-2xl font-bold tracking-tight text-foreground">Dashboard</h1>
				<p className="text-sm text-muted-foreground">
					Switch between your buyer activity and seller listings.
				</p>
			</header>

			<div className="grid grid-cols-1 gap-6 md:grid-cols-2">
				<Link
					href="/dashboard/buyer"
					className="group flex flex-col gap-5 rounded-xl border border-border bg-card p-6 shadow-(--shadow-card) transition-colors hover:border-primary/50">
					<div className="flex items-start justify-between gap-4">
						<div className="flex items-center gap-3">
							<div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
								<ShoppingBag className="size-5" aria-hidden="true" />
							</div>
							<div>
								<h2 className="text-lg font-semibold text-foreground">
									Buyer Dashboard
								</h2>
								<p className="text-sm text-muted-foreground">
									Saved homes, reservations, bookings, transfers & visits
								</p>
							</div>
						</div>
						<ArrowRight
							className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
							aria-hidden="true"
						/>
					</div>

					<dl className="grid grid-cols-3 gap-3 sm:grid-cols-5">
						{buyerStats.map((stat) => (
							<div
								key={stat.label}
								className="rounded-lg border border-border bg-muted/40 p-2.5 text-center">
								<dt className="text-xs text-muted-foreground">{stat.label}</dt>
								<dd className="mt-0.5 text-lg font-bold tabular-nums text-foreground">
									{stat.count}
								</dd>
							</div>
						))}
					</dl>
				</Link>

				<Link
					href="/dashboard/seller"
					className="group flex flex-col gap-5 rounded-xl border border-border bg-card p-6 shadow-(--shadow-card) transition-colors hover:border-primary/50">
					<div className="flex items-start justify-between gap-4">
						<div className="flex items-center gap-3">
							<div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
								<Building2 className="size-5" aria-hidden="true" />
							</div>
							<div>
								<h2 className="text-lg font-semibold text-foreground">
									Seller Dashboard
								</h2>
								<p className="text-sm text-muted-foreground">
									Your listings, incoming bookings, transfer proofs & visits
								</p>
							</div>
						</div>
						<ArrowRight
							className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
							aria-hidden="true"
						/>
					</div>

					<dl className="grid grid-cols-3 gap-3 sm:grid-cols-5">
						{sellerStats.map((stat) => (
							<div
								key={stat.label}
								className="rounded-lg border border-border bg-muted/40 p-2.5 text-center">
								<dt className="text-xs text-muted-foreground">{stat.label}</dt>
								<dd className="mt-0.5 text-lg font-bold tabular-nums text-foreground">
									{stat.count}
								</dd>
							</div>
						))}
					</dl>
				</Link>
			</div>
		</div>
	);
}
