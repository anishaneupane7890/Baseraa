import { Video } from "lucide-react";

import { getImageUrl } from "@/lib/image/get-image-url";

import { AppImage } from "../image/app-image";
import { InlineGallery } from "../image/inline-image-gallery";

interface PropertyGalleryProps {
	photos?: readonly string[] | null;
	video?: string | null;
	title?: string;
	className?: string;
	priority?: boolean;
}

export function PropertyGallery({
	photos,
	video,
	title,
	priority = false,
	className = "",
}: PropertyGalleryProps) {
	const validPhotos = (photos ?? []).map((src) => src.trim()).filter(Boolean);
	const videoUrl = video?.trim() ? getImageUrl(video, "") : "";

	if (validPhotos.length === 0 && !videoUrl) return null;

	return (
		<div className={`flex flex-col gap-4 ${className}`}>
			{validPhotos.length === 1 && (
				<figure className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-border bg-card">
					<AppImage
						src={validPhotos[0]!}
						alt={title ?? validPhotos[0]!}
						sizePreset="content"
						priority={priority}
						className="object-cover"
					/>
				</figure>
			)}

			{validPhotos.length > 1 && <InlineGallery images={validPhotos} />}

			{videoUrl && (
				<div className="flex flex-col gap-2">
					<h3 className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
						<Video className="size-4 text-primary" aria-hidden="true" />
						Property Video Tour
					</h3>
					<video
						controls
						preload="metadata"
						src={videoUrl}
						className="aspect-video w-full rounded-xl border border-border bg-black">
						<track kind="captions" />
					</video>
				</div>
			)}
		</div>
	);
}
