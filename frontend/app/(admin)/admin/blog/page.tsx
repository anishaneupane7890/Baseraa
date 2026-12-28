import { ExternalLink, Pencil, Star } from "lucide-react";
import Link from "next/link";

import { BlogPostForm } from "@/components/admin/blog-post-form";
import { DeleteBlogButton } from "@/components/admin/delete-blog-button";
import { AppImage } from "@/components/image/app-image";
import { normalizeBlogPostSearchFilters, searchBlogPosts } from "@/lib/services/blog-post-service";
import { cn } from "@/lib/utils";

const STATUS_TABS = [
	{ label: "All", value: undefined, href: "/admin/blog" },
	{ label: "Published", value: "published", href: "/admin/blog?status=published" },
	{ label: "Drafts", value: "draft", href: "/admin/blog?status=draft" },
] as const;

export default async function AdminBlogPage({
	searchParams,
}: {
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
	const rawParams = await searchParams;
	const editId = typeof rawParams.editId === "string" ? rawParams.editId : undefined;
	const filters = await normalizeBlogPostSearchFilters(rawParams);
	const result = await searchBlogPosts(filters);
	const editingPost = editId ? result.data.find((p) => p.id === editId) : undefined;

	return (
		<div className="space-y-8">
			<div>
				<h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
					Blog Management
				</h1>
				<p className="mt-1 text-sm text-muted-foreground">
					Create, edit, feature, and moderate Baseraa editorial articles.
				</p>
			</div>

			<BlogPostForm key={editingPost?.id ?? "new"} post={editingPost} />

			<section className="space-y-4">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<h2 className="font-display text-lg font-semibold text-foreground">
						Articles ({result.data.length})
					</h2>
					<nav aria-label="Filter blog posts by status" className="flex flex-wrap gap-2">
						{STATUS_TABS.map((tab) => (
							<Link
								key={tab.label}
								href={tab.href}
								className={cn(
									"rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
									filters.status === tab.value
										? "border-primary bg-primary text-primary-foreground"
										: "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground",
								)}>
								{tab.label}
							</Link>
						))}
					</nav>
				</div>

				{result.data.length === 0 ? (
					<div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
						No blog posts found for this filter.
					</div>
				) : (
					<div className="space-y-3">
						{result.data.map((post) => {
							const cover = post.images[0];
							return (
								<article
									key={post.id}
									className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 shadow-(--shadow-card)">
									<div className="flex min-w-0 flex-1 items-center gap-3.5">
										{cover && (
											<div className="relative size-14 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
												<AppImage
													src={cover}
													alt={post.title}
													fill
													sizePreset="thumbnail"
													className="object-cover"
												/>
											</div>
										)}
										<div className="min-w-0">
											<div className="flex flex-wrap items-center gap-2">
												<h3 className="truncate text-sm font-semibold text-foreground">
													{post.title}
												</h3>
												{post.isFeatured && (
													<span className="inline-flex items-center gap-1 rounded-full bg-status-pending px-2 py-0.5 text-[11px] font-semibold text-status-pending-foreground">
														<Star
															className="size-3"
															aria-hidden="true"
														/>
														<span>Featured</span>
													</span>
												)}
											</div>
											<p className="mt-0.5 text-xs text-muted-foreground">
												{post.category.replaceAll("_", " ")} ·{" "}
												<span className="capitalize">{post.status}</span> ·{" "}
												{post.readTimeMinutes} min read
											</p>
										</div>
									</div>

									<div className="flex flex-wrap items-center gap-2">
										<Link
											href={`/admin/blog?editId=${post.id}`}
											className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent">
											<Pencil className="size-3" aria-hidden="true" />
											<span>Edit</span>
										</Link>
										<Link
											href={`/blog/${post.id}`}
											className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent">
											<span>View</span>
											<ExternalLink className="size-3" aria-hidden="true" />
										</Link>
										<DeleteBlogButton postId={post.id} />
									</div>
								</article>
							);
						})}
					</div>
				)}
			</section>
		</div>
	);
}
