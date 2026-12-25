import { ArrowLeft, Calendar, Clock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { BlogGallery } from "@/components/blog/blog-gallery";
import BlogLikeButton from "@/components/blog/blog-like-button";
import { formatRelativeTime } from "@/components/comments/comment-types";
import UserAvatar from "@/components/image/avatar";
import { fetchBlogPostById } from "@/lib/services/blog-post-service";

const FULL_DATE_FMT = new Intl.DateTimeFormat("en-US", {
	year: "numeric",
	month: "short",
	day: "numeric",
});

function estimateReadTime(content: string): number {
	const words = content.trim().split(/\s+/).filter(Boolean).length;
	return Math.max(1, Math.ceil(words / 200));
}

interface BlogDetailsPageProps {
	params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: BlogDetailsPageProps): Promise<Metadata> {
	const { id } = await params;
	const post = await fetchBlogPostById(id);

	return {
		title: `${post.title} — Baseraa Blog`,
		description: post.content.slice(0, 160),
	};
}

export default async function BlogDetailsPage({ params }: BlogDetailsPageProps) {
	const { id } = await params;
	const post = await fetchBlogPostById(id);

	const createdDate = new Date(post.createdAt);
	const readMinutes = estimateReadTime(post.content);

	return (
		<div className="flex flex-col gap-6">
			<nav aria-label="Breadcrumb">
				<Link
					href="/blog"
					className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline">
					<ArrowLeft className="size-4" aria-hidden="true" />
					<span>Back to Blog</span>
				</Link>
			</nav>

			<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
				<article className="flex min-w-0 flex-col gap-6">
					<header className="flex flex-col gap-3">
						<div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
							<span className="inline-flex items-center gap-1.5">
								<Calendar className="size-3.5" aria-hidden="true" />
								<time dateTime={createdDate.toISOString()}>
									{FULL_DATE_FMT.format(createdDate)}
								</time>
							</span>
							<span className="inline-flex items-center gap-1 font-mono">
								<Clock className="size-3.5" aria-hidden="true" />
								{readMinutes} min read
							</span>
						</div>

						<h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
							{post.title}
						</h1>
					</header>

					<BlogGallery images={post.images} title={post.title} priority />

					<section className="rounded-xl border border-border bg-card p-5 shadow-(--shadow-card) sm:p-6">
						<div className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-foreground/90">
							{post.content}
						</div>
					</section>
				</article>

				<aside className="flex flex-col gap-5 lg:sticky lg:top-24">
					<section
						aria-label="Article author"
						className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
						<h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
							Written by
						</h2>
						<div className="flex items-center gap-3">
							<UserAvatar user={post.author} width={44} height={44} />
							<div className="min-w-0 flex-1">
								<p className="truncate text-sm font-semibold text-foreground">
									{post.author.name}
								</p>
								<p className="text-xs text-muted-foreground">
									{formatRelativeTime(createdDate)}
								</p>
							</div>
						</div>
					</section>

					<section
						aria-label="Article actions"
						className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
						<span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
							Helpful article?
						</span>
						<BlogLikeButton
							id={post.id}
							initialLikes={post.likesCount}
							isLiked={post.isLiked}
						/>
					</section>
				</aside>
			</div>
		</div>
	);
}
