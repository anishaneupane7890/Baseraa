import { getServerUser } from "@auth/server_side_service";
import { ArrowLeft, Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { PropertyForm } from "@/components/properties/property-form";
import { fetchPropertyById } from "@/lib/services/property-service";

export const metadata: Metadata = {
	title: "Edit Property — Baseraa",
	description: "Update your property listing details on Baseraa.",
};

export default async function EditPropertyPage({ params }: { params: Promise<{ id: string }> }) {
	const { id } = await params;
	const [user, property]: [AppUser, PropertyDetails] = await Promise.all([
		getServerUser(),
		fetchPropertyById(id),
	]);

	if (property.sellerId !== user.id && !user.isAdmin()) {
		redirect("/forbidden");
	}

	const isLocked = property.status !== "available" && !user.isAdmin();

	return (
		<div className="mx-auto flex max-w-4xl flex-col gap-6 py-4">
			<nav aria-label="Breadcrumb">
				<Link
					href="/dashboard/seller"
					className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline">
					<ArrowLeft className="size-4" aria-hidden="true" />
					<span>Back to Seller Dashboard</span>
				</Link>
			</nav>

			<header className="flex flex-col gap-1">
				<h1 className="text-2xl font-bold tracking-tight text-foreground">Edit Property</h1>
				<p className="text-sm text-muted-foreground">
					Update specifications, pricing, address, or media for {property.title}.
				</p>
			</header>

			{isLocked ? (
				<section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6 shadow-(--shadow-card)">
					<div className="flex items-start gap-3">
						<div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-status-pending text-status-pending-foreground">
							<Lock className="size-5" aria-hidden="true" />
						</div>
						<div className="flex flex-col gap-1">
							<h2 className="text-base font-semibold text-foreground">
								Editing is locked for {property.status} properties
							</h2>
							<p className="text-sm text-muted-foreground">
								This listing is currently marked as{" "}
								<span className="font-semibold text-foreground">
									{property.status}
								</span>{" "}
								and can no longer be edited by the seller. Contact an administrator
								if an urgent correction is required.
							</p>
						</div>
					</div>
					<div className="flex flex-wrap items-center gap-3 pt-1">
						<Link
							href={`/properties/${property.id}`}
							className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">
							View Listing
						</Link>
						<Link
							href="/dashboard/seller"
							className="inline-flex h-9 items-center rounded-lg border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted">
							Back to Seller Dashboard
						</Link>
					</div>
				</section>
			) : (
				<PropertyForm initialProperty={property} />
			)}
		</div>
	);
}
