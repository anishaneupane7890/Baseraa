import { AppImage } from "../image/app-image";
import { InlineGallery } from "../image/inline-image-gallery";

interface BlogGalleryProps {
	images?: readonly string[] | null;
	title?: string;
	className?: string;
	priority?: boolean;
}

export function BlogGallery({ images, title, priority = false, className = "" }: BlogGalleryProps) {
	const validImages = (images ?? []).map((src) => src.trim()).filter(Boolean);
	if (validImages.length === 0) return null;

	if (validImages.length === 1) {
		const first = validImages[0]!;
		return (
			<figure
				className={`relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-border bg-card ${className}`}>
				<AppImage
					src={first}
					alt={title ?? first}
					sizePreset="content"
					priority={priority}
					className="object-cover"
				/>
			</figure>
		);
	}

	return <InlineGallery images={validImages} className={className} />;
}
