import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { BuyerAppointmentsSection } from "@/components/dashboard/buyer/buyer-appointments-section";
import { BuyerBookingsSection } from "@/components/dashboard/buyer/buyer-bookings-section";
import { BuyerReservationsSection } from "@/components/dashboard/buyer/buyer-reservations-section";
import { BuyerTransfersSection } from "@/components/dashboard/buyer/buyer-transfers-section";
import { BuyerWishlistsSection } from "@/components/dashboard/buyer/buyer-wishlists-section";
import {
	DashboardSectionSkeleton,
	DashboardTabs,
	type DashboardTabItem,
} from "@/components/dashboard/dashboard-tabs";
import {
	fetchBuyerAppointments,
	fetchBuyerBookings,
	fetchBuyerReservations,
	fetchBuyerTransfers,
	fetchBuyerWishlists,
	normalizeWishlistSearchFilters,
} from "@/lib/services/buyer-service";
import {
	normalizeAppointmentSearchFilters,
	normalizeBookingSearchFilters,
	normalizeReservationSearchFilters,
	normalizeTransferSearchFilters,
} from "@/lib/services/seller-service";

export const metadata: Metadata = {
	title: "Buyer Dashboard — Baseraa",
	description:
		"Track your wishlists, reservations, bookings, ownership transfers, and site visits.",
};

type BuyerTab = "wishlists" | "reservations" | "bookings" | "transfers" | "appointments";

const VALID_TABS: readonly BuyerTab[] = [
	"wishlists",
	"reservations",
	"bookings",
	"transfers",
	"appointments",
];

const COUNT_QUERY = { page: 1, limit: 1 } as const;

function resolveBuyerTab(raw: string | string[] | undefined): BuyerTab {
	const value = Array.isArray(raw) ? raw[0] : raw;
	if (value && VALID_TABS.includes(value as BuyerTab)) {
		return value as BuyerTab;
	}
	return "wishlists";
}

export default async function BuyerDashboardPage({
	searchParams,
}: {
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
	const [
		resolvedParams,
		wishlistsCount,
		reservationsCount,
		bookingsCount,
		transfersCount,
		appointmentsCount,
	] = await Promise.all([
		searchParams,
		fetchBuyerWishlists(COUNT_QUERY),
		fetchBuyerReservations(COUNT_QUERY),
		fetchBuyerBookings(COUNT_QUERY),
		fetchBuyerTransfers(COUNT_QUERY),
		fetchBuyerAppointments(COUNT_QUERY),
	]);

	const activeTab = resolveBuyerTab(resolvedParams.tab);

	const buyerTabs: DashboardTabItem[] = [
		{
			id: "wishlists",
			label: "Wishlists",
			href: "/dashboard/buyer?tab=wishlists",
			count: wishlistsCount.hasError ? undefined : wishlistsCount.meta.totalItems,
		},
		{
			id: "reservations",
			label: "Reservations",
			href: "/dashboard/buyer?tab=reservations",
			count: reservationsCount.hasError ? undefined : reservationsCount.meta.totalItems,
		},
		{
			id: "bookings",
			label: "Bookings",
			href: "/dashboard/buyer?tab=bookings",
			count: bookingsCount.hasError ? undefined : bookingsCount.meta.totalItems,
		},
		{
			id: "transfers",
			label: "Transfers",
			href: "/dashboard/buyer?tab=transfers",
			count: transfersCount.hasError ? undefined : transfersCount.meta.totalItems,
		},
		{
			id: "appointments",
			label: "Appointments",
			href: "/dashboard/buyer?tab=appointments",
			count: appointmentsCount.hasError ? undefined : appointmentsCount.meta.totalItems,
		},
	];

	const [
		wishlistFilters,
		reservationFilters,
		bookingFilters,
		transferFilters,
		appointmentFilters,
	] = await Promise.all([
		activeTab === "wishlists" ? normalizeWishlistSearchFilters(resolvedParams) : null,
		activeTab === "reservations" ? normalizeReservationSearchFilters(resolvedParams) : null,
		activeTab === "bookings" ? normalizeBookingSearchFilters(resolvedParams) : null,
		activeTab === "transfers" ? normalizeTransferSearchFilters(resolvedParams) : null,
		activeTab === "appointments" ? normalizeAppointmentSearchFilters(resolvedParams) : null,
	]);

	const suspenseKey = `${activeTab}:${JSON.stringify(resolvedParams)}`;

	return (
		<div className="flex flex-col gap-6 py-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<Link
						href="/dashboard"
						className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
						<ArrowLeft className="size-4" aria-hidden="true" />
						<span>Back to Dashboard</span>
					</Link>
					<h1 className="text-2xl font-bold tracking-tight text-foreground">
						Buyer Dashboard
					</h1>
					<p className="text-sm text-muted-foreground">
						Manage your saved properties, reservations, bookings, and transfers.
					</p>
				</div>

				<Link
					href="/dashboard/seller"
					className="inline-flex items-center rounded-lg border border-border bg-card px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted">
					Switch to Seller
				</Link>
			</div>

			<DashboardTabs tabs={buyerTabs} activeTab={activeTab} />

			<Suspense key={suspenseKey} fallback={<DashboardSectionSkeleton />}>
				{activeTab === "wishlists" && wishlistFilters && (
					<BuyerWishlistsSection filters={wishlistFilters} />
				)}
				{activeTab === "reservations" && reservationFilters && (
					<BuyerReservationsSection filters={reservationFilters} />
				)}
				{activeTab === "bookings" && bookingFilters && (
					<BuyerBookingsSection filters={bookingFilters} />
				)}
				{activeTab === "transfers" && transferFilters && (
					<BuyerTransfersSection filters={transferFilters} />
				)}
				{activeTab === "appointments" && appointmentFilters && (
					<BuyerAppointmentsSection filters={appointmentFilters} />
				)}
			</Suspense>
		</div>
	);
}
