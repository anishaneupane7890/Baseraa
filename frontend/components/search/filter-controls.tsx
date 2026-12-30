"use client";

import { Check, RotateCcw } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";

import { cn } from "@/lib/utils";

import { BaseInput } from "../inputs/keyboard-inputs/base-input";
import { BaseSelect } from "../inputs/select-input/base-select";
import {
	type ExtraFilterValues,
	type FilterDefaults,
	type NumericRangeFilterConfig,
	type NumericRangePreset,
	type SearchFilterUpdates,
	buildNextSearchUrl,
	toFilterString,
} from "./search-url";

const DIRECTION_MAP = {
	Ascending: "ascending",
	Descending: "descending",
} as const;

interface FilterControlsProps {
	currentFilters: BaseSearchFilter;
	defaults: FilterDefaults;
	searchFieldMap: Readonly<Record<string, string>>;
	orderByMap: Readonly<Record<string, string>>;
	hasActiveFilters: boolean;
	numericRangeFilters?: readonly NumericRangeFilterConfig[];
	extraValues?: ExtraFilterValues;
	extraFilterKeys?: readonly string[];
}

function parseNonNegativeNumber(raw: string | undefined): number | undefined {
	if (!raw) return undefined;
	const trimmed = raw.trim();
	if (!trimmed) return undefined;
	const parsed = Number(trimmed);
	if (!Number.isFinite(parsed) || parsed < 0) return undefined;
	return parsed;
}

function buildInitialDrafts(
	numericRangeFilters: readonly NumericRangeFilterConfig[],
	extraValues: ExtraFilterValues,
): Record<string, string> {
	const drafts: Record<string, string> = {};
	for (const filter of numericRangeFilters) {
		drafts[filter.minKey] = toFilterString(extraValues[filter.minKey]);
		drafts[filter.maxKey] = toFilterString(extraValues[filter.maxKey]);
	}
	return drafts;
}

function serializeRangeValues(
	numericRangeFilters: readonly NumericRangeFilterConfig[],
	extraValues: ExtraFilterValues,
): string {
	return numericRangeFilters
		.map(
			(filter) =>
				`${filter.minKey}=${toFilterString(extraValues[filter.minKey])}&${filter.maxKey}=${toFilterString(extraValues[filter.maxKey])}`,
		)
		.join("|");
}

function closePopoverFromElement(element: Element | null) {
	element?.closest("details")?.removeAttribute("open");
}

export function FilterControls({
	currentFilters,
	defaults,
	searchFieldMap,
	orderByMap,
	hasActiveFilters,
	numericRangeFilters = [],
	extraValues = {},
	extraFilterKeys = [],
}: FilterControlsProps) {
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const [isPending, startTransition] = useTransition();

	const externalKey = serializeRangeValues(numericRangeFilters, extraValues);
	const [syncedKey, setSyncedKey] = useState(externalKey);
	const [drafts, setDrafts] = useState<Record<string, string>>(() =>
		buildInitialDrafts(numericRangeFilters, extraValues),
	);

	if (externalKey !== syncedKey) {
		setSyncedKey(externalKey);
		setDrafts(buildInitialDrafts(numericRangeFilters, extraValues));
	}

	const currentQueryString = searchParams.toString();
	const searchFieldCount = Object.keys(searchFieldMap).length;
	const orderByCount = Object.keys(orderByMap).length;

	const applyUpdate = (updates: SearchFilterUpdates) => {
		const nextUrl = buildNextSearchUrl(pathname, currentQueryString, updates, defaults);
		if (!nextUrl) return;

		startTransition(() => {
			router.replace(nextUrl, { scroll: false });
		});
	};

	const handleReset = (event: React.MouseEvent<HTMLButtonElement>) => {
		closePopoverFromElement(event.currentTarget);
		const updates: SearchFilterUpdates = {
			searchQuery: undefined,
			searchField: undefined,
			SortField: undefined,
			orderByDirection: undefined,
		};
		for (const key of extraFilterKeys) {
			updates[key] = undefined;
		}
		applyUpdate(updates);
	};

	const handleRangeSubmit = (
		event: React.FormEvent<HTMLFormElement>,
		filter: NumericRangeFilterConfig,
	) => {
		event.preventDefault();
		let min = parseNonNegativeNumber(drafts[filter.minKey]);
		let max = parseNonNegativeNumber(drafts[filter.maxKey]);

		if (min !== undefined && max !== undefined && min > max) {
			[min, max] = [max, min];
		}

		setDrafts((prev) => ({
			...prev,
			[filter.minKey]: min !== undefined ? String(min) : "",
			[filter.maxKey]: max !== undefined ? String(max) : "",
		}));

		closePopoverFromElement(event.currentTarget);
		applyUpdate({
			[filter.minKey]: min,
			[filter.maxKey]: max,
		});
	};

	const handlePresetClick = (
		event: React.MouseEvent<HTMLButtonElement>,
		filter: NumericRangeFilterConfig,
		preset: NumericRangePreset,
		isActive: boolean,
	) => {
		closePopoverFromElement(event.currentTarget);
		if (isActive) {
			applyUpdate({
				[filter.minKey]: undefined,
				[filter.maxKey]: undefined,
			});
			return;
		}

		applyUpdate({
			[filter.minKey]: preset.min,
			[filter.maxKey]: preset.max,
		});
	};

	const handleRangeClear = (
		event: React.MouseEvent<HTMLButtonElement>,
		filter: NumericRangeFilterConfig,
	) => {
		setDrafts((prev) => ({
			...prev,
			[filter.minKey]: "",
			[filter.maxKey]: "",
		}));
		closePopoverFromElement(event.currentTarget);
		applyUpdate({
			[filter.minKey]: undefined,
			[filter.maxKey]: undefined,
		});
	};

	return (
		<div className="space-y-4">
			<div className="flex items-center justify-between border-b border-border/60 pb-3">
				<h2 className="text-sm font-semibold text-foreground">Filters &amp; Sort</h2>
				{hasActiveFilters && (
					<button
						type="button"
						onClick={handleReset}
						disabled={isPending}
						className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-destructive disabled:opacity-50">
						<RotateCcw className="size-3" />
						Reset all
					</button>
				)}
			</div>

			{numericRangeFilters.map((filter) => {
				const currentMin = parseNonNegativeNumber(
					toFilterString(extraValues[filter.minKey]),
				);
				const currentMax = parseNonNegativeNumber(
					toFilterString(extraValues[filter.maxKey]),
				);
				const hasRangeValue =
					currentMin !== undefined ||
					currentMax !== undefined ||
					Boolean(drafts[filter.minKey]?.trim()) ||
					Boolean(drafts[filter.maxKey]?.trim());

				const unitIcon = filter.unit ? (
					<span className="text-[11px] font-semibold tracking-wide text-muted-foreground">
						{filter.unit}
					</span>
				) : undefined;

				return (
					<div
						key={`${filter.minKey}-${filter.maxKey}`}
						className="space-y-3 border-b border-border/60 pb-4">
						<div className="flex items-center justify-between">
							<span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
								{filter.label} Range
							</span>
							{hasRangeValue && (
								<button
									type="button"
									onClick={(event) => handleRangeClear(event, filter)}
									disabled={isPending}
									className="text-xs font-medium text-muted-foreground transition-colors hover:text-destructive disabled:opacity-50">
									Clear
								</button>
							)}
						</div>

						{filter.presets && filter.presets.length > 0 && (
							<div className="flex flex-wrap gap-1.5">
								{filter.presets.map((preset) => {
									const isActive =
										currentMin === preset.min && currentMax === preset.max;
									return (
										<button
											key={preset.label}
											type="button"
											disabled={isPending}
											aria-pressed={isActive}
											onClick={(event) =>
												handlePresetClick(event, filter, preset, isActive)
											}
											className={cn(
												"inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50",
												isActive
													? "border-primary bg-primary text-primary-foreground shadow-xs"
													: "border-border/80 bg-background text-muted-foreground hover:border-primary/40 hover:bg-secondary/60 hover:text-foreground",
											)}>
											{preset.label}
										</button>
									);
								})}
							</div>
						)}

						<form
							onSubmit={(event) => handleRangeSubmit(event, filter)}
							className="space-y-2.5">
							<div className="grid grid-cols-2 gap-2">
								<BaseInput
									name={filter.minKey}
									type="number"
									inputMode="numeric"
									min={0}
									value={drafts[filter.minKey] ?? ""}
									onValueChange={(value) =>
										setDrafts((prev) => ({
											...prev,
											[filter.minKey]: value,
										}))
									}
									placeholder={filter.minPlaceholder ?? "Min"}
									aria-label={`Minimum ${filter.label}`}
									showClearIcon
									disabled={isPending}
									startIcon={unitIcon}
									className={filter.unit ? "h-9 pl-11 text-xs" : "h-9 text-xs"}
								/>

								<BaseInput
									name={filter.maxKey}
									type="number"
									inputMode="numeric"
									min={0}
									value={drafts[filter.maxKey] ?? ""}
									onValueChange={(value) =>
										setDrafts((prev) => ({
											...prev,
											[filter.maxKey]: value,
										}))
									}
									placeholder={filter.maxPlaceholder ?? "Max"}
									aria-label={`Maximum ${filter.label}`}
									showClearIcon
									disabled={isPending}
									startIcon={unitIcon}
									className={filter.unit ? "h-9 pl-11 text-xs" : "h-9 text-xs"}
								/>
							</div>

							<button
								type="submit"
								disabled={isPending}
								className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50">
								<Check className="size-3.5" aria-hidden="true" />
								Apply {filter.label}
							</button>
						</form>
					</div>
				);
			})}

			<div className="flex flex-col gap-3">
				<span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
					Search &amp; Sort
				</span>

				{searchFieldCount > 1 && (
					<BaseSelect
						name="searchField"
						label="Search in"
						selectMap={searchFieldMap}
						value={toFilterString(currentFilters.searchField ?? defaults.searchField)}
						disabled={isPending}
						showSearchBar={searchFieldCount > 8}
						onValueChange={(searchField) => applyUpdate({ searchField })}
					/>
				)}

				{orderByCount > 0 && (
					<BaseSelect
						name="SortField"
						label="Sort by"
						selectMap={orderByMap}
						value={toFilterString(currentFilters.SortField ?? defaults.SortField)}
						disabled={isPending}
						showSearchBar={orderByCount > 8}
						onValueChange={(SortField) => applyUpdate({ SortField })}
					/>
				)}

				<BaseSelect
					name="orderByDirection"
					label="Direction"
					selectMap={DIRECTION_MAP}
					value={
						currentFilters.orderByDirection ?? defaults.orderByDirection ?? "ascending"
					}
					disabled={isPending}
					onValueChange={(orderByDirection) => applyUpdate({ orderByDirection })}
				/>
			</div>
		</div>
	);
}
