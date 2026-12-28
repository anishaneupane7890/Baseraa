"use client";

import { useEdenAction } from "@api/hooks/use-eden-action";
import { Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { PropertiesService } from "@/lib/services/property-service";

export interface DeletePropertyButtonProps {
	propertyId: string;
}

export function DeletePropertyButton({ propertyId }: DeletePropertyButtonProps) {
	const router = useRouter();

	const { execute, isPending } = useEdenAction({
		label: "AdminDeleteProperty",
		action: async () => await PropertiesService.delete(propertyId),
		onSuccess: () => {
			toast.success("Property listing removed.");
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
