export interface FilterDefaults {
	searchField?: EnumValue;
	SortField?: EnumValue;
	orderByDirection?: NonNullable<BaseSearchFilter["orderByDirection"]>;
	limit?: number;
}

export interface CategoryFilterOption {
	value: string;
	label: string;
}

export interface CategoryFilterConfig {
	kind: "category";
	paramKey: string;
	label: string;
	allLabel?: string;
	options: readonly CategoryFilterOption[];
}

export interface NumericRangePreset {
	label: string;
	min?: number;
	max?: number;
}

export interface NumericRangeFilterConfig {
	kind: "numericRange";
	label: string;
	minKey: string;
	maxKey: string;
	unit?: string;
	minPlaceholder?: string;
	maxPlaceholder?: string;
	presets?: readonly NumericRangePreset[];
}

export type SearchExtraFilterConfig = CategoryFilterConfig | NumericRangeFilterConfig;

export type ExtraFilterValue = string | number | null | undefined;
export type ExtraFilterValues = Readonly<Record<string, ExtraFilterValue>>;
export type SearchFilterUpdates = Partial<BaseSearchFilter> & Record<string, ExtraFilterValue>;

const DEFAULT_LIMIT = 20;

const BASE_FILTER_KEYS = new Set([
	"searchQuery",
	"searchField",
	"SortField",
	"orderByDirection",
	"limit",
	"page",
]);

export function toFilterString(value: EnumValue | number | null | undefined): string {
	return value === null || value === undefined ? "" : String(value);
}

export function getExtraFilterKeys(extraFilters?: readonly SearchExtraFilterConfig[]): string[] {
	if (!extraFilters || extraFilters.length === 0) return [];
	const keys: string[] = [];
	for (const filter of extraFilters) {
		if (filter.kind === "category") {
			keys.push(filter.paramKey);
		} else {
			keys.push(filter.minKey, filter.maxKey);
		}
	}
	return keys;
}

export function extractExtraFilterValues(
	filters: BaseSearchFilter,
	keys: readonly string[],
): Record<string, ExtraFilterValue> {
	const result: Record<string, ExtraFilterValue> = {};
	if (keys.length === 0) return result;

	const record: Record<string, unknown> = { ...filters };
	for (const key of keys) {
		const raw = record[key];
		if (typeof raw === "string" || typeof raw === "number") {
			result[key] = raw;
		} else {
			result[key] = undefined;
		}
	}
	return result;
}

function formatScaled(value: number, divisor: number): string {
	const scaled = value / divisor;
	const fixed = scaled.toFixed(2).replace(/\.?0+$/, "");
	return fixed;
}

export function formatCompactAmount(value: number, unit?: string): string {
	let formatted: string;
	if (value >= 10_000_000) {
		formatted = `${formatScaled(value, 10_000_000)} Cr`;
	} else if (value >= 100_000) {
		formatted = `${formatScaled(value, 100_000)} Lakh`;
	} else {
		formatted = new Intl.NumberFormat("en-NP").format(value);
	}
	return unit ? `${unit} ${formatted}` : formatted;
}

export function formatRangeChipLabel(
	min: number | undefined,
	max: number | undefined,
	unit?: string,
): string {
	if (min !== undefined && max !== undefined) {
		return `${formatCompactAmount(min, unit)} – ${formatCompactAmount(max)}`;
	}
	if (min !== undefined) {
		return `${formatCompactAmount(min, unit)}+`;
	}
	if (max !== undefined) {
		return `Under ${formatCompactAmount(max, unit)}`;
	}
	return "";
}

function setOrDelete(
	params: URLSearchParams,
	key: string,
	value: EnumValue | number | null | undefined,
	defaultValue?: EnumValue,
) {
	const trimmed = toFilterString(value).trim();
	const defaultStr = defaultValue === undefined ? undefined : toFilterString(defaultValue).trim();
	if (!trimmed || trimmed === defaultStr) {
		params.delete(key);
	} else {
		params.set(key, trimmed);
	}
}

/** Server & Link helper: builds a canonical href from `BaseSearchFilter` + optional extra filter keys. */
export function buildSearchHref(
	basePath: string,
	currentFilters: BaseSearchFilter,
	overrides?: SearchFilterUpdates,
	defaults?: FilterDefaults,
	extraFilterKeys?: readonly string[],
): string {
	const mergedSearchQuery =
		overrides && "searchQuery" in overrides
			? overrides.searchQuery
			: currentFilters.searchQuery;
	const mergedSearchField =
		overrides && "searchField" in overrides
			? overrides.searchField
			: currentFilters.searchField;
	const mergedSortField =
		overrides && "SortField" in overrides ? overrides.SortField : currentFilters.SortField;
	const mergedOrderByDirection =
		overrides && "orderByDirection" in overrides
			? overrides.orderByDirection
			: currentFilters.orderByDirection;
	const mergedLimit =
		overrides && "limit" in overrides && typeof overrides.limit === "number"
			? overrides.limit
			: currentFilters.limit;
	const mergedPage =
		overrides && "page" in overrides && typeof overrides.page === "number"
			? overrides.page
			: currentFilters.page;

	const params = new URLSearchParams();

	setOrDelete(params, "searchQuery", mergedSearchQuery);
	setOrDelete(params, "searchField", mergedSearchField, defaults?.searchField);
	setOrDelete(params, "SortField", mergedSortField, defaults?.SortField);
	setOrDelete(params, "orderByDirection", mergedOrderByDirection, defaults?.orderByDirection);

	if (extraFilterKeys && extraFilterKeys.length > 0) {
		const currentExtras = extractExtraFilterValues(currentFilters, extraFilterKeys);
		for (const key of extraFilterKeys) {
			const val = overrides && key in overrides ? overrides[key] : currentExtras[key];
			setOrDelete(params, key, val);
		}
	}

	const defaultLimit = defaults?.limit ?? DEFAULT_LIMIT;
	if (mergedLimit > 0 && mergedLimit !== defaultLimit) {
		params.set("limit", String(mergedLimit));
	}
	if (mergedPage > 1) {
		params.set("page", String(mergedPage));
	}

	const qs = params.toString();
	if (!qs) return basePath || "?";
	return `${basePath}?${qs}`;
}

/** Client helper: patches current URL params and resets pagination. Returns `null` if unchanged. */
export function buildNextSearchUrl(
	pathname: string,
	currentQueryString: string,
	updates: SearchFilterUpdates,
	defaults?: FilterDefaults,
): string | null {
	const params = new URLSearchParams(currentQueryString);
	params.delete("page");

	if ("searchQuery" in updates) {
		setOrDelete(params, "searchQuery", updates.searchQuery);
	}
	if ("searchField" in updates) {
		setOrDelete(params, "searchField", updates.searchField, defaults?.searchField);
	}
	if ("SortField" in updates) {
		setOrDelete(params, "SortField", updates.SortField, defaults?.SortField);
	}
	if ("orderByDirection" in updates) {
		setOrDelete(
			params,
			"orderByDirection",
			updates.orderByDirection,
			defaults?.orderByDirection,
		);
	}
	if ("limit" in updates) {
		const defaultLimit = defaults?.limit ?? DEFAULT_LIMIT;
		if (!updates.limit || updates.limit === defaultLimit) {
			params.delete("limit");
		} else {
			params.set("limit", String(updates.limit));
		}
	}

	for (const [key, val] of Object.entries(updates)) {
		if (BASE_FILTER_KEYS.has(key) || key === "timeRange") continue;
		if (
			typeof val === "string" ||
			typeof val === "number" ||
			val === null ||
			val === undefined
		) {
			setOrDelete(params, key, val);
		}
	}

	const next = params.toString();
	if (next === currentQueryString) return null;
	return next ? `${pathname}?${next}` : pathname;
}
