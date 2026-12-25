import { ArrowRight, Clock, ImageOff } from "lucide-react";
import Link from "next/link";

import { SsrCarousel } from "@/components/carousel/carousel";
import UserAvatar from "@/components/image/avatar";

import BlogLikeButton from "./blog-like-button";

function estimateReadTime(content: string): number {
	const words = content.trim().split(/\s+/).filter(Boolean).length;
	return Math.max(1, Math.ceil(words / 200));
}

export function BlogCard({ post, featured = false }: { post: BlogPost; featured?: boolean }) {
	const validImages = post.images.map((img) => img.trim()).filter(Boolean);
	const detailHref = `/blog/${post.id}`;
	const createdLabel = new Date(post.createdAt).toLocaleDateString();
	const readMinutes = estimateReadTime(post.content);

	if (featured) {
		return (
			<article className="grid grid-cols-1 gap-5 rounded-xl border border-border bg-card p-4 shadow-(--shadow-card) transition-colors hover:border-primary/40 sm:p-6 lg:grid-cols-12">
				<div className="w-full lg:col-span-7">
					{validImages.length > 0 ? (
						<SsrCarousel
							images={validImages}
							alt={post.title}
							href={detailHref}
							sizePreset="hero"
							autoPlay={false}
							aspectClassName="aspect-[16/10] w-full"
						/>
					) : (
						<Link
							href={detailHref}
							className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 rounded-xl border border-border bg-background text-metadata focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
							<ImageOff className="size-8" aria-hidden="true" />
							<span className="text-xs font-medium">No cover image</span>
						</Link>
					)}
				</div>

				<div className="flex flex-col justify-between gap-4 lg:col-span-5">
					<div className="flex flex-col gap-3">
						<div className="flex items-center justify-between gap-2 border-b border-border/70 pb-2.5">
							<div className="flex min-w-0 items-center gap-2.5">
								<UserAvatar user={post.author} />
								<span className="truncate text-sm font-semibold text-foreground">
									{post.author.name}
								</span>
							</div>
							<span className="shrink-0 text-xs text-muted-foreground">
								{createdLabel}
							</span>
						</div>

						<div className="flex flex-wrap items-center gap-2">
							<span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
								Featured
							</span>
							<span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
								<Clock className="size-3.5" aria-hidden="true" />
								{readMinutes} min read
							</span>
						</div>

						<Link
							href={detailHref}
							className="focus-visible:outline-none focus-visible:underline">
							<h2 className="line-clamp-2 text-2xl font-bold leading-tight text-foreground transition-colors hover:text-primary">
								{post.title}
							</h2>
						</Link>

						{post.content && (
							<p className="line-clamp-4 text-sm leading-relaxed text-muted-foreground">
								{post.content}
							</p>
						)}
					</div>

					<footer className="flex items-center justify-between gap-2 border-t border-border/70 pt-3">
						<BlogLikeButton
							id={post.id}
							initialLikes={post.likesCount}
							isLiked={post.isLiked}
						/>

						<Link
							href={detailHref}
							className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
							Read article
							<ArrowRight className="size-3.5" aria-hidden="true" />
						</Link>
					</footer>
				</div>
			</article>
		);
	}

	return (
		<article className="flex h-full flex-col gap-3.5 rounded-xl border border-border bg-card p-4 shadow-(--shadow-card) transition-all duration-200 hover:scale-[1.01] sm:p-5 layout-list:hover:scale-100 layout-list:hover:border-primary/40 layout-list:sm:grid layout-list:sm:grid-cols-[18rem_minmax(0,1fr)] layout-list:md:grid-cols-[20rem_minmax(0,1fr)] layout-list:sm:grid-rows-[auto_1fr] layout-list:sm:gap-x-6 layout-list:sm:gap-y-3">
			{/* Zone 1: Cover Carousel */}
			<div className="w-full layout-list:sm:col-start-1 layout-list:sm:row-start-1 layout-list:sm:row-span-2">
				{validImages.length > 0 ? (
					<SsrCarousel
						images={validImages}
						alt={post.title}
						href={detailHref}
						sizePreset="card"
						autoPlay={false}
						aspectClassName="h-56 sm:h-60 layout-list:sm:h-full layout-list:sm:min-h-[14rem]"
					/>
				) : (
					<Link
						href={detailHref}
						className="flex h-56 w-full flex-col items-center justify-center gap-2 rounded-xl border border-border bg-background text-metadata focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-60 layout-list:sm:h-full layout-list:sm:min-h-[14rem]">
						<ImageOff className="size-7" aria-hidden="true" />
						<span className="text-xs font-medium">No cover image</span>
					</Link>
				)}
			</div>

			{/* Zone 2: Author Bar */}
			<div className="flex items-center justify-between gap-2 border-b border-border/70 pb-2.5 layout-list:sm:col-start-2 layout-list:sm:row-start-1">
				<div className="flex min-w-0 items-center gap-2.5">
					<UserAvatar user={post.author} />
					<span className="truncate text-sm font-semibold text-foreground">
						{post.author.name}
					</span>
				</div>
				<span className="shrink-0 text-xs text-muted-foreground">{createdLabel}</span>
			</div>

			{/* Zone 3: Title, Excerpt & Footer */}
			<div className="flex flex-1 flex-col gap-2.5 layout-list:sm:col-start-2 layout-list:sm:row-start-2">
				<div className="flex items-center gap-2 text-xs text-muted-foreground">
					<span className="inline-flex items-center gap-1 font-mono">
						<Clock className="size-3.5" aria-hidden="true" />
						{readMinutes} min read
					</span>
				</div>

				<div className="flex flex-1 flex-col gap-1.5">
					<Link
						href={detailHref}
						className="focus-visible:outline-none focus-visible:underline">
						<h3 className="line-clamp-2 text-lg font-semibold leading-snug text-foreground transition-colors hover:text-primary">
							{post.title}
						</h3>
					</Link>
					{post.content && (
						<p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
							{post.content}
						</p>
					)}
				</div>

				<footer className="mt-auto flex items-center justify-between gap-2 border-t border-border/70 pt-2.5">
					<BlogLikeButton
						id={post.id}
						initialLikes={post.likesCount}
						isLiked={post.isLiked}
					/>

					<Link
						href={detailHref}
						className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
						Read article
						<ArrowRight className="size-3.5" aria-hidden="true" />
					</Link>
				</footer>
			</div>
		</article>
	);
}
