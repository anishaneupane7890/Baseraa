"use client";

import { ExternalLink, RotateCcw, Trash2, Upload, Video } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { type Control, type FieldPath, type FieldValues, useController } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { cn } from "@/lib/utils";

const ALLOWED_VIDEO_MIMES = new Set(["video/mp4", "video/webm", "video/quicktime"]);

export interface VideoPickerProps<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> {
	name: TName;
	control: Control<TFieldValues>;
	label?: string;
	description?: string;
	disabled?: boolean;
	maxSizeMB?: number;
	initialVideoUrl?: string | null;
	isRemovingExisting?: boolean;
	onToggleRemoveExisting?: (remove: boolean) => void;
	className?: string;
}

export function VideoPicker<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({
	name,
	control,
	label = "Video Tour",
	description,
	disabled = false,
	maxSizeMB = 100,
	initialVideoUrl,
	isRemovingExisting = false,
	onToggleRemoveExisting,
	className,
}: VideoPickerProps<TFieldValues, TName>) {
	const id = React.useId();
	const inputRef = React.useRef<HTMLInputElement>(null);
	const { field, fieldState } = useController({ name, control });

	const rawValue: unknown = field.value;
	const selectedFile = rawValue instanceof File ? rawValue : null;
	const trimmedInitialUrl = initialVideoUrl?.trim() || null;

	const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;

		if (file.size === 0) {
			toast.error("Selected video file is empty.");
			return;
		}

		if (file.size > maxSizeMB * 1024 * 1024) {
			toast.error(`Video must be smaller than ${maxSizeMB}MB.`);
			return;
		}

		if (file.type && !ALLOWED_VIDEO_MIMES.has(file.type)) {
			toast.error("Only MP4, WebM, and QuickTime (MOV) videos are supported.");
			return;
		}

		onToggleRemoveExisting?.(false);
		field.onChange(file);
	};

	return (
		<Field data-invalid={fieldState.invalid} className={className}>
			{label && <FieldLabel htmlFor={id}>{label}</FieldLabel>}

			<input
				ref={inputRef}
				id={id}
				type="file"
				accept="video/mp4,video/webm,video/quicktime"
				disabled={disabled}
				onChange={handleFileChange}
				className="sr-only"
			/>

			{trimmedInitialUrl && !selectedFile && (
				<div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 px-4 py-3">
					<div className="flex items-center gap-2.5">
						<Video className="size-4 text-primary" aria-hidden="true" />
						<div className="flex flex-col">
							<span className="text-sm font-medium text-foreground">
								{isRemovingExisting
									? "Current video marked for removal"
									: "Current Property Video Tour"}
							</span>
							<Link
								href={trimmedInitialUrl}
								target="_blank"
								rel="noopener noreferrer"
								className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
								<span>Preview current video</span>
								<ExternalLink className="size-3" aria-hidden="true" />
							</Link>
						</div>
					</div>

					{onToggleRemoveExisting && (
						<Button
							type="button"
							variant={isRemovingExisting ? "outline" : "destructive"}
							size="sm"
							disabled={disabled}
							onClick={() => onToggleRemoveExisting(!isRemovingExisting)}
							className="cursor-pointer">
							{isRemovingExisting ? (
								<>
									<RotateCcw className="mr-1.5 size-3.5" aria-hidden="true" />
									Keep Video
								</>
							) : (
								<>
									<Trash2 className="mr-1.5 size-3.5" aria-hidden="true" />
									Remove Video
								</>
							)}
						</Button>
					)}
				</div>
			)}

			{selectedFile ? (
				<div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5">
					<div className="flex min-w-0 items-center gap-2.5">
						<Video className="size-4 shrink-0 text-primary" aria-hidden="true" />
						<div className="min-w-0">
							<p className="truncate text-sm font-medium text-foreground">
								{selectedFile.name}
							</p>
							<p className="font-mono text-xs text-muted-foreground">
								{(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
							</p>
						</div>
					</div>
					<button
						type="button"
						disabled={disabled}
						onClick={() => field.onChange(null)}
						aria-label="Remove video"
						className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md p-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50">
						<Trash2 className="size-4" aria-hidden="true" />
					</button>
				</div>
			) : (
				<button
					type="button"
					disabled={disabled}
					onClick={() => inputRef.current?.click()}
					className={cn(
						"flex w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border bg-card/50 px-4 py-6 text-center transition-colors hover:border-primary/50 hover:bg-secondary/40 disabled:cursor-not-allowed disabled:opacity-50",
						fieldState.invalid && "border-destructive",
					)}>
					<Upload className="size-5 text-muted-foreground" aria-hidden="true" />
					<span className="text-sm font-medium text-foreground">
						{trimmedInitialUrl
							? "Click to replace the property video"
							: "Click to upload a property video"}
					</span>
					<span className="text-xs text-muted-foreground">
						MP4, WebM, or MOV up to {maxSizeMB}MB (optional)
					</span>
				</button>
			)}

			{description && <FieldDescription>{description}</FieldDescription>}
			{fieldState.invalid && <FieldError errors={[fieldState.error]} />}
		</Field>
	);
}

export default VideoPicker;
