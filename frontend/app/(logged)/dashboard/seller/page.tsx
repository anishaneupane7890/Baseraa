import { ArrowLeft, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import {
	DashboardSectionSkeleton,
	DashboardTabs,
	type DashboardTabItem,
} from "@/components/dashboard/dashboard-tabs";
import {
	SellerAppointmentsSection,
	SellerBookingsSection,
	SellerListingsSection,
	SellerReservationsSection,
	SellerTransfersSection,
} from "@/components/dashboard/seller/seller-sections";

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

function resolveSellerTab(raw: string | string[] | undefined): SellerTab {
	const value = Array.isArray(raw) ? raw[0] : raw;
	if (value && VALID_TABS.includes(value as SellerTab)) {
		return value as SellerTab;
	}
	return "listings";
}

const SELLER_TABS: DashboardTabItem[] = [
	{ id: "listings", label: "Listings", href: "/dashboard/seller?tab=listings" },
	{ id: "reservations", label: "Reservations", href: "/dashboard/seller?tab=reservations" },
	{ id: "bookings", label: "Bookings", href: "/dashboard/seller?tab=bookings" },
	{ id: "transfers", label: "Transfers", href: "/dashboard/seller?tab=transfers" },
	{ id: "appointments", label: "Appointments", href: "/dashboard/seller?tab=appointments" },
];

export default async function SellerDashboardPage({
	searchParams,
}: {
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
	const resolvedParams = await searchParams;
	const activeTab = resolveSellerTab(resolvedParams.tab);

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

			<DashboardTabs tabs={SELLER_TABS} activeTab={activeTab} />

			<Suspense key={activeTab} fallback={<DashboardSectionSkeleton />}>
				{activeTab === "listings" && <SellerListingsSection />}
				{activeTab === "reservations" && <SellerReservationsSection />}
				{activeTab === "bookings" && <SellerBookingsSection />}
				{activeTab === "transfers" && <SellerTransfersSection />}
				{activeTab === "appointments" && <SellerAppointmentsSection />}
			</Suspense>
		</div>
	);
}
