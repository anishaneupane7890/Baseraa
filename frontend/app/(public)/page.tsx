import {
	ArrowRight,
	BookOpen,
	Building2,
	Home,
	MapPin,
	MessageSquare,
	ShieldCheck,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { BlogCard } from "@/components/blog/blog-card";
import { AppImage } from "@/components/image/app-image";
import { PropertyCard } from "@/components/properties/property-card";
import { Skeleton } from "@/components/ui/skeleton";
import { searchBlogPosts } from "@/lib/services/blog-post-service";
import { searchProperties } from "@/lib/services/property-service";

export const metadata: Metadata = {
	title: "Baseraa — Discover Homes, Land & Apartments",
	description:
		"Buy and sell homes, residential land, and apartments with clear pricing, pinned map locations, and community insights on Baseraa.",
};

const HOME_HIGHLIGHT_LIMIT = 6;

function CardsSkeleton() {
	return (
		<div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
			{Array.from({ length: 3 }).map((_, idx) => (
				<div
					key={idx}
					className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
					<Skeleton className="h-56 w-full rounded-xl" />
					<Skeleton className="h-5 w-2/3" />
					<Skeleton className="h-4 w-full" />
					<Skeleton className="h-4 w-1/2" />
				</div>
			))}
		</div>
	);
}

async function LatestPropertiesSection() {
	const result = await searchProperties({
		page: 1,
		limit: HOME_HIGHLIGHT_LIMIT,
	});

	if (result.data.length === 0) {
		return (
			<div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-card/60 px-6 py-12 text-center">
				<div className="flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
					<Home className="size-6" aria-hidden="true" />
				</div>
				<h3 className="text-base font-semibold text-foreground">
					No properties listed yet
				</h3>
				<p className="max-w-md text-sm text-muted-foreground">
					Be the first to list a home, land parcel, or apartment on Baseraa and reach
					buyers directly.
				</p>
				<Link
					href="/properties/new"
					className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90">
					List the first property
					<ArrowRight className="size-4" aria-hidden="true" />
				</Link>
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-8">
			<div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
				{result.data.map((property) => (
					<PropertyCard key={property.id} property={property} />
				))}
			</div>

			<div className="flex justify-center">
				<Link
					href="/properties"
					className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground shadow-(--shadow-card) transition-colors hover:border-primary/50 hover:bg-secondary">
					Show more properties
					<ArrowRight className="size-4 text-primary" aria-hidden="true" />
				</Link>
			</div>
		</div>
	);
}

async function LatestBlogPostsSection() {
	const result = await searchBlogPosts({
		page: 1,
		limit: HOME_HIGHLIGHT_LIMIT,
	});

	if (result.data.length === 0) {
		return (
			<div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-card/60 px-6 py-12 text-center">
				<div className="flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
					<BookOpen className="size-6" aria-hidden="true" />
				</div>
				<h3 className="text-base font-semibold text-foreground">
					No articles published yet
				</h3>
				<p className="max-w-md text-sm text-muted-foreground">
					Market trends, neighborhood guides, and property insights will appear here soon.
					Be the first to check out our blog!
				</p>
				<Link
					href="/blog"
					className="mt-1 inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-secondary">
					Visit Blog
					<ArrowRight className="size-4 text-primary" aria-hidden="true" />
				</Link>
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-8">
			<div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
				{result.data.map((post) => (
					<BlogCard key={post.id} post={post} />
				))}
			</div>

			<div className="flex justify-center">
				<Link
					href="/blog"
					className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground shadow-(--shadow-card) transition-colors hover:border-primary/50 hover:bg-secondary">
					Show more articles
					<ArrowRight className="size-4 text-primary" aria-hidden="true" />
				</Link>
			</div>
		</div>
	);
}

export default function HomePage() {
	return (
		<div className="flex flex-col gap-16 py-8 sm:py-12">
			{/* 1. Landing Hero */}
			<section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
				<div className="flex flex-col gap-6 lg:col-span-7">
					<span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
						<Building2 className="size-3.5 text-primary" aria-hidden="true" />
						Nepal&apos;s Property Discovery Platform
					</span>

					<div className="flex flex-col gap-4">
						<h1 className="text-balance text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
							Find Homes, Land, and Apartments Without the Guesswork
						</h1>
						<p className="max-w-prose text-base leading-relaxed text-muted-foreground">
							Baseraa connects buyers and sellers directly with transparent pricing,
							map-pinned locations, photo and video tours, and open community
							discussions.
						</p>
					</div>

					<div className="flex flex-wrap items-center gap-3">
						<Link
							href="/properties"
							className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90">
							Explore Properties
							<ArrowRight className="size-4" aria-hidden="true" />
						</Link>
						<Link
							href="/properties/new"
							className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-secondary">
							List a Property
						</Link>
					</div>
				</div>

				<div className="lg:col-span-5">
					<div className="relative aspect-[4/3] max-h-[480px] w-full overflow-hidden rounded-2xl border border-border bg-card shadow-(--shadow-card) lg:aspect-[4/5]">
						<AppImage
							src="/images/hero-residence.jpg"
							alt="Modern limestone and timber residence on Baseraa"
							isAsset
							priority
							className="object-cover"
						/>
					</div>
				</div>
			</section>

			{/* 2. Latest Properties */}
			<section className="flex flex-col gap-6 border-t border-border pt-12">
				<div className="flex flex-wrap items-end justify-between gap-4">
					<div className="flex flex-col gap-1">
						<h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
							Latest Properties
						</h2>
						<p className="text-sm text-muted-foreground">
							Fresh homes, residential plots, and apartments recently listed on
							Baseraa.
						</p>
					</div>
					<Link
						href="/properties"
						className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
						View all
						<ArrowRight className="size-4" aria-hidden="true" />
					</Link>
				</div>

				<Suspense fallback={<CardsSkeleton />}>
					<LatestPropertiesSection />
				</Suspense>
			</section>

			{/* 3. Latest Blog Posts */}
			<section className="flex flex-col gap-6 border-t border-border pt-12">
				<div className="flex flex-wrap items-end justify-between gap-4">
					<div className="flex flex-col gap-1">
						<h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
							Market News &amp; Guides
						</h2>
						<p className="text-sm text-muted-foreground">
							Recent articles covering local property trends, buyer tips, and real
							estate deals.
						</p>
					</div>
					<Link
						href="/blog"
						className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
						View all
						<ArrowRight className="size-4" aria-hidden="true" />
					</Link>
				</div>

				<Suspense fallback={<CardsSkeleton />}>
					<LatestBlogPostsSection />
				</Suspense>
			</section>

			{/* 4. About Baseraa */}
			<section id="about" className="flex flex-col gap-8 border-t border-border pt-12">
				<div className="flex max-w-2xl flex-col gap-2">
					<h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
						About Baseraa
					</h2>
					<p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
						Baseraa is built to make buying and selling property in Nepal clearer,
						calmer, and more trustworthy — whether you are looking for a family home, an
						apartment, or a plot of land.
					</p>
				</div>

				<div className="grid grid-cols-1 gap-6 md:grid-cols-3">
					<div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
						<div className="flex size-10 items-center justify-center rounded-lg bg-secondary text-primary">
							<MapPin className="size-5" aria-hidden="true" />
						</div>
						<h3 className="text-base font-semibold text-foreground">
							Exact Map-Pinned Locations
						</h3>
						<p className="text-sm leading-relaxed text-muted-foreground">
							Every property includes verified coordinates, locality details, and
							multi-photo galleries so you know exactly what you are visiting.
						</p>
					</div>

					<div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
						<div className="flex size-10 items-center justify-center rounded-lg bg-secondary text-primary">
							<ShieldCheck className="size-5" aria-hidden="true" />
						</div>
						<h3 className="text-base font-semibold text-foreground">
							Transparent Pricing &amp; Booking
						</h3>
						<p className="text-sm leading-relaxed text-muted-foreground">
							Clear asking prices, upfront booking fees, and direct seller listings
							keep every deal straightforward from discovery to handover.
						</p>
					</div>

					<div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
						<div className="flex size-10 items-center justify-center rounded-lg bg-secondary text-primary">
							<MessageSquare className="size-5" aria-hidden="true" />
						</div>
						<h3 className="text-base font-semibold text-foreground">
							Open Community Insights
						</h3>
						<p className="text-sm leading-relaxed text-muted-foreground">
							Ask questions directly on listings, save favorites to your wishlist, and
							stay informed with curated real estate market guides.
						</p>
					</div>
				</div>
			</section>
		</div>
	);
}
