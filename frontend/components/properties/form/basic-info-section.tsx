"use client";

import type { Control } from "react-hook-form";

import TextInput from "@/components/inputs/keyboard-inputs/text-input";
import { RHFSelect } from "@/components/inputs/select-input/rhf-select";
import { TextAreaInput } from "@/components/inputs/text-area-input";

import { CATEGORY_SELECT_MAP, type PropertyFormValues } from "./property-form-schema";

export interface BasicInfoSectionProps {
	control: Control<PropertyFormValues>;
	disabled: boolean;
}

export function BasicInfoSection({ control, disabled }: BasicInfoSectionProps) {
	return (
		<section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
			<h2 className="text-base font-semibold text-foreground">Basic Information</h2>

			<TextInput
				name="title"
				control={control}
				label="Property Title"
				placeholder="e.g., Modern 3BHK House in Budhanilkantha"
				disabled={disabled}
			/>

			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<RHFSelect
					name="category"
					control={control}
					label="Property Category"
					placeholder="Select category"
					selectMap={CATEGORY_SELECT_MAP}
					disabled={disabled}
				/>

				<TextInput
					name="currencyCode"
					control={control}
					label="Currency Code"
					placeholder="NPR"
					disabled={disabled}
				/>
			</div>

			<TextAreaInput
				name="description"
				control={control}
				label="Description"
				rows={4}
				placeholder="Describe key features, access road, neighborhood, utilities, and legal details..."
				disabled={disabled}
			/>
		</section>
	);
}
