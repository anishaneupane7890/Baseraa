"use client";

import { useEdenAction } from "@api/hooks/use-eden-action";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { PropertyBookingsService } from "@/lib/services/property-booking-service";

export interface ApproveCancelButtonProps {
	bookingId: string;
}

export function ApproveCancelButton({ bookingId }: ApproveCancelButtonProps) {
	const router = useRouter();

	const { execute, isPending } = useEdenAction({
		label: "ApproveBookingCancel",
		action: async () => await PropertyBookingsService.approveCancel(bookingId),
		onSuccess: () => {
			toast.success("Booking cancellation approved and property restored to available.");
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
				<CheckCircle2 className="size-3.5" aria-hidden="true" />
			)}
			<span>Approve Cancellation</span>
		</Button>
	);
}
