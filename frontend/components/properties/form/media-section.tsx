"use client";

import { type Control, useWatch } from "react-hook-form";

import { ImagePicker, ImageUpdatePicker } from "@/components/inputs/image/image-picker";
import { VideoPicker } from "@/components/inputs/video-picker";
import { getImageUrl } from "@/lib/image/get-image-url";

import type { PropertyFormValues } from "./property-form-schema";

export interface MediaSectionProps {
	control: Control<PropertyFormValues>;
	disabled: boolean;
	initialProperty?: PropertyDetails;
	onToggleRemoveVideo: (remove: boolean) => void;
}

export function MediaSection({
	control,
	disabled,
	initialProperty,
	onToggleRemoveVideo,
}: MediaSectionProps) {
	const isEdit = Boolean(initialProperty);
	const photoUpdate = useWatch({ control, name: "photoUpdate" });
	const removeVideo = useWatch({ control, name: "removeVideo" });

	const existingPhotos = initialProperty?.photos ?? [];
	const currentTotalPhotos =
		Math.max(0, existingPhotos.length - (photoUpdate?.removedKeys.length ?? 0)) +
		(photoUpdate?.newImages.length ?? 0);

	const existingVideoUrl = initialProperty?.video?.trim()
		? getImageUrl(initialProperty.video, "")
		: null;

	return (
		<section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<h2 className="text-base font-semibold text-foreground">Photos & Video</h2>
				{isEdit && (
					<span className="font-mono text-xs text-muted-foreground">
						{currentTotalPhotos} / 10 photos (minimum 5 required)
					</span>
				)}
			</div>

			{isEdit ? (
				<ImageUpdatePicker
					name="photoUpdate"
					control={control}
					existingKeys={existingPhotos}
					label="Property Photos"
					description="Remove individual photos or upload new ones. Keep between 5 and 10 photos total."
					multiple
					maxFiles={10}
				/>
			) : (
				<ImagePicker
					name="photos"
					control={control}
					label="Property Photos (minimum 5)"
					description="Upload at least 5 clear photos of the property (up to 10 images)."
					multiple
					maxFiles={10}
				/>
			)}

			<VideoPicker
				name="video"
				control={control}
				label={isEdit ? "Property Video Tour (optional)" : "Property Video Tour (optional)"}
				initialVideoUrl={isEdit ? existingVideoUrl : null}
				isRemovingExisting={removeVideo}
				onToggleRemoveExisting={isEdit ? onToggleRemoveVideo : undefined}
				disabled={disabled}
			/>
		</section>
	);
}
