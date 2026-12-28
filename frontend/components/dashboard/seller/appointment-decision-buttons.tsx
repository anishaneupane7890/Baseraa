"use client";

import { useEdenAction } from "@api/hooks/use-eden-action";
import { Check, Loader2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { SellerService } from "@/lib/services/seller-service";

export interface AppointmentDecisionButtonsProps {
	appointmentId: string;
}

export function AppointmentDecisionButtons({ appointmentId }: AppointmentDecisionButtonsProps) {
	const router = useRouter();

	const approveAction = useEdenAction({
		label: "ApproveAppointment",
		action: () =>
			SellerService.decideAppointment(appointmentId, {
				status: "approved",
			}),
		onSuccess: () => {
			toast.success("Appointment approved");
			router.refresh();
		},
	});

	const rejectAction = useEdenAction({
		label: "RejectAppointment",
		action: () =>
			SellerService.decideAppointment(appointmentId, {
				status: "rejected",
			}),
		onSuccess: () => {
			toast.success("Appointment rejected");
			router.refresh();
		},
	});

	const isBusy = approveAction.isPending || rejectAction.isPending;

	return (
		<div className="flex items-center gap-2">
			<Button
				type="button"
				size="sm"
				disabled={isBusy}
				onClick={() => approveAction.execute()}
				className="cursor-pointer">
				{approveAction.isPending ? (
					<Loader2 className="mr-1.5 size-3.5 animate-spin" aria-hidden="true" />
				) : (
					<Check className="mr-1.5 size-3.5" aria-hidden="true" />
				)}
				Approve
			</Button>

			<Button
				type="button"
				variant="destructive"
				size="sm"
				disabled={isBusy}
				onClick={() => rejectAction.execute()}
				className="cursor-pointer">
				{rejectAction.isPending ? (
					<Loader2 className="mr-1.5 size-3.5 animate-spin" aria-hidden="true" />
				) : (
					<X className="mr-1.5 size-3.5" aria-hidden="true" />
				)}
				Reject
			</Button>
		</div>
	);
}
