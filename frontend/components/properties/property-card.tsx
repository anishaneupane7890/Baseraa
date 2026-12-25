import {
	ArrowRight,
	Bath,
	BedDouble,
	Car,
	ImageOff,
	MapPin,
	Maximize2,
	MessageSquare,
	Video,
} from "lucide-react";
import Link from "next/link";

import WishlistButton from "@/components/action-buttons/wishlist-button";
import { SsrCarousel } from "@/components/carousel/carousel";
import UserAvatar from "@/components/image/avatar";

const CATEGORY_LABELS: Record<PropertyCategory, string> = {
	home: "Home",
	land: "Land",
	apartment: "Apartment",
};

const STATUS_STYLES: Record<PropertyStatus, { label: string; className: string }> = {
	available: {
		label: "Available",
		className: "bg-status-resolved text-status-resolved-foreground",
	},
	booked: {
		label: "Booked",
		className: "bg-status-pending text-status-pending-foreground",
	},
	sold: {
		label: "Sold",
		className: "bg-secondary text-secondary-foreground",
	},
};

const AREA_UNIT_LABELS: Record<AreaMeasure, string> = {
	kattha: "Kattha",
	meter: "m",
	acre: "Acre",
	sq_ft: "sq ft",
	sq_m: "sq m",
	ropani: "Ropani",
	aana: "Aana",
	dhur: "Dhur",
};

function formatPrice(amount: number, currencyCode: string): string {
	return `${currencyCode} ${new Intl.NumberFormat("en-NP", {
		maximumFractionDigits: 0,
	}).format(amount)}`;
}

function formatAreaSummary(property: Property): string | null {
	const parts: string[] = [];
	if (property.builtAreaSqft != null) {
		parts.push(`${new Intl.NumberFormat("en-NP").format(property.builtAreaSqft)} sq ft built`);
	}
	if (property.plotAreaValue != null && property.plotAreaUnit) {
		parts.push(
			`${new Intl.NumberFormat("en-NP").format(property.plotAreaValue)} ${AREA_UNIT_LABELS[property.plotAreaUnit]} plot`,
		);
	} else if (property.plotAreaSqft != null) {
		parts.push(`${new Intl.NumberFormat("en-NP").format(property.plotAreaSqft)} sq ft plot`);
	}
	return parts.length > 0 ? parts.join(" · ") : null;
}

export function PropertyCard({ property }: { property: Property }) {
	const validPhotos = (property.photos ?? []).map((img) => img.trim()).filter(Boolean);
	const statusStyle = STATUS_STYLES[property.status] ?? STATUS_STYLES.available;
	const createdLabel = new Date(property.createdAt).toLocaleDateString();
	const locationLine = [property.locality, property.city, property.region]
		.filter(Boolean)
		.join(", ");
	const areaSummary = formatAreaSummary(property);
	const detailHref = `/properties/${property.id}`;

	return (
		<article className="flex h-full flex-col gap-3.5 rounded-xl border border-border bg-card p-4 shadow-(--shadow-card) transition-all duration-200 hover:scale-[1.01] sm:p-5 layout-list:hover:scale-100 layout-list:hover:border-primary/40 layout-list:sm:grid layout-list:sm:grid-cols-[18rem_minmax(0,1fr)] layout-list:md:grid-cols-[20rem_minmax(0,1fr)] layout-list:sm:grid-rows-[auto_1fr] layout-list:sm:gap-x-6 layout-list:sm:gap-y-3">
			{/* Zone 1: Property Photos Carousel */}
			<div className="relative w-full layout-list:sm:col-start-1 layout-list:sm:row-start-1 layout-list:sm:row-span-2">
				{validPhotos.length > 0 ? (
					<SsrCarousel
						images={validPhotos}
						alt={property.title}
						href={detailHref}
						sizePreset="card"
						autoPlay={false}
						aspectClassName="h-60 sm:h-64 layout-list:sm:h-full layout-list:sm:min-h-[15rem]"
					/>
				) : (
					<Link
						href={detailHref}
						className="flex h-60 w-full flex-col items-center justify-center gap-2 rounded-xl border border-border bg-background text-metadata focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-64 layout-list:sm:h-full layout-list:sm:min-h-[15rem]">
						<ImageOff className="size-7" aria-hidden="true" />
						<span className="text-xs font-medium">No photo attached</span>
					</Link>
				)}

				{property.video && (
					<span className="pointer-events-none absolute right-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded-full bg-background/85 px-2.5 py-1 text-[11px] font-semibold text-foreground backdrop-blur-sm">
						<Video className="size-3 text-primary" aria-hidden="true" />
						Video
					</span>
				)}
			</div>

			{/* Zone 2: Seller Profile Bar */}
			<div className="flex items-center justify-between gap-2 border-b border-border/70 pb-2.5 layout-list:sm:col-start-2 layout-list:sm:row-start-1">
				<div className="flex min-w-0 items-center gap-2.5">
					<UserAvatar user={property.seller} />
					<span className="truncate text-sm font-semibold text-foreground">
						{property.seller.name}
					</span>
				</div>
				<span className="shrink-0 text-xs text-muted-foreground">{createdLabel}</span>
			</div>

			{/* Zone 3: Badges, Title, Location, Specs, Price & Actions */}
			<div className="flex flex-1 flex-col gap-2.5 layout-list:sm:col-start-2 layout-list:sm:row-start-2">
				<header className="flex flex-wrap items-center justify-between gap-2">
					<span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
						{CATEGORY_LABELS[property.category]}
					</span>

					<span
						className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusStyle.className}`}>
						{statusStyle.label}
					</span>
				</header>

				<div className="flex flex-1 flex-col gap-1.5">
					<Link
						href={detailHref}
						className="focus-visible:outline-none focus-visible:underline">
						<h3 className="line-clamp-2 text-lg font-semibold leading-snug text-foreground transition-colors hover:text-primary">
							{property.title}
						</h3>
					</Link>

					<p
						title={property.addressLine}
						className="flex items-center gap-1.5 text-xs text-muted-foreground">
						<MapPin className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
						<span className="truncate">{locationLine || property.addressLine}</span>
					</p>

					<p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
						{property.description}
					</p>

					<div className="mt-1 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-muted-foreground">
						{property.bedrooms != null && (
							<span className="inline-flex items-center gap-1">
								<BedDouble
									className="size-3.5 text-primary/80"
									aria-hidden="true"
								/>
								{property.bedrooms} Bed
							</span>
						)}
						{property.bathrooms != null && (
							<span className="inline-flex items-center gap-1">
								<Bath className="size-3.5 text-primary/80" aria-hidden="true" />
								{property.bathrooms} Bath
							</span>
						)}
						{property.parkingSpaces != null && (
							<span className="inline-flex items-center gap-1">
								<Car className="size-3.5 text-primary/80" aria-hidden="true" />
								{property.parkingSpaces} Parking
							</span>
						)}
						{areaSummary && (
							<span className="inline-flex items-center gap-1">
								<Maximize2
									className="size-3.5 text-primary/80"
									aria-hidden="true"
								/>
								{areaSummary}
							</span>
						)}
					</div>
				</div>

				<div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-border/70 pt-2.5">
					<span className="font-mono text-lg font-bold tabular-nums text-foreground">
						{formatPrice(property.price, property.currencyCode)}
					</span>
					<span className="font-mono text-xs tabular-nums text-muted-foreground">
						Booking fee: {formatPrice(property.bookingFeeAmount, property.currencyCode)}
					</span>
				</div>

				<footer className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
					<div className="flex items-center gap-2">
						<WishlistButton
							propertyId={property.id}
							initialWishlisted={property.isWishlisted}
							propertyTitle={property.title}
						/>

						<Link
							href={`${detailHref}#comments`}
							className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-border px-3 font-mono text-xs font-medium tabular-nums text-muted-foreground transition-colors hover:bg-secondary">
							<MessageSquare className="size-3.5" aria-hidden="true" />
							<span>{property.commentsCount}</span>
						</Link>
					</div>

					<Link
						href={detailHref}
						className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
						View details
						<ArrowRight className="size-3.5" aria-hidden="true" />
					</Link>
				</footer>
			</div>
		</article>
	);
}
