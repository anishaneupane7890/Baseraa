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
		label: "DeleteProperty",
		action: () => PropertiesService.delete(propertyId),
		onSuccess: () => {
			toast.success("Property deleted");
			router.refresh();
		},
	});

	return (
		<Button
			type="button"
			variant="destructive"
			size="sm"
			disabled={isPending}
			onClick={() => execute()}
			className="cursor-pointer">
			{isPending ? (
				<>
					<Loader2 className="mr-1.5 size-3.5 animate-spin" aria-hidden="true" />
					Deleting...
				</>
			) : (
				<>
					<Trash2 className="mr-1.5 size-3.5" aria-hidden="true" />
					Delete
				</>
			)}
		</Button>
	);
}
