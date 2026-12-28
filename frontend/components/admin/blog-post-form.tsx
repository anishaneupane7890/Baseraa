"use client";

import { useEdenForm } from "@api/hooks/use-eden-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { zBlogPostInsertBody } from "@models";
import { Loader2, Save } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";

import { ImagePicker } from "@/components/inputs/image/image-picker";
import TextInput from "@/components/inputs/keyboard-inputs/text-input";
import { RHFSelect } from "@/components/inputs/select-input/rhf-select";
import SwitchInput from "@/components/inputs/switch-input";
import { TextAreaInput } from "@/components/inputs/text-area-input";
import { Button } from "@/components/ui/button";
import { BlogPostsService } from "@/lib/services/blog-post-service";

type BlogFormInput = z.input<typeof zBlogPostInsertBody>;
type BlogFormOutput = z.output<typeof zBlogPostInsertBody>;

const BLOG_CATEGORY_OPTIONS = {
	"Market Trends": "market_trends",
	"Property Deals": "property_deals",
	"Buyer Guides": "buyer_guides",
	Financing: "financing",
} as const;

const BLOG_STATUS_OPTIONS = {
	Draft: "draft",
	Published: "published",
} as const;

export interface BlogPostFormProps {
	post?: BlogPost;
}

export function BlogPostForm({ post }: BlogPostFormProps) {
	const router = useRouter();
	const isEditMode = Boolean(post);

	const form = useForm<BlogFormInput, unknown, BlogFormOutput>({
		resolver: zodResolver(zBlogPostInsertBody),
		defaultValues: {
			title: post?.title ?? "",
			category: post?.category ?? "market_trends",
			status: post?.status ?? "published",
			isFeatured: post?.isFeatured ?? false,
			excerpt: post?.excerpt ?? "",
			content: post?.content ?? "",
			images: [],
		},
	});

	const { execute, isPending, serverError } = useEdenForm({
		form,
		onSubmit: async (values) => {
			const payload: BlogPostInsertBody = {
				title: values.title,
				category: values.category ?? "market_trends",
				status: values.status ?? "published",
				isFeatured: values.isFeatured ?? false,
				excerpt: values.excerpt?.trim() ? values.excerpt.trim() : undefined,
				content: values.content,
				images: values.images && values.images.length > 0 ? values.images : undefined,
			};

			if (post) {
				return await BlogPostsService.update(post.id, payload);
			}
			return await BlogPostsService.create(payload);
		},
		onSuccess: () => {
			toast.success(isEditMode ? "Blog post updated." : "Blog post created.");
			if (!isEditMode) {
				form.reset();
			} else {
				router.push("/admin/blog");
			}
			router.refresh();
		},
	});

	return (
		<FormProvider {...form}>
			<form
				onSubmit={execute}
				className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
				<div className="flex items-center justify-between gap-2">
					<div>
						<h2 className="font-display text-base font-semibold text-foreground">
							{isEditMode ? "Edit Blog Post" : "Create Blog Post"}
						</h2>
						<p className="mt-0.5 text-xs text-muted-foreground">
							Publish editorial guides, financing insights, and market trends.
						</p>
					</div>
					{isEditMode && (
						<Link
							href="/admin/blog"
							className="text-xs font-medium text-muted-foreground hover:text-foreground">
							Cancel Edit
						</Link>
					)}
				</div>

				<TextInput
					name="title"
					control={form.control}
					label="Title"
					placeholder="e.g. Kathmandu Valley Real Estate Outlook 2026"
				/>

				<div className="grid gap-4 sm:grid-cols-2">
					<RHFSelect
						name="category"
						control={form.control}
						label="Category"
						selectMap={BLOG_CATEGORY_OPTIONS}
						placeholder="Select category"
					/>
					<RHFSelect
						name="status"
						control={form.control}
						label="Status"
						selectMap={BLOG_STATUS_OPTIONS}
						placeholder="Select status"
					/>
				</div>

				<SwitchInput
					name="isFeatured"
					control={form.control}
					label="Featured Lead Story"
					description="Highlight this article in the featured banner on the public blog."
				/>

				<TextAreaInput
					name="excerpt"
					control={form.control}
					label="Excerpt (Optional)"
					placeholder="Short summary shown on blog cards (auto-derived if left blank)..."
					rows={2}
				/>

				<TextAreaInput
					name="content"
					control={form.control}
					label="Content"
					placeholder="Write the full article body..."
					rows={6}
				/>

				<ImagePicker
					name="images"
					control={form.control}
					label="Cover & Gallery Images"
					multiple
					maxFiles={10}
				/>

				{serverError && (
					<p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
						{serverError}
					</p>
				)}

				<Button type="submit" disabled={isPending} className="gap-2">
					{isPending ? (
						<Loader2 className="size-4 animate-spin" aria-hidden="true" />
					) : (
						<Save className="size-4" aria-hidden="true" />
					)}
					<span>{isEditMode ? "Save Changes" : "Publish Post"}</span>
				</Button>
			</form>
		</FormProvider>
	);
}
