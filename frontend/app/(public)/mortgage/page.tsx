import { ArrowLeft, Building2, Calculator } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { MortgageCalculator } from "@/components/mortgage/mortgage-calculator";
import { PropertiesService } from "@/lib/services/property-service";

export const metadata: Metadata = {
	title: "Mortgage & EMI Calculator — Baseraa",
	description:
		"Estimate monthly home loan EMI, total interest, and annual amortization schedule for properties on Baseraa.",
};

interface MortgagePageProps {
	searchParams: Promise<{ propertyId?: string | string[] }>;
}

export default async function MortgagePage({ searchParams }: MortgagePageProps) {
	const resolvedParams = await searchParams;
	const rawPropertyId = resolvedParams.propertyId;
	const propertyId = Array.isArray(rawPropertyId) ? rawPropertyId[0] : rawPropertyId;

	let prefilledProperty: {
		id: string;
		title: string;
		price: number;
		currencyCode: string;
	} | null = null;

	if (propertyId?.trim()) {
		try {
			const { data, error } = await PropertiesService.getById(propertyId.trim());
			if (!error && data) {
				prefilledProperty = {
					id: data.id,
					title: data.title,
					price: data.price,
					currencyCode: data.currencyCode,
				};
			}
		} catch {
			// Gracefully fall back to default calculator values if property lookup fails
		}
	}

	return (
		<div className="flex flex-col gap-6">
			{prefilledProperty && (
				<nav aria-label="Breadcrumb">
					<Link
						href={`/properties/${prefilledProperty.id}`}
						className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline">
						<ArrowLeft className="size-4" aria-hidden="true" />
						<span>Back to {prefilledProperty.title}</span>
					</Link>
				</nav>
			)}

			<header className="flex flex-col gap-2">
				<div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
					<Calculator className="size-3.5" aria-hidden="true" />
					<span>Home Loan Estimator</span>
				</div>
				<h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
					Mortgage &amp; EMI Calculator
				</h1>
				<p className="max-w-2xl text-sm text-muted-foreground">
					Plan your home financing with instant monthly EMI breakdowns, total interest
					projections, and a year-by-year amortization schedule.
				</p>
			</header>

			{prefilledProperty && (
				<div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary/5 px-4 py-3">
					<div className="flex items-center gap-2.5">
						<Building2 className="size-4 shrink-0 text-primary" aria-hidden="true" />
						<span className="text-sm text-foreground">
							Pre-filled for{" "}
							<strong className="font-semibold">{prefilledProperty.title}</strong>
						</span>
					</div>
					<Link
						href={`/properties/${prefilledProperty.id}`}
						className="text-xs font-semibold text-primary hover:underline">
						View Listing
					</Link>
				</div>
			)}

			<MortgageCalculator
				initialPrice={prefilledProperty?.price}
				initialCurrency={prefilledProperty?.currencyCode}
				propertyTitle={prefilledProperty?.title}
			/>
		</div>
	);
}
