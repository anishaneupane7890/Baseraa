import { ExternalLink } from "lucide-react";
import Link from "next/link";

import { DeletePropertyButton } from "@/components/admin/delete-property-button";
import { AppImage } from "@/components/image/app-image";
import { normalizePropertySearchFilters, searchProperties } from "@/lib/services/property-service";
import { cn } from "@/lib/utils";

const STATUS_TABS = [
	{ label: "All", value: undefined, href: "/admin/properties" },
	{ label: "Available", value: "available", href: "/admin/properties?status=available" },
	{ label: "Booked", value: "booked", href: "/admin/properties?status=booked" },
	{ label: "Sold", value: "sold", href: "/admin/properties?status=sold" },
] as const;

export default async function AdminPropertiesPage({
	searchParams,
}: {
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
	const rawParams = await searchParams;
	const filters = await normalizePropertySearchFilters(rawParams);
	const result = await searchProperties(filters);

	return (
		<div className="space-y-6">
			<div>
				<h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
					Properties
				</h1>
				<p className="mt-1 text-sm text-muted-foreground">
					Audit property listings across Baseraa and remove policy-violating entries.
				</p>
			</div>

			<nav aria-label="Filter properties by status" className="flex flex-wrap gap-2">
				{STATUS_TABS.map((tab) => (
					<Link
						key={tab.label}
						href={tab.href}
						className={cn(
							"rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors",
							filters.status === tab.value
								? "border-primary bg-primary text-primary-foreground"
								: "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground",
						)}>
						{tab.label}
					</Link>
				))}
			</nav>

			{result.data.length === 0 ? (
				<div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
					No properties match this filter.
				</div>
			) : (
				<div className="overflow-x-auto rounded-xl border border-border bg-card shadow-(--shadow-card)">
					<table className="w-full min-w-[760px] border-collapse text-left text-sm">
						<thead>
							<tr className="border-b border-border bg-muted/40 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
								<th className="px-4 py-3">Listing</th>
								<th className="px-4 py-3">Seller</th>
								<th className="px-4 py-3">Price</th>
								<th className="px-4 py-3">Status</th>
								<th className="px-4 py-3 text-right">Actions</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-border">
							{result.data.map((property) => {
								const thumb = property.photos?.[0];
								return (
									<tr
										key={property.id}
										className="transition-colors hover:bg-muted/20">
										<td className="px-4 py-3">
											<div className="flex items-center gap-3">
												{thumb && (
													<div className="relative size-11 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
														<AppImage
															src={thumb}
															alt={property.title}
															fill
															sizePreset="thumbnail"
															className="object-cover"
														/>
													</div>
												)}
												<div className="min-w-0">
													<p className="truncate font-medium text-foreground">
														{property.title}
													</p>
													<p className="text-xs text-muted-foreground">
														{property.locality}, {property.city}
													</p>
												</div>
											</div>
										</td>
										<td className="px-4 py-3 text-muted-foreground">
											{property.seller.name}
										</td>
										<td className="px-4 py-3 font-mono-num text-xs font-semibold text-foreground">
											{property.currencyCode}{" "}
											{property.price.toLocaleString()}
										</td>
										<td className="px-4 py-3">
											<span className="inline-flex rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold capitalize text-secondary-foreground">
												{property.status}
											</span>
										</td>
										<td className="px-4 py-3 text-right">
											<div className="flex items-center justify-end gap-2">
												<Link
													href={`/properties/${property.id}`}
													className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent">
													<span>View</span>
													<ExternalLink
														className="size-3"
														aria-hidden="true"
													/>
												</Link>
												<DeletePropertyButton propertyId={property.id} />
											</div>
										</td>
									</tr>
								);
							})}
						</tbody>
					</table>
				</div>
			)}
		</div>
	);
}
