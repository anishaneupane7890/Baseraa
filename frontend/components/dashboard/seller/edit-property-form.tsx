"use client";

import { useEdenForm } from "@api/hooks/use-eden-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { zPropertyUpdateBody } from "@models";
import { AlertCircle, Loader2, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import * as z from "zod";

import { ImagePicker } from "@/components/inputs/image/image-picker";
import NumberInput from "@/components/inputs/keyboard-inputs/number-input";
import TextInput from "@/components/inputs/keyboard-inputs/text-input";
import { LocationInput } from "@/components/inputs/location-input";
import { RHFSelect } from "@/components/inputs/select-input/rhf-select";
import { TextAreaInput } from "@/components/inputs/text-area-input";
import { VideoPicker } from "@/components/inputs/video-picker";
import { Button } from "@/components/ui/button";
import { SellerService } from "@/lib/services/seller-service";
import { cn } from "@/lib/utils";

const zEditPropertyFormSchema = zPropertyUpdateBody.extend({
	photos: zPropertyUpdateBody.shape.photos.or(z.array(z.file()).max(0)),
});

type EditPropertyFormInput = z.input<typeof zEditPropertyFormSchema>;
type EditPropertyFormOutput = z.output<typeof zEditPropertyFormSchema>;

const CATEGORY_SELECT_MAP = {
	Home: "home",
	Land: "land",
	Apartment: "apartment",
} as const;

const AREA_UNIT_SELECT_MAP = {
	Kattha: "kattha",
	Meter: "meter",
	Acre: "acre",
	"Sq. Ft.": "sq_ft",
	"Sq. M.": "sq_m",
	Ropani: "ropani",
	Aana: "aana",
	Dhur: "dhur",
} as const;

export interface EditPropertyFormProps {
	property: PropertyDetails;
	className?: string;
}

export function EditPropertyForm({ property, className }: EditPropertyFormProps) {
	const router = useRouter();

	const form = useForm<EditPropertyFormInput, unknown, EditPropertyFormOutput>({
		resolver: zodResolver(zEditPropertyFormSchema),
		defaultValues: {
			title: property.title,
			description: property.description,
			category: property.category,
			currencyCode: property.currencyCode,
			price: property.price,
			bookingFeeAmount: property.bookingFeeAmount,
			bedrooms: property.bedrooms ?? null,
			bathrooms: property.bathrooms ?? null,
			parkingSpaces: property.parkingSpaces ?? null,
			builtAreaSqft: property.builtAreaSqft ?? null,
			plotAreaValue: property.plotAreaValue ?? null,
			plotAreaUnit: property.plotAreaUnit ?? null,
			plotAreaSqft: property.plotAreaSqft ?? null,
			addressLine: property.addressLine,
			locality: property.locality,
			city: property.city,
			region: property.region ?? null,
			postalCode: property.postalCode ?? null,
			location: property.location,
			photos: [],
			video: null,
		},
	});

	const { execute, isPending, serverError } = useEdenForm({
		form,
		onSubmit: async (data) => {
			return await SellerService.updateProperty(property.id, {
				...data,
				currencyCode: data.currencyCode ?? "NPR",
				photos: data.photos && data.photos.length > 0 ? data.photos : undefined,
				video: data.video ?? undefined,
			});
		},
		onSuccess: () => {
			toast.success("Property updated successfully");
			router.push(`/properties/${property.id}`);
			router.refresh();
		},
	});

	const rootErrorMessage = serverError ?? form.formState.errors.root?.message;

	return (
		<FormProvider {...form}>
			<form onSubmit={execute} noValidate className={cn("flex flex-col gap-6", className)}>
				{rootErrorMessage && (
					<div
						role="alert"
						className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm font-medium text-destructive">
						<AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
						<span>{rootErrorMessage}</span>
					</div>
				)}

				<section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
					<h2 className="text-base font-semibold text-foreground">Basic Information</h2>

					<TextInput
						name="title"
						control={form.control}
						label="Property Title"
						placeholder="e.g., Modern 3BHK House in Budhanilkantha"
						disabled={isPending}
					/>

					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<RHFSelect
							name="category"
							control={form.control}
							label="Property Category"
							placeholder="Select category"
							selectMap={CATEGORY_SELECT_MAP}
							disabled={isPending}
						/>

						<TextInput
							name="currencyCode"
							control={form.control}
							label="Currency Code"
							placeholder="NPR"
							disabled={isPending}
						/>
					</div>

					<TextAreaInput
						name="description"
						control={form.control}
						label="Description"
						rows={4}
						placeholder="Describe key features, access road, neighborhood, utilities, and legal details..."
						disabled={isPending}
					/>
				</section>

				<section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
					<h2 className="text-base font-semibold text-foreground">
						Pricing & Specifications
					</h2>

					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<NumberInput
							name="price"
							control={form.control}
							label="Asking Price"
							placeholder="e.g., 25000000"
							disabled={isPending}
						/>

						<NumberInput
							name="bookingFeeAmount"
							control={form.control}
							label="Booking Fee Amount"
							placeholder="e.g., 50000"
							disabled={isPending}
						/>
					</div>

					<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
						<NumberInput
							name="bedrooms"
							control={form.control}
							label="Bedrooms (optional)"
							placeholder="e.g., 3"
							disabled={isPending}
						/>

						<NumberInput
							name="bathrooms"
							control={form.control}
							label="Bathrooms (optional)"
							placeholder="e.g., 2"
							disabled={isPending}
						/>

						<NumberInput
							name="parkingSpaces"
							control={form.control}
							label="Parking Spaces (optional)"
							placeholder="e.g., 1"
							disabled={isPending}
						/>
					</div>

					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
						<NumberInput
							name="builtAreaSqft"
							control={form.control}
							label="Built Area (sq ft)"
							placeholder="e.g., 1800"
							disabled={isPending}
						/>

						<NumberInput
							name="plotAreaValue"
							control={form.control}
							label="Plot Area Value"
							placeholder="e.g., 4"
							disabled={isPending}
						/>

						<RHFSelect
							name="plotAreaUnit"
							control={form.control}
							label="Plot Area Unit"
							placeholder="Select unit"
							selectMap={AREA_UNIT_SELECT_MAP}
							disabled={isPending}
						/>

						<NumberInput
							name="plotAreaSqft"
							control={form.control}
							label="Plot Area (sq ft)"
							placeholder="e.g., 1369"
							disabled={isPending}
						/>
					</div>
				</section>

				<section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
					<h2 className="text-base font-semibold text-foreground">
						Address & Map Location
					</h2>

					<TextInput
						name="addressLine"
						control={form.control}
						label="Street Address"
						placeholder="e.g., Ward 4, Budhanilkantha Road"
						disabled={isPending}
					/>

					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<TextInput
							name="locality"
							control={form.control}
							label="Locality / Neighborhood"
							placeholder="e.g., Budhanilkantha"
							disabled={isPending}
						/>

						<TextInput
							name="city"
							control={form.control}
							label="City"
							placeholder="e.g., Kathmandu"
							disabled={isPending}
						/>
					</div>

					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<TextInput
							name="region"
							control={form.control}
							label="Region / Province (optional)"
							placeholder="e.g., Bagmati"
							disabled={isPending}
						/>

						<TextInput
							name="postalCode"
							control={form.control}
							label="Postal Code (optional)"
							placeholder="e.g., 44600"
							disabled={isPending}
						/>
					</div>

					<LocationInput
						name="location"
						control={form.control}
						label="Pin Exact Property Location"
						description="Click or drag the marker on the map to update coordinates."
					/>
				</section>

				<section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
					<h2 className="text-base font-semibold text-foreground">
						Replace Media (optional)
					</h2>

					<ImagePicker
						name="photos"
						control={form.control}
						label="New Property Photos (leave empty to keep existing)"
						description="If replacing photos, upload 5 to 10 clear photos."
						multiple
						maxFiles={10}
					/>

					<VideoPicker
						name="video"
						control={form.control}
						label="New Property Video Tour (optional)"
						disabled={isPending}
					/>
				</section>

				<div className="flex justify-end">
					<Button type="submit" disabled={isPending} className="cursor-pointer">
						{isPending ? (
							<>
								<Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
								Saving Changes...
							</>
						) : (
							<>
								<Save className="mr-2 size-4" aria-hidden="true" />
								Save Changes
							</>
						)}
					</Button>
				</div>
			</form>
		</FormProvider>
	);
}
