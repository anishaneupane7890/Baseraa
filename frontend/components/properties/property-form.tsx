"use client";

import { useEdenForm } from "@api/hooks/use-eden-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Building2, Loader2, Save } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";

import { AddressLocationSection } from "@/components/properties/form/address-location-section";
import { BasicInfoSection } from "@/components/properties/form/basic-info-section";
import { MediaSection } from "@/components/properties/form/media-section";
import { PricingSpecsSection } from "@/components/properties/form/pricing-specs-section";
import {
	buildEditPropertyFormSchema,
	getPropertyFormDefaults,
	type PropertyFormValues,
	zCreatePropertyForm,
} from "@/components/properties/form/property-form-schema";
import { Button } from "@/components/ui/button";
import { PropertiesService } from "@/lib/services/property-service";
import { SellerService } from "@/lib/services/seller-service";
import { cn } from "@/lib/utils";

export interface PropertyFormProps {
	initialProperty?: PropertyDetails;
	className?: string;
}

export function PropertyForm({ initialProperty, className }: PropertyFormProps) {
	const router = useRouter();
	const isEdit = Boolean(initialProperty);

	const schema = useMemo(
		() =>
			initialProperty
				? buildEditPropertyFormSchema(initialProperty.photos?.length ?? 0)
				: zCreatePropertyForm,
		[initialProperty],
	);

	const form = useForm<PropertyFormValues>({
		resolver: zodResolver(schema) as never,
		defaultValues: getPropertyFormDefaults(initialProperty),
	});

	const { execute, isPending, serverError } = useEdenForm({
		form,
		onSubmit: async (data) => {
			if (initialProperty) {
				const newPhotos = data.photoUpdate?.newImages ?? [];
				const removedPhotos = data.photoUpdate?.removedKeys ?? [];
				const hasFiles = newPhotos.length > 0 || data.video instanceof File;

				const payload: PropertyUpdateBody = {
					title: data.title,
					description: data.description,
					category: data.category,
					currencyCode: data.currencyCode ?? "NPR",
					price: data.price,
					bookingFeeAmount: data.bookingFeeAmount,
					addressLine: data.addressLine,
					locality: data.locality,
					city: data.city,
					location: data.location,
					...(data.bedrooms != null
						? { bedrooms: data.bedrooms }
						: !hasFiles
							? { bedrooms: null }
							: {}),
					...(data.bathrooms != null
						? { bathrooms: data.bathrooms }
						: !hasFiles
							? { bathrooms: null }
							: {}),
					...(data.parkingSpaces != null
						? { parkingSpaces: data.parkingSpaces }
						: !hasFiles
							? { parkingSpaces: null }
							: {}),
					...(data.builtAreaSqft != null
						? { builtAreaSqft: data.builtAreaSqft }
						: !hasFiles
							? { builtAreaSqft: null }
							: {}),
					...(data.plotAreaValue != null
						? { plotAreaValue: data.plotAreaValue }
						: !hasFiles
							? { plotAreaValue: null }
							: {}),
					...(data.plotAreaUnit != null
						? { plotAreaUnit: data.plotAreaUnit }
						: !hasFiles
							? { plotAreaUnit: null }
							: {}),
					...(data.plotAreaSqft != null
						? { plotAreaSqft: data.plotAreaSqft }
						: !hasFiles
							? { plotAreaSqft: null }
							: {}),
					...(data.region != null && data.region !== ""
						? { region: data.region }
						: !hasFiles
							? { region: null }
							: {}),
					...(data.postalCode != null && data.postalCode !== ""
						? { postalCode: data.postalCode }
						: !hasFiles
							? { postalCode: null }
							: {}),
					...(newPhotos.length > 0 ? { photos: newPhotos } : {}),
					...(removedPhotos.length > 0 ? { removedPhotos } : {}),
					...(data.video instanceof File ? { video: data.video } : {}),
					...(!(data.video instanceof File) && data.removeVideo
						? { removeVideo: true }
						: {}),
				};

				return await SellerService.updateProperty(initialProperty.id, payload);
			}

			const createPayload: PropertyInsertBody = {
				title: data.title,
				description: data.description,
				category: data.category,
				currencyCode: data.currencyCode ?? "NPR",
				price: data.price,
				bookingFeeAmount: data.bookingFeeAmount,
				addressLine: data.addressLine,
				locality: data.locality,
				city: data.city,
				location: data.location,
				photos: data.photos,
				...(data.bedrooms != null ? { bedrooms: data.bedrooms } : {}),
				...(data.bathrooms != null ? { bathrooms: data.bathrooms } : {}),
				...(data.parkingSpaces != null ? { parkingSpaces: data.parkingSpaces } : {}),
				...(data.builtAreaSqft != null ? { builtAreaSqft: data.builtAreaSqft } : {}),
				...(data.plotAreaValue != null ? { plotAreaValue: data.plotAreaValue } : {}),
				...(data.plotAreaUnit != null ? { plotAreaUnit: data.plotAreaUnit } : {}),
				...(data.plotAreaSqft != null ? { plotAreaSqft: data.plotAreaSqft } : {}),
				...(data.region != null && data.region !== "" ? { region: data.region } : {}),
				...(data.postalCode != null && data.postalCode !== ""
					? { postalCode: data.postalCode }
					: {}),
				...(data.video instanceof File ? { video: data.video } : {}),
			};

			return await PropertiesService.create(createPayload);
		},
		onSuccess: (result) => {
			if (initialProperty) {
				toast.success("Property updated successfully");
				router.push(`/properties/${initialProperty.id}`);
			} else {
				toast.success("Property listed successfully");
				if (result && typeof result === "object" && "id" in result) {
					router.push(`/properties/${result.id}`);
				}
			}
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

				<BasicInfoSection control={form.control} disabled={isPending} />

				<PricingSpecsSection control={form.control} disabled={isPending} />

				<AddressLocationSection
					control={form.control}
					disabled={isPending}
					isEdit={isEdit}
				/>

				<MediaSection
					control={form.control}
					disabled={isPending}
					initialProperty={initialProperty}
					onToggleRemoveVideo={(remove) => form.setValue("removeVideo", remove)}
				/>

				<div className="flex flex-wrap items-center justify-end gap-3">
					{isEdit && (
						<Link
							href="/dashboard/seller"
							className="inline-flex h-10 items-center rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted">
							Cancel
						</Link>
					)}

					<Button type="submit" disabled={isPending} className="cursor-pointer">
						{isPending ? (
							<>
								<Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
								{isEdit ? "Saving Changes..." : "Publishing Listing..."}
							</>
						) : isEdit ? (
							<>
								<Save className="mr-2 size-4" aria-hidden="true" />
								Save Changes
							</>
						) : (
							<>
								<Building2 className="mr-2 size-4" aria-hidden="true" />
								List Property
							</>
						)}
					</Button>
				</div>
			</form>
		</FormProvider>
	);
}

export default PropertyForm;
