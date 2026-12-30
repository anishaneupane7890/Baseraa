import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import { FilterControls } from "./filter-controls";
import { SearchInput } from "./search-input";
import {
	type CategoryFilterConfig,
	type ExtraFilterValue,
	type FilterDefaults,
	type NumericRangeFilterConfig,
	type SearchExtraFilterConfig,
	buildSearchHref,
	extractExtraFilterValues,
	formatRangeChipLabel,
	getExtraFilterKeys,
	toFilterString,
} from "./search-url";

export interface SearchBarProps {
	basePath: string;
	currentFilters: BaseSearchFilter;
	searchFieldOptions?: readonly string[];
	orderByOptions?: readonly string[];
	defaults?: FilterDefaults;
	extraFilters?: readonly SearchExtraFilterConfig[];
	title?: string;
	subtitle?: string;
	searchPlaceholder?: string;
}

interface ActiveChip {
	key: string;
	label: string;
	href: string;
}

function toLabel(value: string): string {
	return value
		.replace(/_/g, " ")
		.replace(/([a-z])([A-Z])/g, "$1 $2")
		.replace(/^./, (char) => char.toUpperCase());
}

function toSelectMap(options: readonly string[]): Record<string, string> {
	const map: Record<string, string> = {};
	for (const value of options) {
		map[toLabel(value)] = value;
	}
	return map;
}

function toFiniteNumber(value: ExtraFilterValue): number | undefined {
	if (typeof value === "number" && Number.isFinite(value)) return value;
	if (typeof value === "string" && value.trim() !== "") {
		const parsed = Number(value);
		if (Number.isFinite(parsed)) return parsed;
	}
	return undefined;
}

export function SearchBar({
	basePath,
	currentFilters,
	searchFieldOptions = [],
	orderByOptions = [],
	defaults,
	extraFilters = [],
	title,
	subtitle,
	searchPlaceholder = "Search...",
}: SearchBarProps) {
	const resolvedDefaults: FilterDefaults = {
		searchField: defaults?.searchField ?? searchFieldOptions[0],
		SortField: defaults?.SortField ?? orderByOptions[0],
		orderByDirection: defaults?.orderByDirection ?? "ascending",
		limit: defaults?.limit,
	};

	const categoryFilters: CategoryFilterConfig[] = [];
	const numericRangeFilters: NumericRangeFilterConfig[] = [];
	for (const filter of extraFilters) {
		if (filter.kind === "category") {
			categoryFilters.push(filter);
		} else {
			numericRangeFilters.push(filter);
		}
	}

	const extraFilterKeys = getExtraFilterKeys(extraFilters);
	const extraValues = extractExtraFilterValues(currentFilters, extraFilterKeys);

	const currentSearchField = toFilterString(currentFilters.searchField);
	const defaultSearchField = toFilterString(resolvedDefaults.searchField);
	const currentSortField = toFilterString(currentFilters.SortField);
	const defaultSortField = toFilterString(resolvedDefaults.SortField);

	const hasCustomSearchField = Boolean(
		currentSearchField && currentSearchField !== defaultSearchField,
	);
	const hasCustomSortField = Boolean(currentSortField && currentSortField !== defaultSortField);
	const hasCustomDirection = Boolean(
		currentFilters.orderByDirection &&
		currentFilters.orderByDirection !== resolvedDefaults.orderByDirection,
	);

	let activeNumericRangeCount = 0;
	for (const filter of numericRangeFilters) {
		const minVal = toFiniteNumber(extraValues[filter.minKey]);
		const maxVal = toFiniteNumber(extraValues[filter.maxKey]);
		if (minVal !== undefined || maxVal !== undefined) {
			activeNumericRangeCount += 1;
		}
	}

	const popoverActiveCount =
		Number(hasCustomSearchField) +
		Number(hasCustomSortField) +
		Number(hasCustomDirection) +
		activeNumericRangeCount;

	// Build 0-JS removable active filter chips
	const activeChips: ActiveChip[] = [];

	if (currentFilters.searchQuery?.trim()) {
		activeChips.push({
			key: "searchQuery",
			label: `Search: "${currentFilters.searchQuery.trim()}"`,
			href: buildSearchHref(
				basePath,
				currentFilters,
				{ searchQuery: undefined, page: 1 },
				resolvedDefaults,
				extraFilterKeys,
			),
		});
	}

	for (const filter of categoryFilters) {
		const activeVal = toFilterString(extraValues[filter.paramKey]);
		if (!activeVal) continue;
		const matchedOption = filter.options.find((opt) => opt.value === activeVal);
		activeChips.push({
			key: filter.paramKey,
			label: `${filter.label}: ${matchedOption?.label ?? toLabel(activeVal)}`,
			href: buildSearchHref(
				basePath,
				currentFilters,
				{ [filter.paramKey]: undefined, page: 1 },
				resolvedDefaults,
				extraFilterKeys,
			),
		});
	}

	for (const filter of numericRangeFilters) {
		const minVal = toFiniteNumber(extraValues[filter.minKey]);
		const maxVal = toFiniteNumber(extraValues[filter.maxKey]);
		if (minVal === undefined && maxVal === undefined) continue;

		activeChips.push({
			key: `${filter.minKey}-${filter.maxKey}`,
			label: `${filter.label}: ${formatRangeChipLabel(minVal, maxVal, filter.unit)}`,
			href: buildSearchHref(
				basePath,
				currentFilters,
				{ [filter.minKey]: undefined, [filter.maxKey]: undefined, page: 1 },
				resolvedDefaults,
				extraFilterKeys,
			),
		});
	}

	if (hasCustomSearchField) {
		activeChips.push({
			key: "searchField",
			label: `In: ${toLabel(currentSearchField)}`,
			href: buildSearchHref(
				basePath,
				currentFilters,
				{ searchField: undefined, page: 1 },
				resolvedDefaults,
				extraFilterKeys,
			),
		});
	}

	if (hasCustomSortField || hasCustomDirection) {
		const sortLabel = toLabel(currentSortField || defaultSortField || "created_at");
		const dirLabel =
			(currentFilters.orderByDirection ?? resolvedDefaults.orderByDirection) === "ascending"
				? "Asc"
				: "Desc";
		activeChips.push({
			key: "sort",
			label: `Sort: ${sortLabel} (${dirLabel})`,
			href: buildSearchHref(
				basePath,
				currentFilters,
				{ SortField: undefined, orderByDirection: undefined, page: 1 },
				resolvedDefaults,
				extraFilterKeys,
			),
		});
	}

	const preservedParams: Record<string, EnumValue | ExtraFilterValue> = {
		searchField: currentFilters.searchField,
		SortField: currentFilters.SortField,
		orderByDirection: currentFilters.orderByDirection,
		limit: String(currentFilters.limit),
		...extraValues,
	};

	return (
		<search className="flex w-full flex-col gap-3 rounded-2xl border border-border/80 bg-card/95 p-3.5 shadow-(--shadow-card) sm:p-4">
			{/* Row 1: Search Input + Filters Popover Trigger */}
			<div className="flex w-full items-center gap-2.5">
				{(title || subtitle) && (
					<div className="mr-3 hidden md:block">
						{title && (
							<h2 className="font-display text-lg font-bold tracking-tight text-foreground">
								{title}
							</h2>
						)}
						{subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
					</div>
				)}

				<SearchInput
					initialQuery={currentFilters.searchQuery}
					placeholder={searchPlaceholder}
					preservedParams={preservedParams}
				/>

				<details className="search-popover group relative">
					<summary
						aria-label="Filter and sort options"
						className={cn(
							"inline-flex h-10 cursor-pointer list-none items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition-colors [&::-webkit-details-marker]:hidden group-open:before:fixed group-open:before:inset-0 group-open:before:z-40 group-open:before:content-['']",
							popoverActiveCount > 0
								? "border-primary/50 bg-secondary/70 text-foreground hover:bg-secondary"
								: "border-border/80 bg-background/80 text-foreground hover:bg-accent hover:text-accent-foreground",
						)}>
						<SlidersHorizontal className="size-4 text-muted-foreground" />
						<span className="hidden sm:inline">Filters</span>
						{popoverActiveCount > 0 && (
							<Badge
								variant="default"
								className="flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold leading-none">
								{popoverActiveCount}
							</Badge>
						)}
						<ChevronDown
							aria-hidden="true"
							className="size-3.5 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
						/>
					</summary>

					<div className="search-popover-panel absolute right-0 top-full z-50 mt-2 w-[min(23rem,calc(100vw-2rem))] rounded-xl border border-border/80 bg-popover p-4 text-popover-foreground shadow-xl">
						<FilterControls
							currentFilters={currentFilters}
							defaults={resolvedDefaults}
							searchFieldMap={toSelectMap(searchFieldOptions)}
							orderByMap={toSelectMap(orderByOptions)}
							hasActiveFilters={activeChips.length > 0}
							numericRangeFilters={numericRangeFilters}
							extraValues={extraValues}
							extraFilterKeys={extraFilterKeys}
						/>
					</div>
				</details>
			</div>

			{/* Row 2: 0-JS Category Filter Pills */}
			{categoryFilters.map((filter) => {
				const activeValue = toFilterString(extraValues[filter.paramKey]);
				return (
					<nav
						key={filter.paramKey}
						aria-label={`${filter.label} filters`}
						className="no-scrollbar flex items-center gap-2 overflow-x-auto pt-0.5">
						<Link
							href={buildSearchHref(
								basePath,
								currentFilters,
								{ [filter.paramKey]: undefined, page: 1 },
								resolvedDefaults,
								extraFilterKeys,
							)}
							prefetch={false}
							scroll={false}
							aria-current={!activeValue ? "page" : undefined}
							className={cn(
								"inline-flex shrink-0 items-center rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
								!activeValue
									? "border-primary bg-primary text-primary-foreground shadow-xs"
									: "border-border/80 bg-background text-muted-foreground hover:border-primary/40 hover:bg-secondary/60 hover:text-foreground",
							)}>
							{filter.allLabel ?? "All"}
						</Link>

						{filter.options.map((option) => {
							const isActive = activeValue === option.value;
							return (
								<Link
									key={option.value}
									href={buildSearchHref(
										basePath,
										currentFilters,
										{ [filter.paramKey]: option.value, page: 1 },
										resolvedDefaults,
										extraFilterKeys,
									)}
									prefetch={false}
									scroll={false}
									aria-current={isActive ? "page" : undefined}
									className={cn(
										"inline-flex shrink-0 items-center rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
										isActive
											? "border-primary bg-primary text-primary-foreground shadow-xs"
											: "border-border/80 bg-background text-muted-foreground hover:border-primary/40 hover:bg-secondary/60 hover:text-foreground",
									)}>
									{option.label}
								</Link>
							);
						})}
					</nav>
				);
			})}

			{/* Row 3: 0-JS Active Filter Chips */}
			{activeChips.length > 0 && (
				<div
					aria-label="Active filters"
					className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-2.5">
					<span className="text-xs font-medium text-muted-foreground">Active:</span>

					{activeChips.map((chip) => (
						<Link
							key={chip.key}
							href={chip.href}
							prefetch={false}
							scroll={false}
							aria-label={`Remove ${chip.label}`}
							className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-secondary/70 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive">
							<span>{chip.label}</span>
							<X className="size-3" aria-hidden="true" />
						</Link>
					))}

					<Link
						href={basePath}
						prefetch={false}
						scroll={false}
						className="ml-auto text-xs font-semibold text-muted-foreground underline-offset-4 transition-colors hover:text-destructive hover:underline">
						Clear all
					</Link>
				</div>
			)}
		</search>
	);
}
