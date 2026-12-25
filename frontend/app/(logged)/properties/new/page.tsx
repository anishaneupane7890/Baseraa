import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PropertyForm } from "@/components/properties/property-form";

export const metadata: Metadata = {
	title: "List a Property — Baseraa",
	description: "Publish a home, land parcel, or apartment listing on Baseraa.",
};

export default function NewPropertyPage() {
	return (
		<div className="mx-auto flex max-w-4xl flex-col gap-6 py-4">
			<nav aria-label="Breadcrumb">
				<Link
					href="/properties"
					className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline">
					<ArrowLeft className="size-4" aria-hidden="true" />
					<span>Back to Properties</span>
				</Link>
			</nav>

			<header className="flex flex-col gap-1">
				<h1 className="text-2xl font-bold tracking-tight text-foreground">
					List a Property
				</h1>
				<p className="text-sm text-muted-foreground">
					Share complete specifications, pin the exact map location, and upload at least 5
					clear photos.
				</p>
			</header>

			<PropertyForm />
		</div>
	);
}
