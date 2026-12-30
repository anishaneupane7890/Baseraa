"use client";

import type { Control } from "react-hook-form";

import NumberInput from "@/components/inputs/keyboard-inputs/number-input";
import { RHFSelect } from "@/components/inputs/select-input/rhf-select";

import { AREA_UNIT_SELECT_MAP, type PropertyFormValues } from "./property-form-schema";

export interface PricingSpecsSectionProps {
	control: Control<PropertyFormValues>;
	disabled: boolean;
}

export function PricingSpecsSection({ control, disabled }: PricingSpecsSectionProps) {
	return (
		<section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
			<h2 className="text-base font-semibold text-foreground">Pricing & Specifications</h2>

			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<NumberInput
					name="price"
					control={control}
					label="Asking Price"
					placeholder="e.g., 25000000"
					disabled={disabled}
				/>

				<NumberInput
					name="bookingFeeAmount"
					control={control}
					label="Booking Fee Amount"
					placeholder="e.g., 50000"
					disabled={disabled}
				/>
			</div>

			<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
				<NumberInput
					name="bedrooms"
					control={control}
					label="Bedrooms (optional)"
					placeholder="e.g., 3"
					disabled={disabled}
				/>

				<NumberInput
					name="bathrooms"
					control={control}
					label="Bathrooms (optional)"
					placeholder="e.g., 2"
					disabled={disabled}
				/>

				<NumberInput
					name="parkingSpaces"
					control={control}
					label="Parking Spaces (optional)"
					placeholder="e.g., 1"
					disabled={disabled}
				/>
			</div>

			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
				<NumberInput
					name="builtAreaSqft"
					control={control}
					label="Built Area (sq ft)"
					placeholder="e.g., 1800"
					disabled={disabled}
				/>

				<NumberInput
					name="plotAreaValue"
					control={control}
					label="Plot Area Value"
					placeholder="e.g., 4"
					disabled={disabled}
				/>

				<RHFSelect
					name="plotAreaUnit"
					control={control}
					label="Plot Area Unit"
					placeholder="Select unit"
					selectMap={AREA_UNIT_SELECT_MAP}
					disabled={disabled}
				/>

				<NumberInput
					name="plotAreaSqft"
					control={control}
					label="Plot Area (sq ft)"
					placeholder="e.g., 1369"
					disabled={disabled}
				/>
			</div>
		</section>
	);
}
