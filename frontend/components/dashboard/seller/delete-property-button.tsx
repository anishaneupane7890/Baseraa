"use client";

import { useEdenAction } from "@api/hooks/use-eden-action";
import { Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { PropertiesService } from "@/lib/services/property-service";

export interface DeletePropertyButtonProps {
	propertyId: string;
}

export function DeletePropertyButton({ propertyId }: DeletePropertyButtonProps) {
	const router = useRouter();
	const [confirming, setConfirming] = useState(false);

	const { execute, isPending } = useEdenAction({
		label: "DeleteProperty",
		action: () => PropertiesService.delete(propertyId),
		onSuccess: () => {
			toast.success("Property deleted");
			setConfirming(false);
			router.refresh();
		},
	});

	if (confirming) {
		return (
			<div className="inline-flex items-center gap-1.5">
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
						"Confirm"
					)}
				</Button>
				<Button
					type="button"
					variant="outline"
					size="sm"
					disabled={isPending}
					onClick={() => setConfirming(false)}
					className="cursor-pointer">
					Cancel
				</Button>
			</div>
		);
	}

	return (
		<Button
			type="button"
			variant="destructive"
			size="sm"
			onClick={() => setConfirming(true)}
			className="cursor-pointer">
			<Trash2 className="mr-1.5 size-3.5" aria-hidden="true" />
			Delete
		</Button>
	);
}
