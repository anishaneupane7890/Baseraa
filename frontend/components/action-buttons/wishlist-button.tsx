"use client";

import { useEdenAction } from "@api/hooks/use-eden-action";
import { useAuth } from "@providers/auth-provider";
import { Heart } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { WishlistsService } from "@/lib/services/wishlist-service";
import { cn } from "@/lib/utils";

export interface WishlistButtonProps {
	propertyId: string;
	initialWishlisted?: boolean;
	propertyTitle?: string;
	className?: string;
}

export default function WishlistButton({
	propertyId,
	initialWishlisted = false,
	propertyTitle,
	className,
}: WishlistButtonProps) {
	const [wishlisted, setWishlisted] = useState(initialWishlisted);
	const { user } = useAuth();

	const { isPending, execute } = useEdenAction({
		action: async () => await WishlistsService.toggle(propertyId),
		onSuccess: (data: WishlistToggleResponse) => {
			setWishlisted(data.isWishlisted);
			toast.success(data.isWishlisted ? "Saved to wishlist" : "Removed from wishlist");
		},
		onError: () => {
			setWishlisted(initialWishlisted);
		},
		label: "Wishlist Button",
	});

	const handleClick = () => {
		if (!user.isLoggedIn()) {
			toast.warning("Please sign in to save properties to your wishlist.");
			return;
		}

		setWishlisted((prev) => !prev);
		execute();
	};

	const label = propertyTitle
		? wishlisted
			? `Remove ${propertyTitle} from wishlist`
			: `Save ${propertyTitle} to wishlist`
		: wishlisted
			? "Remove from wishlist"
			: "Save to wishlist";

	return (
		<button
			type="button"
			onClick={handleClick}
			disabled={isPending}
			aria-pressed={wishlisted}
			aria-label={label}
			title={label}
			className={cn(
				"inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border border-border px-3 text-xs font-semibold transition-colors hover:bg-secondary disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
				wishlisted ? "border-red-500/40 text-red-500" : "text-muted-foreground",
				className,
			)}>
			<Heart
				className={cn(
					"size-3.5 transition-transform active:scale-125",
					wishlisted ? "fill-red-500 text-red-500" : "text-muted-foreground",
				)}
				aria-hidden="true"
			/>
			<span>{wishlisted ? "Saved" : "Save"}</span>
		</button>
	);
}
