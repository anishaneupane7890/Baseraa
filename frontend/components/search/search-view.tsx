import { Suspense } from "react";

import { type SearchBarProps, SearchBar } from "./search-bar";
import { SearchPagination } from "./search-pagination";
import { buildSearchHref, getExtraFilterKeys } from "./search-url";

export interface SearchViewProps extends SearchBarProps {
	children: React.ReactNode;
	pagination?: PaginationMeta;
	limitPresets?: readonly number[];
	fallback?: React.ReactNode;
}

function DefaultFallback() {
	return (
		<div
			role="status"
			aria-label="Loading search results"
			className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{Array.from({ length: 6 }).map((_, i) => (
				<div
					key={i}
					className="h-36 animate-pulse rounded-xl border border-border/40 bg-muted/50"
				/>
			))}
		</div>
	);
}

export default function SearchView({
	basePath,
	children,
	pagination,
	limitPresets,
	fallback,
	...searchBarProps
}: SearchViewProps) {
	const extraFilterKeys = getExtraFilterKeys(searchBarProps.extraFilters);
	const suspenseKey = buildSearchHref(
		"",
		searchBarProps.currentFilters,
		{},
		searchBarProps.defaults,
		extraFilterKeys,
	);

	return (
		<section className="flex w-full flex-col gap-6">
			<SearchBar basePath={basePath} {...searchBarProps} />

			<div aria-label="Search results" className="min-h-[240px]">
				<Suspense key={suspenseKey} fallback={fallback ?? <DefaultFallback />}>
					{children}
				</Suspense>
			</div>

			{pagination && (
				<SearchPagination
					meta={pagination}
					basePath={basePath}
					currentFilters={searchBarProps.currentFilters}
					defaults={searchBarProps.defaults}
					extraFilterKeys={extraFilterKeys}
					limitPresets={limitPresets}
				/>
			)}
		</section>
	);
}
