"use client";

import { useEdenAction } from "@api/hooks/use-eden-action";
import { useAuth } from "@providers/auth-provider";
import { Heart } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { PropertyCommentsService } from "@/lib/services/property-comment-service";

export interface CommentLikeButtonProps {
	id: string;
	initialLikes?: number;
	isLiked?: boolean;
}

export default function CommentLikeButton({
	id,
	initialLikes = 0,
	isLiked = false,
}: CommentLikeButtonProps) {
	const [liked, setLiked] = useState(isLiked);
	const [likes, setLikes] = useState(initialLikes);
	const { user } = useAuth();

	const { isPending, execute } = useEdenAction({
		action: async () => await PropertyCommentsService.toggleLike(id),
		onSuccess: (data: ToggleLikeResponse) => {
			setLiked(data.isLiked);
			setLikes(data.newLikes);
		},
		onError: () => {
			setLiked(isLiked);
			setLikes(initialLikes);
		},
		label: "Property Comment Like Button",
	});

	const handleLikeClick = () => {
		if (!user.isLoggedIn()) {
			toast.warning("Please sign in to like comments.");
			return;
		}

		setLiked((prev) => !prev);
		setLikes((prev) => (liked ? prev - 1 : prev + 1));
		execute();
	};

	return (
		<button
			type="button"
			onClick={handleLikeClick}
			disabled={isPending}
			aria-pressed={liked}
			aria-label={liked ? "Unlike comment" : "Like comment"}
			className={`inline-flex cursor-pointer items-center gap-1 text-xs font-semibold transition-colors disabled:opacity-50 ${
				liked ? "text-red-500" : "text-muted-foreground hover:text-red-500"
			}`}>
			<Heart
				className={`size-3.5 transition-transform active:scale-125 ${
					liked ? "fill-red-500 text-red-500" : "text-muted-foreground"
				}`}
				aria-hidden="true"
			/>
			<span className="font-mono tabular-nums">{likes}</span>
		</button>
	);
}
