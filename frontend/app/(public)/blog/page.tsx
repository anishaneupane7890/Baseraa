import type { SearchFilterProps } from "@utils/url-helper";
import type { Metadata } from "next";

import { BlogCard } from "@/components/blog/blog-card";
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

export default async function BlogPage({ searchParams }: SearchFilterProps) {
	const filters = await normalizeBlogPostSearchFilters(searchParams);
	const data = await searchBlogPosts(filters);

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
				<BlogResults filters={filters} />
			</SearchView>
		</div>
	);
}

async function BlogResults({ filters }: { filters: BlogPostSearchFilter }) {
	const data = await searchBlogPosts(filters);

	if (data.data.length < 1) {
		return (
			<SearchNotFound
				isError={false}
				message="No articles found"
				description="No blog posts matched your search. Try exploring other keywords or check back soon."
			/>
		);
	}

	return (
		<ResponsiveGrid minItemWidth="22rem">
			{data.data.map((post) => (
				<BlogCard key={post.id} post={post} />
			))}
		</ResponsiveGrid>
	);
}
