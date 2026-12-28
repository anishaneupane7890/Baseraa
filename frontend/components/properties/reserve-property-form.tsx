"use client";

import { useEdenForm } from "@api/hooks/use-eden-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { zBookingReservationInsertBody } from "@models";
import { AlertCircle, BookmarkCheck, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import * as z from "zod";

import NumberInput from "@/components/inputs/keyboard-inputs/number-input";
import { RHFInput } from "@/components/inputs/keyboard-inputs/rhf-input";
import { Button } from "@/components/ui/button";
import { BookingReservationsService } from "@/lib/services/booking-reservation-service";
import { cn } from "@/lib/utils";

const reserveFormSchema = zBookingReservationInsertBody.extend({
	proposedMeetingTime: z.string().min(1, "Please choose a proposed meeting date and time"),
});

type ReserveFormInput = z.input<typeof reserveFormSchema>;
type ReserveFormOutput = z.output<typeof reserveFormSchema>;

export interface ReservePropertyFormProps {
	propertyId: string;
	bookingFeeAmount: number;
	currencyCode: string;
	className?: string;
}

export function ReservePropertyForm({
	propertyId,
	bookingFeeAmount,
	currencyCode,
	className,
}: ReservePropertyFormProps) {
	const router = useRouter();

	const form = useForm<ReserveFormInput, unknown, ReserveFormOutput>({
		resolver: zodResolver(reserveFormSchema),
		defaultValues: {
			propertyId,
			proposedMeetingTime: "",
			bookingPricePaid: bookingFeeAmount,
		},
	});

	const { execute, isPending, serverError } = useEdenForm({
		form,
		onSubmit: async (data) => {
			const meetingDate = new Date(data.proposedMeetingTime);
			return await BookingReservationsService.create({
				propertyId,
				proposedMeetingTime: meetingDate,
				bookingPricePaid: data.bookingPricePaid,
			});
		},
		onSuccess: () => {
			toast.success("Reservation submitted! Track it in your Buyer Dashboard.");
			form.reset({
				propertyId,
				proposedMeetingTime: "",
				bookingPricePaid: bookingFeeAmount,
			});
			router.refresh();
		},
	});

	const rootErrorMessage = serverError ?? form.formState.errors.root?.message;

	return (
		<FormProvider {...form}>
			<form onSubmit={execute} noValidate className={cn("flex flex-col gap-3", className)}>
				{rootErrorMessage && (
					<div
						role="alert"
						className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-xs font-medium text-destructive">
						<AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
						<span>{rootErrorMessage}</span>
					</div>
				)}

				<RHFInput
					name="proposedMeetingTime"
					control={form.control}
					type="datetime-local"
					label="Proposed Meeting Time"
					disabled={isPending}
				/>

				<NumberInput
					name="bookingPricePaid"
					control={form.control}
					label={`Reservation Deposit (${currencyCode})`}
					min={0}
					disabled={isPending}
				/>

				<Button type="submit" disabled={isPending} className="w-full cursor-pointer">
					{isPending ? (
						<>
							<Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
							Reserving...
						</>
					) : (
						<>
							<BookmarkCheck className="mr-2 size-4" aria-hidden="true" />
							Reserve Property
						</>
					)}
				</Button>
			</form>
		</FormProvider>
	);
}

export default ReservePropertyForm;
