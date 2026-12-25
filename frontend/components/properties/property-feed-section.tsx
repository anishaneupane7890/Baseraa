import { useId } from "react";

import { PropertyCard } from "@/components/properties/property-card";
import ResponsiveGrid from "@/components/responsive-grid";

const CATEGORY_LABELS: Record<PropertyCategory, string> = {
	home: "Home",
	land: "Land",
	apartment: "Apartment",
};

interface CategoryEntry {
	id: PropertyCategory;
	name: string;
	token: string;
	count: number;
}

interface PropertyCategoryTabsProps {
	properties: readonly Property[];
}

export function PropertyResultTab({ properties }: PropertyCategoryTabsProps) {
	const rawId = useId();
	const scopeId = `prop-tabs-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

	const categoryMap = new Map<PropertyCategory, CategoryEntry>();
	for (const property of properties) {
		const existing = categoryMap.get(property.category);
		if (existing) {
			existing.count += 1;
		} else {
			categoryMap.set(property.category, {
				id: property.category,
				name: CATEGORY_LABELS[property.category],
				token: `c${categoryMap.size}`,
				count: 1,
			});
		}
	}

	const categories = Array.from(categoryMap.values());

	if (categories.length <= 1) {
		return (
			<ResponsiveGrid minItemWidth="24rem">
				{properties.map((property) => (
					<PropertyCard key={property.id} property={property} />
				))}
			</ResponsiveGrid>
		);
	}

	const filterRules = categories
		.map(
			({ token }) =>
				`#${scopeId}:has(#${scopeId}-${token}:checked) [data-cat-item]:not([data-cat="${token}"]){display:none}`,
		)
		.join("\n");

	const categoryTabs = (
		<fieldset className="min-w-0 border-0 p-0">
			<legend className="sr-only">Filter properties by category</legend>

			<div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
				<label
					htmlFor={`${scopeId}-all`}
					className="group inline-flex shrink-0 cursor-pointer select-none items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:bg-secondary/60 hover:text-foreground has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-background">
					<input
						id={`${scopeId}-all`}
						type="radio"
						name={scopeId}
						value="all"
						defaultChecked
						className="sr-only"
					/>
					<span>All</span>
					<span className="rounded-full bg-secondary px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-secondary-foreground group-has-checked:bg-primary-foreground/20 group-has-checked:text-primary-foreground">
						{properties.length}
					</span>
				</label>

				{categories.map((cat) => (
					<label
						key={cat.id}
						htmlFor={`${scopeId}-${cat.token}`}
						className="group inline-flex shrink-0 cursor-pointer select-none items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:bg-secondary/60 hover:text-foreground has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-background">
						<input
							id={`${scopeId}-${cat.token}`}
							type="radio"
							name={scopeId}
							value={cat.token}
							className="sr-only"
						/>
						<span>{cat.name}</span>
						<span className="rounded-full bg-secondary px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-secondary-foreground group-has-checked:bg-primary-foreground/20 group-has-checked:text-primary-foreground">
							{cat.count}
						</span>
					</label>
				))}
			</div>
		</fieldset>
	);

	return (
		<div id={scopeId} className="w-full">
			<style>{filterRules}</style>

			<ResponsiveGrid minItemWidth="24rem" toolbar={categoryTabs}>
				{properties.map((property) => {
					const token = categoryMap.get(property.category)?.token;
					return (
						<div
							key={property.id}
							data-cat-item=""
							data-cat={token}
							className="h-full min-w-0">
							<PropertyCard property={property} />
						</div>
					);
				})}
			</ResponsiveGrid>
		</div>
	);
}
