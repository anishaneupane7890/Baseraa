import { PropertyCard } from "@/components/properties/property-card";
import ResponsiveGrid from "@/components/responsive-grid";

interface PropertyResultTabProps {
	properties: readonly Property[];
}

export function PropertyResultTab({ properties }: PropertyResultTabProps) {
	return (
		<ResponsiveGrid minItemWidth="24rem">
			{properties.map((property) => (
				<PropertyCard key={property.id} property={property} />
			))}
		</ResponsiveGrid>
	);
}
