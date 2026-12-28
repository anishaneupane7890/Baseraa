"use client";

import { useEdenAction } from "@api/hooks/use-eden-action";
import { Loader2, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { BuyerService } from "@/lib/services/buyer-service";

export interface CancelAppointmentButtonProps {
	appointmentId: string;
	disabled?: boolean;
}

export function CancelAppointmentButton({
	appointmentId,
	disabled = false,
}: CancelAppointmentButtonProps) {
	const router = useRouter();

	const { execute, isPending } = useEdenAction({
		label: "CancelAppointment",
		action: () => BuyerService.cancelAppointment(appointmentId),
		onSuccess: () => {
			toast.success("Appointment cancelled");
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
					Cancel Visit
				</>
			)}
		</Button>
	);
}
