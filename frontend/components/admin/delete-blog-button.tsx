"use client";

import { useEdenAction } from "@api/hooks/use-eden-action";
import { Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { BlogPostsService } from "@/lib/services/blog-post-service";

export interface DeleteBlogButtonProps {
	postId: string;
}

export function DeleteBlogButton({ postId }: DeleteBlogButtonProps) {
	const router = useRouter();

	const { execute, isPending } = useEdenAction({
		label: "AdminDeleteBlogPost",
		action: async () => await BlogPostsService.delete(postId),
		onSuccess: () => {
			toast.success("Blog post deleted.");
			router.refresh();
		},
	});

	return (
		<Button
			type="button"
			size="sm"
			variant="destructive"
			disabled={isPending}
			onClick={() => execute()}
			className="gap-1.5 text-xs">
			{isPending ? (
				<Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
			) : (
				<Trash2 className="size-3.5" aria-hidden="true" />
			)}
			<span>Delete</span>
		</Button>
	);
}
