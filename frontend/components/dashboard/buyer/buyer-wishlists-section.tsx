import { Home, MapPin } from "lucide-react";
import Link from "next/link";

import { DashboardErrorState } from "@/components/dashboard/dashboard-error-state";
import { DashboardEmptyState } from "@/components/dashboard/dashboard-tabs";
import { formatCurrency, getStatusBadgeClass } from "@/components/dashboard/dashboard-utils";
import { UrlPagination } from "@/components/filters/url-pagination";
import { AppImage } from "@/components/image/app-image";
import { Badge } from "@/components/ui/badge";
import { fetchBuyerWishlists } from "@/lib/services/buyer-service";

export interface BuyerWishlistsSectionProps {
	filters: WishlistSearchFilter;
}

export async function BuyerWishlistsSection({ filters }: BuyerWishlistsSectionProps) {
	const result = await fetchBuyerWishlists(filters);

	if (result.hasError) {
		return <DashboardErrorState title="Unable to load your saved properties" />;
	}

	if (result.data.length === 0) {
		return (
			<DashboardEmptyState
				title="No saved properties yet"
				description="Save properties you like while browsing to compare them here."
				actionHref="/properties"
				actionLabel="Browse Properties"
			/>
		);
	}

	return (
		<div className="flex flex-col gap-4">
			<div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
				{result.data.map((item) => {
					const cover = item.property.photos?.[0];
					return (
						<article
							key={`${item.buyerId}-${item.propertyId}`}
							className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-(--shadow-card)">
							<Link
								href={`/properties/${item.property.id}`}
								className="relative aspect-16/10 w-full bg-muted">
								{cover ? (
									<AppImage
										src={cover}
										alt={item.property.title}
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
										href={`/properties/${item.property.id}`}
										className="line-clamp-1 text-base font-semibold text-foreground hover:underline">
										{item.property.title}
									</Link>
									<Badge className={getStatusBadgeClass(item.property.status)}>
										{item.property.status}
									</Badge>
								</div>
								<p className="flex items-center gap-1 text-xs text-muted-foreground">
									<MapPin className="size-3.5 shrink-0" aria-hidden="true" />
									<span className="truncate">
										{item.property.locality}, {item.property.city}
									</span>
								</p>
								<p className="mt-auto pt-2 text-base font-bold text-foreground">
									{formatCurrency(
										item.property.price,
										item.property.currencyCode,
									)}
								</p>
							</div>
						</article>
					);
				})}
			</div>

			<UrlPagination meta={result.meta} />
		</div>
	);
}
