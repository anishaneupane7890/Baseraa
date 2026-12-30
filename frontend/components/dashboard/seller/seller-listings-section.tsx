import { Home, Lock, MapPin, Pencil } from "lucide-react";
import Link from "next/link";

import { DashboardErrorState } from "@/components/dashboard/dashboard-error-state";
import { DashboardFilterBar } from "@/components/dashboard/dashboard-filter-bar";
import { DashboardEmptyState } from "@/components/dashboard/dashboard-tabs";
import { formatCurrency, getStatusBadgeClass } from "@/components/dashboard/dashboard-utils";
import { DeletePropertyButton } from "@/components/dashboard/seller/delete-property-button";
import { UrlPagination } from "@/components/filters/url-pagination";
import { AppImage } from "@/components/image/app-image";
import { Badge } from "@/components/ui/badge";
import { fetchSellerProperties } from "@/lib/services/seller-service";

const STATUS_FILTER_ITEMS = [
	{ id: "available", label: "Available", value: "available" },
	{ id: "booked", label: "Booked", value: "booked" },
	{ id: "sold", label: "Sold", value: "sold" },
] as const;

const CATEGORY_FILTER_ITEMS = [
	{ id: "home", label: "Home", value: "home" },
	{ id: "apartment", label: "Apartment", value: "apartment" },
	{ id: "land", label: "Land", value: "land" },
] as const;

export interface SellerListingsSectionProps {
	filters: PropertySearchFilter;
	isAdmin: boolean;
}

export async function SellerListingsSection({ filters, isAdmin }: SellerListingsSectionProps) {
	const result = await fetchSellerProperties(filters);

	const filterBar = (
		<DashboardFilterBar
			searchPlaceholder="Search your listings by title, city, or locality..."
			filterGroups={[
				{ paramName: "status", allLabel: "All Statuses", items: STATUS_FILTER_ITEMS },
				{ paramName: "category", allLabel: "All Types", items: CATEGORY_FILTER_ITEMS },
			]}
			clearParamNames={["searchQuery", "status", "category", "page"]}
		/>
	);

	if (result.hasError) {
		return (
			<div className="flex flex-col gap-4">
				{filterBar}
				<DashboardErrorState title="Unable to load your listings" />
			</div>
		);
	}

	if (result.data.length === 0) {
		const hasActiveFilter = Boolean(filters.searchQuery || filters.status || filters.category);
		return (
			<div className="flex flex-col gap-4">
				{filterBar}
				<DashboardEmptyState
					title={hasActiveFilter ? "No matching listings" : "No listings published yet"}
					description={
						hasActiveFilter
							? "Try adjusting or clearing your search and status filters."
							: "Create your first property listing to reach verified buyers on Baseraa."
					}
					actionHref={hasActiveFilter ? undefined : "/properties/new"}
					actionLabel={hasActiveFilter ? undefined : "List a Property"}
				/>
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-4">
			{filterBar}

			<div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
				{result.data.map((property) => {
					const cover = property.photos?.[0];
					const canModify = property.status === "available" || isAdmin;

					return (
						<article
							key={property.id}
							className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-(--shadow-card)">
							<Link
								href={`/properties/${property.id}`}
								className="relative aspect-16/10 w-full bg-muted">
								{cover ? (
									<AppImage
										src={cover}
										alt={property.title}
										sizePreset="card"
										fill
										className="object-cover"
									/>
								) : (
									<div className="flex h-full items-center justify-center text-muted-foreground">
										<Home className="size-8" aria-hidden="true" />
									</div>
								)}
							</Link>
							<div className="flex flex-1 flex-col gap-2 p-4">
								<div className="flex items-start justify-between gap-2">
									<Link
										href={`/properties/${property.id}`}
										className="line-clamp-1 text-base font-semibold text-foreground hover:underline">
										{property.title}
									</Link>
									<Badge className={getStatusBadgeClass(property.status)}>
										{property.status}
									</Badge>
								</div>
								<p className="flex items-center gap-1 text-xs text-muted-foreground">
									<MapPin className="size-3.5 shrink-0" aria-hidden="true" />
									<span className="truncate">
										{property.locality}, {property.city}
									</span>
								</p>
								<p className="text-base font-bold text-foreground">
									{formatCurrency(property.price, property.currencyCode)}
								</p>
								<div className="mt-auto flex flex-wrap items-center justify-end gap-2 pt-3">
									{canModify ? (
										<>
											<Link
												href={`/properties/${property.id}/edit`}
												className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted">
												<Pencil className="size-3.5" aria-hidden="true" />
												Edit
											</Link>
											<DeletePropertyButton propertyId={property.id} />
										</>
									) : (
										<span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/50 px-2.5 py-1 text-xs font-medium text-muted-foreground">
											<Lock className="size-3" aria-hidden="true" />
											Locked ({property.status})
										</span>
									)}
								</div>
							</div>
						</article>
					);
				})}
			</div>

			<UrlPagination meta={result.meta} />
		</div>
	);
}
