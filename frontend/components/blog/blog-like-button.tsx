"use client";

import { useEdenAction } from "@api/hooks/use-eden-action";
import { useAuth } from "@providers/auth-provider";
import { Heart } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { BlogPostsService } from "@/lib/services/blog-post-service";
import { cn } from "@/lib/utils";

export interface BlogLikeButtonProps {
	id: string;
	initialLikes?: number;
	isLiked?: boolean;
	className?: string;
}

export default function BlogLikeButton({
	id,
	initialLikes = 0,
	isLiked = false,
	className,
}: BlogLikeButtonProps) {
	const [liked, setLiked] = useState(isLiked);
	const [likes, setLikes] = useState(initialLikes);
	const { user } = useAuth();

	const { isPending, execute } = useEdenAction({
		action: async () => await BlogPostsService.toggleLike(id),
		onSuccess: (data: ToggleLikeResponse) => {
			setLiked(data.isLiked);
			setLikes(data.newLikes);
		},
		onError: () => {
			setLiked(isLiked);
			setLikes(initialLikes);
		},
		label: "Blog Post Like Button",
	});

	const handleClick = () => {
		if (!user.isLoggedIn()) {
			toast.warning("Please sign in to like blog posts.");
			return;
		}

		setLiked((prev) => !prev);
		setLikes((prev) => (liked ? prev - 1 : prev + 1));
		execute();
	};

	return (
		<button
			type="button"
			onClick={handleClick}
			disabled={isPending}
			aria-pressed={liked}
			aria-label={liked ? "Unlike blog post" : "Like blog post"}
			className={cn(
				"inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border border-border px-3 text-xs font-semibold transition-colors hover:bg-secondary disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
				liked ? "border-red-500/40 text-red-500" : "text-muted-foreground",
				className,
			)}>
			<Heart
				className={cn(
					"size-3.5 transition-transform active:scale-125",
					liked ? "fill-red-500 text-red-500" : "text-muted-foreground",
				)}
				aria-hidden="true"
			/>
			<span className="font-mono tabular-nums">{likes}</span>
		</button>
	);
}
