import { ClearFiltersButton } from "@/components/filters/clear-filters-button";
import { type CategoryStripItem, UrlCategoryStrip } from "@/components/filters/url-category-strip";
import { UrlSearchInput } from "@/components/filters/url-search-input";

export interface DashboardFilterGroup {
	paramName: string;
	allLabel?: string;
	items: readonly CategoryStripItem[];
}

export interface DashboardFilterBarProps {
	searchPlaceholder?: string;
	filterGroups?: readonly DashboardFilterGroup[];
	clearParamNames?: readonly string[];
}

export function DashboardFilterBar({
	searchPlaceholder,
	filterGroups = [],
	clearParamNames = [],
}: DashboardFilterBarProps) {
	if (!searchPlaceholder && filterGroups.length === 0) {
		return null;
	}

	return (
		<div className="flex flex-col gap-3 rounded-xl border border-border bg-card/60 p-3.5">
			<div className="flex flex-wrap items-center gap-3">
				{searchPlaceholder && (
					<div className="min-w-[14rem] flex-1">
						<UrlSearchInput placeholder={searchPlaceholder} />
					</div>
				)}
				{clearParamNames.length > 0 && <ClearFiltersButton filterKeys={clearParamNames} />}
			</div>

			{filterGroups.length > 0 && (
				<div className="flex flex-wrap items-center gap-3">
					{filterGroups.map((group) => (
						<UrlCategoryStrip
							key={group.paramName}
							paramName={group.paramName}
							allLabel={group.allLabel}
							items={group.items}
						/>
					))}
				</div>
			)}
		</div>
	);
}
