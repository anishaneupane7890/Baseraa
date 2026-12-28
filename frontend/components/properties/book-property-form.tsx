"use client";

import { useEdenForm } from "@api/hooks/use-eden-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { zPropertyBookingInsertBody } from "@models";
import { AlertCircle, CalendarCheck, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";

import NumberInput from "@/components/inputs/keyboard-inputs/number-input";
import TextInput from "@/components/inputs/keyboard-inputs/text-input";
import { Button } from "@/components/ui/button";
import { PropertyBookingsService } from "@/lib/services/property-booking-service";
import { cn } from "@/lib/utils";

type BookFormInput = z.input<typeof zPropertyBookingInsertBody>;
type BookFormOutput = z.output<typeof zPropertyBookingInsertBody>;

export interface BookPropertyFormProps {
	propertyId: string;
	bookingFeeAmount: number;
	currencyCode: string;
	className?: string;
}

export function BookPropertyForm({
	propertyId,
	bookingFeeAmount,
	currencyCode,
	className,
}: BookPropertyFormProps) {
	const router = useRouter();

	const form = useForm<BookFormInput, unknown, BookFormOutput>({
		resolver: zodResolver(zPropertyBookingInsertBody),
		defaultValues: {
			propertyId,
			reservationId: null,
			amountPaid: bookingFeeAmount,
			paymentReference: "",
		},
	});

	const { execute, isPending, serverError } = useEdenForm({
		form,
		onSubmit: async (data) => {
			return await PropertyBookingsService.create({
				propertyId,
				reservationId: data.reservationId ?? null,
				amountPaid: data.amountPaid,
				paymentReference: data.paymentReference?.trim() || null,
			});
		},
		onSuccess: () => {
			toast.success("Property booking confirmed!");
			form.reset({
				propertyId,
				reservationId: null,
				amountPaid: bookingFeeAmount,
				paymentReference: "",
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

				<NumberInput
					name="amountPaid"
					control={form.control}
					label={`Booking Amount (${currencyCode})`}
					min={0}
					disabled={isPending}
				/>

				<TextInput
					name="paymentReference"
					control={form.control}
					label="Payment Reference (Optional)"
					placeholder="e.g. TXN-2026-00412"
					disabled={isPending}
				/>

				<Button type="submit" disabled={isPending} className="w-full cursor-pointer">
					{isPending ? (
						<>
							<Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
							Booking...
						</>
					) : (
						<>
							<CalendarCheck className="mr-2 size-4" aria-hidden="true" />
							Book Property Now
						</>
					)}
				</Button>
			</form>
		</FormProvider>
	);
}

export default BookPropertyForm;
