import { getServerUser } from "@auth/server_side_service";
import { ArrowLeft, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import {
	DashboardSectionSkeleton,
	DashboardTabs,
	type DashboardTabItem,
} from "@/components/dashboard/dashboard-tabs";
import { SellerAppointmentsSection } from "@/components/dashboard/seller/seller-appointments-section";
import { SellerBookingsSection } from "@/components/dashboard/seller/seller-bookings-section";
import { SellerListingsSection } from "@/components/dashboard/seller/seller-listings-section";
import { SellerReservationsSection } from "@/components/dashboard/seller/seller-reservations-section";
import { SellerTransfersSection } from "@/components/dashboard/seller/seller-transfers-section";
import { normalizePropertySearchFilters } from "@/lib/services/property-service";
import {
	fetchSellerAppointments,
	fetchSellerBookings,
	fetchSellerProperties,
	fetchSellerReservations,
	fetchSellerTransfers,
	normalizeAppointmentSearchFilters,
	normalizeBookingSearchFilters,
	normalizeReservationSearchFilters,
	normalizeTransferSearchFilters,
} from "@/lib/services/seller-service";

export const metadata: Metadata = {
	title: "Seller Dashboard — Baseraa",
	description:
		"Manage your property listings, incoming reservations, bookings, transfers, and visit requests.",
};

type SellerTab = "listings" | "reservations" | "bookings" | "transfers" | "appointments";

const VALID_TABS: readonly SellerTab[] = [
	"listings",
	"reservations",
	"bookings",
	"transfers",
	"appointments",
];

const COUNT_QUERY = { page: 1, limit: 1 } as const;

function resolveSellerTab(raw: string | string[] | undefined): SellerTab {
	const value = Array.isArray(raw) ? raw[0] : raw;
	if (value && VALID_TABS.includes(value as SellerTab)) {
		return value as SellerTab;
	}
	return "listings";
}

export default async function SellerDashboardPage({
	searchParams,
}: {
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
	const [
		resolvedParams,
		user,
		listingsCount,
		reservationsCount,
		bookingsCount,
		transfersCount,
		appointmentsCount,
	] = await Promise.all([
		searchParams,
		getServerUser(),
		fetchSellerProperties(COUNT_QUERY),
		fetchSellerReservations(COUNT_QUERY),
		fetchSellerBookings(COUNT_QUERY),
		fetchSellerTransfers(COUNT_QUERY),
		fetchSellerAppointments(COUNT_QUERY),
	]);

	const activeTab = resolveSellerTab(resolvedParams.tab);
	const isAdmin = user.isAdmin();

	const sellerTabs: DashboardTabItem[] = [
		{
			id: "listings",
			label: "Listings",
			href: "/dashboard/seller?tab=listings",
			count: listingsCount.hasError ? undefined : listingsCount.meta.totalItems,
		},
		{
			id: "reservations",
			label: "Reservations",
			href: "/dashboard/seller?tab=reservations",
			count: reservationsCount.hasError ? undefined : reservationsCount.meta.totalItems,
		},
		{
			id: "bookings",
			label: "Bookings",
			href: "/dashboard/seller?tab=bookings",
			count: bookingsCount.hasError ? undefined : bookingsCount.meta.totalItems,
		},
		{
			id: "transfers",
			label: "Transfers",
			href: "/dashboard/seller?tab=transfers",
			count: transfersCount.hasError ? undefined : transfersCount.meta.totalItems,
		},
		{
			id: "appointments",
			label: "Appointments",
			href: "/dashboard/seller?tab=appointments",
			count: appointmentsCount.hasError ? undefined : appointmentsCount.meta.totalItems,
		},
	];

	const [
		propertyFilters,
		reservationFilters,
		bookingFilters,
		transferFilters,
		appointmentFilters,
	] = await Promise.all([
		activeTab === "listings" ? normalizePropertySearchFilters(resolvedParams) : null,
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
						Seller Dashboard
					</h1>
					<p className="text-sm text-muted-foreground">
						Manage your listings, buyer reservations, bookings, and site visit requests.
					</p>
				</div>

				<div className="flex items-center gap-2">
					<Link
						href="/dashboard/buyer"
						className="inline-flex items-center rounded-lg border border-border bg-card px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted">
						Switch to Buyer
					</Link>
					<Link
						href="/properties/new"
						className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">
						<Plus className="size-4" aria-hidden="true" />
						<span>List Property</span>
					</Link>
				</div>
			</div>

			<DashboardTabs tabs={sellerTabs} activeTab={activeTab} />

			<Suspense key={suspenseKey} fallback={<DashboardSectionSkeleton />}>
				{activeTab === "listings" && propertyFilters && (
					<SellerListingsSection filters={propertyFilters} isAdmin={isAdmin} />
				)}
				{activeTab === "reservations" && reservationFilters && (
					<SellerReservationsSection filters={reservationFilters} />
				)}
				{activeTab === "bookings" && bookingFilters && (
					<SellerBookingsSection filters={bookingFilters} />
				)}
				{activeTab === "transfers" && transferFilters && (
					<SellerTransfersSection filters={transferFilters} />
				)}
				{activeTab === "appointments" && appointmentFilters && (
					<SellerAppointmentsSection filters={appointmentFilters} />
				)}
			</Suspense>
		</div>
	);
}
