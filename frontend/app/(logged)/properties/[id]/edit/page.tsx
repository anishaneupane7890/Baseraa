import { getServerUser } from "@auth/server_side_service";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { EditPropertyForm } from "@/components/dashboard/seller/edit-property-form";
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

			<EditPropertyForm property={property} />
		</div>
	);
}
