"use client";

import { useEdenAction } from "@api/hooks/use-eden-action";
import { Loader2, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { BuyerService } from "@/lib/services/buyer-service";

export interface CancelReservationButtonProps {
	reservationId: string;
	disabled?: boolean;
}

export function CancelReservationButton({
	reservationId,
	disabled = false,
}: CancelReservationButtonProps) {
	const router = useRouter();

	const { execute, isPending } = useEdenAction({
		label: "CancelReservation",
		action: () => BuyerService.cancelReservation(reservationId),
		onSuccess: () => {
			toast.success("Reservation cancelled");
			router.refresh();
		},
	});

	return (
		<Button
			type="button"
			variant="destructive"
			size="sm"
			disabled={disabled || isPending}
			onClick={() => execute()}
			className="cursor-pointer">
			{isPending ? (
				<>
					<Loader2 className="mr-1.5 size-3.5 animate-spin" aria-hidden="true" />
					Cancelling...
				</>
			) : (
				<>
					<XCircle className="mr-1.5 size-3.5" aria-hidden="true" />
					Cancel Reservation
				</>
			)}
		</Button>
	);
}
