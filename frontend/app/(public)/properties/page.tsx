import type { SearchFilterProps } from "@utils/url-helper";
import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PropertyResultTab } from "@/components/properties/property-feed-section";
import { SearchNotFound } from "@/components/search/search-not-found";
import type { FilterDefaults, SearchExtraFilterConfig } from "@/components/search/search-url";
import SearchView from "@/components/search/search-view";
import {
	normalizePropertySearchFilters,
	propertyCategoryOptions,
	propertyOrderByOptions,
	propertySearchFieldOptions,
	searchProperties,
} from "@/lib/services/property-service";

export const metadata: Metadata = {
	title: "Properties — Baseraa",
	description: "Browse, search, and filter homes, residential land, and apartments on Baseraa.",
};

const PROPERTY_SEARCH_DEFAULTS: FilterDefaults = {
	searchField: propertySearchFieldOptions[0],
	SortField: "created_at",
	orderByDirection: "descending",
	limit: 20,
};

const PROPERTY_CATEGORY_LABELS: Record<PropertyCategory, string> = {
	home: "Home",
	land: "Land",
	apartment: "Apartment",
};

const PROPERTY_EXTRA_FILTERS: readonly SearchExtraFilterConfig[] = [
	{
		kind: "category",
		paramKey: "category",
		label: "Category",
		allLabel: "All Properties",
		options: propertyCategoryOptions.map((value) => ({
			value,
			label: PROPERTY_CATEGORY_LABELS[value],
		})),
	},
	{
		kind: "numericRange",
		label: "Price",
		minKey: "minPrice",
		maxKey: "maxPrice",
		unit: "NPR",
		minPlaceholder: "Min price",
		maxPlaceholder: "Max price",
		presets: [
			{ label: "Under 50 Lakh", max: 5_000_000 },
			{ label: "50L – 1 Cr", min: 5_000_000, max: 10_000_000 },
			{ label: "1 – 3 Cr", min: 10_000_000, max: 30_000_000 },
			{ label: "3 Cr+", min: 30_000_000 },
		],
	},
];

export default async function PropertiesPage({ searchParams }: SearchFilterProps) {
	const filters = await normalizePropertySearchFilters(searchParams);
	const data = await searchProperties(filters);

	return (
		<div className="flex flex-col gap-6">
			<header className="flex flex-wrap items-center justify-between gap-4">
				<div className="flex flex-col gap-1">
					<h1 className="text-2xl font-bold tracking-tight text-foreground">
						Explore Properties
					</h1>
					<p className="text-sm text-muted-foreground">
						Browse, search, and filter homes, land parcels, and apartments across Nepal.
					</p>
				</div>

				<Link
					href="/properties/new"
					className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
					<Plus className="size-4" aria-hidden="true" />
					<span>List Property</span>
				</Link>
			</header>

			<SearchView
				basePath="/properties"
				currentFilters={filters}
				searchFieldOptions={propertySearchFieldOptions}
				orderByOptions={propertyOrderByOptions}
				defaults={PROPERTY_SEARCH_DEFAULTS}
				extraFilters={PROPERTY_EXTRA_FILTERS}
				pagination={data.meta}
				searchPlaceholder="Search by title, city, locality...">
				<PropertyResults filters={filters} />
			</SearchView>
		</div>
	);
}

async function PropertyResults({ filters }: { filters: PropertySearchFilter }) {
	const data = await searchProperties(filters);

	if (data.data.length < 1) {
		return (
			<SearchNotFound
				isError={false}
				message="No properties found"
				description="No properties matched your current search or filters. Try adjusting your query."
			/>
		);
	}

	return <PropertyResultTab properties={data.data} />;
}
