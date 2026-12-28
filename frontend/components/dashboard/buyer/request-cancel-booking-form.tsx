"use client";

import { useEdenForm } from "@api/hooks/use-eden-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { zBookingCancelRequestBody } from "@models";
import { AlertCircle, Loader2, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";

import { TextAreaInput } from "@/components/inputs/text-area-input";
import { Button } from "@/components/ui/button";
import { BuyerService } from "@/lib/services/buyer-service";

type CancelBookingInput = z.input<typeof zBookingCancelRequestBody>;
type CancelBookingOutput = z.output<typeof zBookingCancelRequestBody>;

export interface RequestCancelBookingFormProps {
	bookingId: string;
}

export function RequestCancelBookingForm({ bookingId }: RequestCancelBookingFormProps) {
	const router = useRouter();

	const form = useForm<CancelBookingInput, unknown, CancelBookingOutput>({
		resolver: zodResolver(zBookingCancelRequestBody),
		defaultValues: {
			reason: "",
		},
	});

	const { execute, isPending, serverError } = useEdenForm({
		form,
		onSubmit: async (data) => {
			return await BuyerService.requestCancelBooking(bookingId, data);
		},
		onSuccess: () => {
			toast.success("Cancellation request submitted for admin review");
			form.reset();
			router.refresh();
		},
	});

	const rootError = serverError ?? form.formState.errors.root?.message;

	return (
		<details className="rounded-lg border border-border bg-muted/30 p-3">
			<summary className="cursor-pointer text-sm font-medium text-foreground">
				Request Booking Cancellation
			</summary>
			<FormProvider {...form}>
				<form onSubmit={execute} noValidate className="mt-3 flex flex-col gap-3">
					{rootError && (
						<div
							role="alert"
							className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-xs font-medium text-destructive">
							<AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
							<span>{rootError}</span>
						</div>
					)}

					<TextAreaInput
						name="reason"
						control={form.control}
						label="Cancellation Reason"
						rows={3}
						placeholder="Explain why you are requesting a booking cancellation..."
						disabled={isPending}
					/>

					<div className="flex justify-end">
						<Button
							type="submit"
							variant="destructive"
							size="sm"
							disabled={isPending}
							className="cursor-pointer">
							{isPending ? (
								<>
									<Loader2
										className="mr-1.5 size-3.5 animate-spin"
										aria-hidden="true"
									/>
									Submitting...
								</>
							) : (
								<>
									<Send className="mr-1.5 size-3.5" aria-hidden="true" />
									Submit Request
								</>
							)}
						</Button>
					</div>
				</form>
			</FormProvider>
		</details>
	);
}
