"use client";

import type { Control } from "react-hook-form";

import TextInput from "@/components/inputs/keyboard-inputs/text-input";
import { LocationInput } from "@/components/inputs/location-input";

import type { PropertyFormValues } from "./property-form-schema";

export interface AddressLocationSectionProps {
	control: Control<PropertyFormValues>;
	disabled: boolean;
	isEdit: boolean;
}

export function AddressLocationSection({ control, disabled, isEdit }: AddressLocationSectionProps) {
	return (
		<section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
			<h2 className="text-base font-semibold text-foreground">Address & Map Location</h2>

			<TextInput
				name="addressLine"
				control={control}
				label="Street Address"
				placeholder="e.g., Ward 4, Budhanilkantha Road"
				disabled={disabled}
			/>

			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<TextInput
					name="locality"
					control={control}
					label="Locality / Neighborhood"
					placeholder="e.g., Budhanilkantha"
					disabled={disabled}
				/>

				<TextInput
					name="city"
					control={control}
					label="City"
					placeholder="e.g., Kathmandu"
					disabled={disabled}
				/>
			</div>

			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<TextInput
					name="region"
					control={control}
					label="Region / Province (optional)"
					placeholder="e.g., Bagmati"
					disabled={disabled}
				/>

				<TextInput
					name="postalCode"
					control={control}
					label="Postal Code (optional)"
					placeholder="e.g., 44600"
					disabled={disabled}
				/>
			</div>

			<LocationInput
				name="location"
				control={control}
				label="Pin Exact Property Location"
				description={
					isEdit
						? "Click or drag the marker on the map to update coordinates."
						: "Click or drag the marker on the map to set the exact coordinates."
				}
			/>
		</section>
	);
}
