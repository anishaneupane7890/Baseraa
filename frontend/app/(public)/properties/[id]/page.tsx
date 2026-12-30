import { getServerUser } from "@auth/server_side_service";
import {
	ArrowLeft,
	Bath,
	BedDouble,
	BookmarkCheck,
	Calculator,
	Calendar,
	CalendarCheck,
	CalendarClock,
	Car,
	ChevronDown,
	ExternalLink,
	ImageOff,
	Lock,
	LogIn,
	MapPin,
	Maximize2,
	MessageSquare,
	Pencil,
	Video,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import WishlistButton from "@/components/action-buttons/wishlist-button";
import { CommentForm } from "@/components/comments/comment-form";
import { CommentThread } from "@/components/comments/comment-thread";
import UserAvatar from "@/components/image/avatar";
import ImageGallery from "@/components/image/image-gallery";
import { MapViewOnly } from "@/components/map/map-only-view";
import { BookPropertyForm } from "@/components/properties/book-property-form";
import { ReservePropertyForm } from "@/components/properties/reserve-property-form";
import { ScheduleVisitForm } from "@/components/properties/schedule-visit-form";
import { RelativeTime } from "@/components/time/relative-time";
import { Skeleton } from "@/components/ui/skeleton";
import { getImageUrl } from "@/lib/image/get-image-url";
import { fetchPlaceName } from "@/lib/services/geocode-service";
import { fetchPropertyById } from "@/lib/services/property-service";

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

const FULL_DATE_FMT = new Intl.DateTimeFormat("en-US", {
	year: "numeric",
	month: "short",
	day: "numeric",
});

function formatPrice(amount: number, currencyCode: string): string {
	return `${currencyCode} ${new Intl.NumberFormat("en-NP", {
		maximumFractionDigits: 0,
	}).format(amount)}`;
}

interface PropertyDetailsPageProps {
	params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PropertyDetailsPageProps): Promise<Metadata> {
	const { id } = await params;
	const property = await fetchPropertyById(id);

	return {
		title: `${property.title} — Baseraa`,
		description: property.description.slice(0, 160),
	};
}

async function PropertyLocationCard({ location }: { location: LatLong }) {
	const placeName = await fetchPlaceName(location);

	return (
		<div className="rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
			<MapViewOnly latLng={location} placeName={placeName} heading="Exact Location" />
		</div>
	);
}

function MapCardSkeleton() {
	return (
		<div className="flex flex-col gap-2.5 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
			<Skeleton className="h-5 w-32" />
			<Skeleton className="aspect-[16/10] w-full rounded-xl" />
			<div className="flex flex-col gap-1.5 pt-0.5">
				<Skeleton className="h-4 w-3/4" />
				<Skeleton className="h-3.5 w-1/2" />
			</div>
		</div>
	);
}

export default async function PropertyDetailsPage({ params }: PropertyDetailsPageProps) {
	const { id } = await params;
	const [property, user] = await Promise.all([fetchPropertyById(id), getServerUser()]);

	const statusStyle = STATUS_STYLES[property.status] ?? STATUS_STYLES.available;
	const createdDate = new Date(property.createdAt);
	const validPhotos = (property.photos ?? []).map((img) => img.trim()).filter(Boolean);
	const videoUrl = property.video?.trim() ? getImageUrl(property.video, "") : "";
	const topLevelComments = property.comments.filter((comment) => !comment.parentId);
	const fullAddress = [
		property.addressLine,
		property.locality,
		property.city,
		property.region,
		property.postalCode,
	]
		.filter(Boolean)
		.join(", ");

	const isLoggedIn = user.isLoggedIn();
	const isOwner = isLoggedIn && user.id === property.seller.id;
	const canEditProperty =
		(isOwner || user.isAdmin()) && (property.status === "available" || user.isAdmin());
	const canTransact = isLoggedIn && !isOwner && property.status === "available";
	const mortgageHref = `/mortgage?propertyId=${property.id}`;
	const editHref = `/properties/${property.id}/edit`;

	return (
		<div className="flex flex-col gap-6 pb-24 lg:pb-0">
			{/* Top Back Navigation (0 KB JS) */}
			<nav aria-label="Breadcrumb">
				<Link
					href="/properties"
					className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline">
					<ArrowLeft className="size-4" aria-hidden="true" />
					<span>Back to Properties</span>
				</Link>
			</nav>

			{/* 2-Column Responsive Layout */}
			<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
				{/* Left Main Column */}
				<div className="flex min-w-0 flex-col gap-6">
					{/* Property Header */}
					<header className="flex flex-col gap-3">
						<div className="flex flex-wrap items-center gap-2">
							<span className="inline-flex items-center rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
								{CATEGORY_LABELS[property.category]}
							</span>
							<span
								className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${statusStyle.className}`}>
								{statusStyle.label}
							</span>
							<span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
								<Calendar className="size-3.5" aria-hidden="true" />
								<time dateTime={createdDate.toISOString()}>
									{FULL_DATE_FMT.format(createdDate)}
								</time>
							</span>
						</div>

						<h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
							{property.title}
						</h1>

						<p className="flex items-center gap-1.5 text-sm text-muted-foreground">
							<MapPin className="size-4 shrink-0 text-primary" aria-hidden="true" />
							<span>{fullAddress}</span>
						</p>
					</header>

					{/* Photo Gallery (no inline video) */}
					{validPhotos.length > 0 ? (
						<ImageGallery
							additionalImages={validPhotos.slice(1)}
							featuredImage={validPhotos[0]!}
						/>
					) : (
						<div className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card text-metadata">
							<ImageOff className="size-8" aria-hidden="true" />
							<span className="text-sm font-medium">No photos attached</span>
						</div>
					)}

					{/* See Video External Link (only shown when property.video exists, 0 KB JS) */}
					{videoUrl && (
						<div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-5 py-3.5 shadow-(--shadow-card)">
							<div className="flex items-center gap-2.5">
								<Video className="size-5 text-primary" aria-hidden="true" />
								<div className="flex flex-col">
									<span className="text-sm font-semibold text-foreground">
										Property Video Tour Available
									</span>
									<span className="text-xs text-muted-foreground">
										Opens the uploaded walkthrough video directly in a new tab.
									</span>
								</div>
							</div>
							<Link
								href={videoUrl}
								target="_blank"
								rel="noopener noreferrer"
								className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
								<span>See Video</span>
								<ExternalLink className="size-3.5" aria-hidden="true" />
							</Link>
						</div>
					)}

					{/* Full Specifications & Address Details */}
					<section
						aria-labelledby="property-specs-heading"
						className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card) sm:p-6">
						<h2
							id="property-specs-heading"
							className="text-base font-semibold text-foreground">
							Property Specifications
						</h2>

						<dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
							<div className="rounded-lg border border-border/70 bg-background/50 p-3">
								<dt className="text-xs text-muted-foreground">Asking Price</dt>
								<dd className="mt-1 font-mono text-sm font-bold tabular-nums text-foreground">
									{formatPrice(property.price, property.currencyCode)}
								</dd>
							</div>

							<div className="rounded-lg border border-border/70 bg-background/50 p-3">
								<dt className="text-xs text-muted-foreground">Booking Fee</dt>
								<dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-foreground">
									{formatPrice(property.bookingFeeAmount, property.currencyCode)}
								</dd>
							</div>

							<div className="rounded-lg border border-border/70 bg-background/50 p-3">
								<dt className="text-xs text-muted-foreground">Category</dt>
								<dd className="mt-1 text-sm font-semibold text-foreground">
									{CATEGORY_LABELS[property.category]}
								</dd>
							</div>

							{property.bedrooms != null && (
								<div className="rounded-lg border border-border/70 bg-background/50 p-3">
									<dt className="flex items-center gap-1 text-xs text-muted-foreground">
										<BedDouble className="size-3.5" aria-hidden="true" />
										Bedrooms
									</dt>
									<dd className="mt-1 font-mono text-sm font-semibold text-foreground">
										{property.bedrooms}
									</dd>
								</div>
							)}

							{property.bathrooms != null && (
								<div className="rounded-lg border border-border/70 bg-background/50 p-3">
									<dt className="flex items-center gap-1 text-xs text-muted-foreground">
										<Bath className="size-3.5" aria-hidden="true" />
										Bathrooms
									</dt>
									<dd className="mt-1 font-mono text-sm font-semibold text-foreground">
										{property.bathrooms}
									</dd>
								</div>
							)}

							{property.parkingSpaces != null && (
								<div className="rounded-lg border border-border/70 bg-background/50 p-3">
									<dt className="flex items-center gap-1 text-xs text-muted-foreground">
										<Car className="size-3.5" aria-hidden="true" />
										Parking Spaces
									</dt>
									<dd className="mt-1 font-mono text-sm font-semibold text-foreground">
										{property.parkingSpaces}
									</dd>
								</div>
							)}

							{property.builtAreaSqft != null && (
								<div className="rounded-lg border border-border/70 bg-background/50 p-3">
									<dt className="flex items-center gap-1 text-xs text-muted-foreground">
										<Maximize2 className="size-3.5" aria-hidden="true" />
										Built Area
									</dt>
									<dd className="mt-1 font-mono text-sm font-semibold text-foreground">
										{new Intl.NumberFormat("en-NP").format(
											property.builtAreaSqft,
										)}{" "}
										sq ft
									</dd>
								</div>
							)}

							{property.plotAreaValue != null && property.plotAreaUnit && (
								<div className="rounded-lg border border-border/70 bg-background/50 p-3">
									<dt className="text-xs text-muted-foreground">Plot Area</dt>
									<dd className="mt-1 font-mono text-sm font-semibold text-foreground">
										{new Intl.NumberFormat("en-NP").format(
											property.plotAreaValue,
										)}{" "}
										{AREA_UNIT_LABELS[property.plotAreaUnit]}
									</dd>
								</div>
							)}

							{property.plotAreaSqft != null && (
								<div className="rounded-lg border border-border/70 bg-background/50 p-3">
									<dt className="text-xs text-muted-foreground">
										Plot Area (sq ft)
									</dt>
									<dd className="mt-1 font-mono text-sm font-semibold text-foreground">
										{new Intl.NumberFormat("en-NP").format(
											property.plotAreaSqft,
										)}{" "}
										sq ft
									</dd>
								</div>
							)}

							<div className="rounded-lg border border-border/70 bg-background/50 p-3">
								<dt className="text-xs text-muted-foreground">City</dt>
								<dd className="mt-1 text-sm font-semibold text-foreground">
									{property.city}
								</dd>
							</div>

							<div className="rounded-lg border border-border/70 bg-background/50 p-3">
								<dt className="text-xs text-muted-foreground">Locality</dt>
								<dd className="mt-1 text-sm font-semibold text-foreground">
									{property.locality}
								</dd>
							</div>

							{property.region && (
								<div className="rounded-lg border border-border/70 bg-background/50 p-3">
									<dt className="text-xs text-muted-foreground">Region</dt>
									<dd className="mt-1 text-sm font-semibold text-foreground">
										{property.region}
									</dd>
								</div>
							)}

							{property.postalCode && (
								<div className="rounded-lg border border-border/70 bg-background/50 p-3">
									<dt className="text-xs text-muted-foreground">Postal Code</dt>
									<dd className="mt-1 font-mono text-sm font-semibold text-foreground">
										{property.postalCode}
									</dd>
								</div>
							)}

							<div className="rounded-lg border border-border/70 bg-background/50 p-3">
								<dt className="text-xs text-muted-foreground">Coordinates</dt>
								<dd className="mt-1 font-mono text-xs font-medium text-foreground">
									{property.location[0].toFixed(5)},{" "}
									{property.location[1].toFixed(5)}
								</dd>
							</div>
						</dl>
					</section>

					{/* Property Description */}
					<section
						aria-labelledby="property-description-heading"
						className="rounded-xl border border-border bg-card p-5 shadow-(--shadow-card) sm:p-6">
						<h2
							id="property-description-heading"
							className="mb-3 text-base font-semibold text-foreground">
							About this Property
						</h2>
						<p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-foreground/90">
							{property.description}
						</p>
					</section>

					{/* Read-Only Location Map */}
					<Suspense fallback={<MapCardSkeleton />}>
						<PropertyLocationCard location={property.location} />
					</Suspense>

					{/* Discussion & Comments (Left column, directly below the map) */}
					<section
						id="comments"
						aria-labelledby="property-comments-heading"
						className="flex flex-col gap-5 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card) sm:p-6">
						<header className="flex items-center justify-between gap-3">
							<div className="flex items-center gap-2">
								<MessageSquare className="size-5 text-primary" aria-hidden="true" />
								<h2
									id="property-comments-heading"
									className="text-lg font-semibold tracking-tight text-foreground">
									Questions &amp; Discussion
								</h2>
								<span className="rounded-full bg-secondary px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-secondary-foreground">
									{property.commentsCount}
								</span>
							</div>
						</header>

						{user.isLoggedIn() ? (
							<CommentForm propertyId={property.id} />
						) : (
							<div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/60 p-4">
								<p className="text-sm text-muted-foreground">
									Sign in to ask a question or reply to this listing.
								</p>
								<Link
									href="/login"
									className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
									<LogIn className="size-3.5" aria-hidden="true" />
									<span>Sign in</span>
								</Link>
							</div>
						)}

						<div className="border-t border-border/70 pt-5">
							{topLevelComments.length > 0 ? (
								<CommentThread
									comments={topLevelComments}
									currentUserId={user.id ?? null}
								/>
							) : (
								<p className="py-4 text-center text-sm text-muted-foreground">
									No comments yet. Be the first to ask a question about this
									property.
								</p>
							)}
						</div>
					</section>
				</div>

				{/* Sticky Right Sidebar (Desktop) */}
				<aside className="hidden flex-col gap-5 lg:sticky lg:top-24 lg:flex">
					{/* Price & Actions Card */}
					<section
						aria-label="Property pricing and actions"
						className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
						<div className="flex flex-col gap-1">
							<span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
								Asking Price
							</span>
							<p className="font-mono text-2xl font-bold tabular-nums text-foreground">
								{formatPrice(property.price, property.currencyCode)}
							</p>
							<p className="font-mono text-xs tabular-nums text-muted-foreground">
								Booking fee:{" "}
								{formatPrice(property.bookingFeeAmount, property.currencyCode)}
							</p>
						</div>

						<div className="flex items-center justify-between gap-2 border-t border-border/70 pt-3">
							<span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
								Status
							</span>
							<span
								className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusStyle.className}`}>
								{statusStyle.label}
							</span>
						</div>

						<div className="flex items-center justify-between gap-2 border-t border-border/70 pt-3">
							<span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
								Listed
							</span>
							{/* <time
								dateTime={createdDate.toISOString()}
								title={FULL_DATE_FMT.format(createdDate)}
								className="font-mono text-xs font-medium text-foreground">
								{formatRelativeTime(createdDate)}
							</time> */}
							<RelativeTime date={createdDate}></RelativeTime>
						</div>

						<div className="flex flex-col gap-2.5 border-t border-border/70 pt-4">
							<WishlistButton
								propertyId={property.id}
								initialWishlisted={property.isWishlisted}
								propertyTitle={property.title}
								className="w-full justify-center"
							/>

							<Link
								href={mortgageHref}
								className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary">
								<Calculator className="size-4 text-primary" aria-hidden="true" />
								<span>Calculate Mortgage / EMI</span>
							</Link>

							{videoUrl && (
								<Link
									href={videoUrl}
									target="_blank"
									rel="noopener noreferrer"
									className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary">
									<Video className="size-4 text-primary" aria-hidden="true" />
									<span>See Video</span>
									<ExternalLink className="size-3.5" aria-hidden="true" />
								</Link>
							)}
						</div>

						{/* Booking, Reservation & Site-Visit Actions */}
						<div className="flex flex-col gap-2.5 border-t border-border/70 pt-4">
							{!isLoggedIn ? (
								<div className="flex flex-col gap-2.5 rounded-lg border border-border/80 bg-background/60 p-3.5 text-center">
									<p className="text-xs text-muted-foreground">
										Sign in to reserve, book this property, or schedule a site
										visit.
									</p>
									<Link
										href="/login"
										className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
										<LogIn className="size-3.5" aria-hidden="true" />
										<span>Sign in to Book or Visit</span>
									</Link>
								</div>
							) : isOwner ? (
								<div className="flex flex-col gap-2.5 rounded-lg border border-border/80 bg-background/60 p-3.5 text-center">
									<p className="text-xs text-muted-foreground">
										You are the seller of this listing.
									</p>
									{canEditProperty ? (
										<Link
											href={editHref}
											className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
											<Pencil className="size-3.5" aria-hidden="true" />
											<span>Edit Property</span>
										</Link>
									) : (
										<span className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-muted/50 px-3 py-1.5 text-xs font-medium text-muted-foreground">
											<Lock className="size-3.5" aria-hidden="true" />
											Editing locked ({property.status})
										</span>
									)}
									<Link
										href="/dashboard/seller"
										className="text-xs font-semibold text-primary hover:underline">
										Manage in Seller Dashboard
									</Link>
								</div>
							) : !canTransact ? (
								<div className="rounded-lg border border-border/80 bg-background/60 p-3 text-center text-xs text-muted-foreground">
									This property is currently{" "}
									<span className="font-semibold text-foreground">
										{statusStyle.label.toLowerCase()}
									</span>{" "}
									and not accepting new bookings.
								</div>
							) : (
								<>
									<details className="group rounded-lg border border-border bg-background/50">
										<summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-semibold text-foreground">
											<span className="inline-flex items-center gap-2">
												<BookmarkCheck
													className="size-4 text-primary"
													aria-hidden="true"
												/>
												<span>Stage 1: Reserve Property</span>
											</span>
											<ChevronDown
												className="size-4 text-muted-foreground transition-transform group-open:rotate-180"
												aria-hidden="true"
											/>
										</summary>
										<div className="border-t border-border/70 p-3.5">
											<ReservePropertyForm
												propertyId={property.id}
												bookingFeeAmount={property.bookingFeeAmount}
												currencyCode={property.currencyCode}
											/>
										</div>
									</details>

									<details className="group rounded-lg border border-border bg-background/50">
										<summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-semibold text-foreground">
											<span className="inline-flex items-center gap-2">
												<CalendarCheck
													className="size-4 text-primary"
													aria-hidden="true"
												/>
												<span>Stage 2: Book Property</span>
											</span>
											<ChevronDown
												className="size-4 text-muted-foreground transition-transform group-open:rotate-180"
												aria-hidden="true"
											/>
										</summary>
										<div className="border-t border-border/70 p-3.5">
											<BookPropertyForm
												propertyId={property.id}
												bookingFeeAmount={property.bookingFeeAmount}
												currencyCode={property.currencyCode}
											/>
										</div>
									</details>

									<details className="group rounded-lg border border-border bg-background/50">
										<summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-semibold text-foreground">
											<span className="inline-flex items-center gap-2">
												<CalendarClock
													className="size-4 text-primary"
													aria-hidden="true"
												/>
												<span>Schedule Site Visit</span>
											</span>
											<ChevronDown
												className="size-4 text-muted-foreground transition-transform group-open:rotate-180"
												aria-hidden="true"
											/>
										</summary>
										<div className="border-t border-border/70 p-3.5">
											<ScheduleVisitForm
												propertyId={property.id}
												defaultName={user.name ?? ""}
												defaultContact={user.email ?? ""}
											/>
										</div>
									</details>
								</>
							)}
						</div>
					</section>

					{/* Seller Card */}
					<section
						aria-label="Property seller"
						className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
						<h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
							Listed by
						</h2>
						<div className="flex items-center gap-3">
							<UserAvatar user={property.seller} width={44} height={44} />
							<div className="min-w-0 flex-1">
								<p className="truncate text-sm font-semibold text-foreground">
									{property.seller.name}
								</p>
								<p className="text-xs text-muted-foreground">
									{FULL_DATE_FMT.format(createdDate)}
								</p>
							</div>
						</div>
					</section>

					{/* Quick Jump to Discussion */}
					<Link
						href="#comments"
						className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-xs font-semibold text-foreground shadow-(--shadow-card) transition-colors hover:bg-secondary">
						<MessageSquare className="size-4 text-primary" aria-hidden="true" />
						<span>View Discussion ({property.commentsCount})</span>
					</Link>
				</aside>
			</div>

			{/* Pure-CSS Floating Bottom Action Bar (Mobile & Tablet, 0 KB JS) */}
			<div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 px-4 py-3 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] backdrop-blur-md lg:hidden">
				<div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
					<div className="min-w-0">
						<p className="truncate font-mono text-base font-bold tabular-nums text-foreground">
							{formatPrice(property.price, property.currencyCode)}
						</p>
						<p className="truncate font-mono text-[11px] tabular-nums text-muted-foreground">
							Fee: {formatPrice(property.bookingFeeAmount, property.currencyCode)}
						</p>
					</div>

					<div className="flex shrink-0 items-center gap-2">
						<WishlistButton
							propertyId={property.id}
							initialWishlisted={property.isWishlisted}
							propertyTitle={property.title}
						/>
						<Link
							href={mortgageHref}
							className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:bg-secondary">
							<Calculator className="size-3.5 text-primary" aria-hidden="true" />
							<span>EMI</span>
						</Link>
						{canEditProperty && (
							<Link
								href={editHref}
								className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
								<Pencil className="size-3.5" aria-hidden="true" />
								<span>Edit</span>
							</Link>
						)}
						{!isLoggedIn && (
							<Link
								href="/login"
								className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
								<LogIn className="size-3.5" aria-hidden="true" />
								<span>Sign in</span>
							</Link>
						)}
					</div>
				</div>
			</div>
		</div>
	);
}
