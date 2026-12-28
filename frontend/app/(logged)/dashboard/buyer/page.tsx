import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import {
	BuyerAppointmentsSection,
	BuyerBookingsSection,
	BuyerReservationsSection,
	BuyerTransfersSection,
	BuyerWishlistsSection,
} from "@/components/dashboard/buyer/buyer-sections";
import {
	DashboardSectionSkeleton,
	DashboardTabs,
	type DashboardTabItem,
} from "@/components/dashboard/dashboard-tabs";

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

function resolveBuyerTab(raw: string | string[] | undefined): BuyerTab {
	const value = Array.isArray(raw) ? raw[0] : raw;
	if (value && VALID_TABS.includes(value as BuyerTab)) {
		return value as BuyerTab;
	}
	return "wishlists";
}

const BUYER_TABS: DashboardTabItem[] = [
	{ id: "wishlists", label: "Wishlists", href: "/dashboard/buyer?tab=wishlists" },
	{ id: "reservations", label: "Reservations", href: "/dashboard/buyer?tab=reservations" },
	{ id: "bookings", label: "Bookings", href: "/dashboard/buyer?tab=bookings" },
	{ id: "transfers", label: "Transfers", href: "/dashboard/buyer?tab=transfers" },
	{ id: "appointments", label: "Appointments", href: "/dashboard/buyer?tab=appointments" },
];

export default async function BuyerDashboardPage({
	searchParams,
}: {
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
	const resolvedParams = await searchParams;
	const activeTab = resolveBuyerTab(resolvedParams.tab);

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

			<DashboardTabs tabs={BUYER_TABS} activeTab={activeTab} />

			<Suspense key={activeTab} fallback={<DashboardSectionSkeleton />}>
				{activeTab === "wishlists" && <BuyerWishlistsSection />}
				{activeTab === "reservations" && <BuyerReservationsSection />}
				{activeTab === "bookings" && <BuyerBookingsSection />}
				{activeTab === "transfers" && <BuyerTransfersSection />}
				{activeTab === "appointments" && <BuyerAppointmentsSection />}
			</Suspense>
		</div>
	);
}
