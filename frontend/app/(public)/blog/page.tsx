import type { SearchFilterProps } from "@utils/url-helper";
import { ArrowRight, Clock, ImageOff, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { BlogCard } from "@/components/blog/blog-card";
import { SsrCarousel } from "@/components/carousel/carousel";
import UserAvatar from "@/components/image/avatar";
import ResponsiveGrid from "@/components/responsive-grid";
import { SearchNotFound } from "@/components/search/search-not-found";
import type { FilterDefaults } from "@/components/search/search-url";
import SearchView from "@/components/search/search-view";
import {
	blogPostOrderByOptions,
	blogPostSearchFieldOptions,
	normalizeBlogPostSearchFilters,
	searchBlogPosts,
} from "@/lib/services/blog-post-service";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
	title: "Blog — Baseraa",
	description:
		"Read property market trends, neighborhood guides, and real estate news on Baseraa.",
};

const BLOG_SEARCH_DEFAULTS: FilterDefaults = {
	searchField: blogPostSearchFieldOptions[0],
	SortField: "created_at",
	orderByDirection: "descending",
	limit: 20,
};

const BLOG_CATEGORIES: { value: BlogCategory; label: string }[] = [
	{ value: "market_trends", label: "Market Trends" },
	{ value: "property_deals", label: "Property Deals" },
	{ value: "buyer_guides", label: "Buyer Guides" },
	{ value: "financing", label: "Financing" },
];

const CATEGORY_LABELS: Record<BlogCategory, string> = {
	market_trends: "Market Trends",
	property_deals: "Property Deals",
	buyer_guides: "Buyer Guides",
	financing: "Financing",
};

function getReadTimeMinutes(post: BlogPost): number {
	if (typeof post.readTimeMinutes === "number" && post.readTimeMinutes > 0) {
		return post.readTimeMinutes;
	}
	const words = post.content.trim().split(/\s+/).filter(Boolean).length;
	return Math.max(1, Math.ceil(words / 200));
}

export default async function BlogPage({ searchParams }: SearchFilterProps) {
	const filters = await normalizeBlogPostSearchFilters(searchParams);
	const [data, featuredData] = await Promise.all([
		searchBlogPosts(filters),
		!filters.searchQuery && !filters.category && filters.page === 1
			? searchBlogPosts({
					page: 1,
					limit: 1,
					isFeatured: true,
					SortField: "created_at",
					orderByDirection: "descending",
				})
			: Promise.resolve(null),
	]);

	const featuredPost = featuredData?.data[0] ?? null;

	return (
		<div className="flex flex-col gap-6">
			<header className="flex flex-col gap-1">
				<h1 className="text-2xl font-bold tracking-tight text-foreground">
					Market News &amp; Guides
				</h1>
				<p className="text-sm text-muted-foreground">
					Explore local property trends, buyer guides, and real estate insights across
					Nepal.
				</p>
			</header>

			{/* Category Filter Pills (0 KB JS) */}
			<nav aria-label="Blog categories" className="flex flex-wrap items-center gap-2">
				<Link
					href="/blog"
					className={cn(
						"inline-flex items-center rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
						!filters.category
							? "border-primary bg-primary text-primary-foreground"
							: "border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground",
					)}>
					All Articles
				</Link>
				{BLOG_CATEGORIES.map((cat) => {
					const isActive = filters.category === cat.value;
					return (
						<Link
							key={cat.value}
							href={`/blog?category=${cat.value}`}
							className={cn(
								"inline-flex items-center rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
								isActive
									? "border-primary bg-primary text-primary-foreground"
									: "border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground",
							)}>
							{cat.label}
						</Link>
					);
				})}
			</nav>

			{/* Featured Lead Story Banner */}
			{featuredPost && <FeaturedLeadBanner post={featuredPost} />}

			<SearchView
				basePath="/blog"
				currentFilters={filters}
				searchFieldOptions={blogPostSearchFieldOptions}
				orderByOptions={blogPostOrderByOptions}
				defaults={BLOG_SEARCH_DEFAULTS}
				pagination={data.meta}
				title="Blog"
				subtitle="Property trends & buyer guides"
				searchPlaceholder="Search articles...">
				<BlogResults posts={data.data} excludeId={featuredPost?.id} />
			</SearchView>
		</div>
	);
}

function FeaturedLeadBanner({ post }: { post: BlogPost }) {
	const validImages = post.images.map((img) => img.trim()).filter(Boolean);
	const detailHref = `/blog/${post.id}`;
	const readMinutes = getReadTimeMinutes(post);
	const summary = post.excerpt?.trim() || post.content;

	return (
		<article className="grid grid-cols-1 gap-5 rounded-xl border border-primary/25 bg-card p-4 shadow-(--shadow-card) transition-colors hover:border-primary/45 sm:p-6 lg:grid-cols-12">
			<div className="w-full lg:col-span-7">
				{validImages.length > 0 ? (
					<SsrCarousel
						images={validImages}
						alt={post.title}
						href={detailHref}
						sizePreset="hero"
						autoPlay={false}
						aspectClassName="aspect-[16/10] w-full"
					/>
				) : (
					<Link
						href={detailHref}
						className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 rounded-xl border border-border bg-background text-metadata">
						<ImageOff className="size-8" aria-hidden="true" />
						<span className="text-xs font-medium">No cover image</span>
					</Link>
				)}
			</div>

			<div className="flex flex-col justify-between gap-4 lg:col-span-5">
				<div className="flex flex-col gap-3">
					<div className="flex flex-wrap items-center gap-2">
						<span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
							<Sparkles className="size-3" aria-hidden="true" />
							Featured Story
						</span>
						{post.category && (
							<Link
								href={`/blog?category=${post.category}`}
								className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground hover:bg-secondary/80">
								{CATEGORY_LABELS[post.category]}
							</Link>
						)}
						<span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
							<Clock className="size-3.5" aria-hidden="true" />
							{readMinutes} min read
						</span>
					</div>

					<Link
						href={detailHref}
						className="focus-visible:outline-none focus-visible:underline">
						<h2 className="line-clamp-2 text-2xl font-bold leading-tight text-foreground transition-colors hover:text-primary">
							{post.title}
						</h2>
					</Link>

					{summary && (
						<p className="line-clamp-4 text-sm leading-relaxed text-muted-foreground">
							{summary}
						</p>
					)}
				</div>

				<footer className="flex items-center justify-between gap-3 border-t border-border/70 pt-3">
					<div className="flex min-w-0 items-center gap-2.5">
						<UserAvatar user={post.author} />
						<span className="truncate text-sm font-semibold text-foreground">
							{post.author.name}
						</span>
					</div>

					<Link
						href={detailHref}
						className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary hover:underline">
						Read story
						<ArrowRight className="size-3.5" aria-hidden="true" />
					</Link>
				</footer>
			</div>
		</article>
	);
}

function BlogResults({ posts, excludeId }: { posts: BlogPost[]; excludeId?: string }) {
	const visiblePosts = excludeId ? posts.filter((post) => post.id !== excludeId) : posts;

	if (visiblePosts.length < 1) {
		return (
			<SearchNotFound
				isError={false}
				message="No articles found"
				description="No blog posts matched your search. Try exploring other keywords or categories."
			/>
		);
	}

	return (
		<ResponsiveGrid minItemWidth="22rem">
			{visiblePosts.map((post) => (
				<BlogCard key={post.id} post={post} />
			))}
		</ResponsiveGrid>
	);
}
