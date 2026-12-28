"use client";

import { useEdenForm } from "@api/hooks/use-eden-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CalendarClock, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import * as z from "zod";

import { RHFInput } from "@/components/inputs/keyboard-inputs/rhf-input";
import TextInput from "@/components/inputs/keyboard-inputs/text-input";
import { TextAreaInput } from "@/components/inputs/text-area-input";
import { Button } from "@/components/ui/button";
import { AppointmentsService } from "@/lib/services/appointment-service";
import { cn } from "@/lib/utils";

const scheduleVisitSchema = z
	.object({
		requesterName: z
			.string()
			.trim()
			.min(1, "Your name is required")
			.max(120, "Name must be 120 characters or fewer"),
		requesterContact: z
			.string()
			.trim()
			.min(1, "Phone number or email is required")
			.max(255, "Contact must be 255 characters or fewer"),
		slotStart: z.string().min(1, "Start time is required"),
		slotEnd: z.string().min(1, "End time is required"),
		note: z.string().max(1000, "Note must be 1000 characters or fewer").optional(),
	})
	.refine(
		(val) => {
			const start = new Date(val.slotStart).getTime();
			const end = new Date(val.slotEnd).getTime();
			return Number.isFinite(start) && Number.isFinite(end) && end > start;
		},
		{
			message: "End time must be after start time",
			path: ["slotEnd"],
		},
	);

type ScheduleVisitInput = z.input<typeof scheduleVisitSchema>;
type ScheduleVisitOutput = z.output<typeof scheduleVisitSchema>;

export interface ScheduleVisitFormProps {
	propertyId: string;
	defaultName?: string;
	defaultContact?: string;
	className?: string;
}

export function ScheduleVisitForm({
	propertyId,
	defaultName = "",
	defaultContact = "",
	className,
}: ScheduleVisitFormProps) {
	const router = useRouter();

	const form = useForm<ScheduleVisitInput, unknown, ScheduleVisitOutput>({
		resolver: zodResolver(scheduleVisitSchema),
		defaultValues: {
			requesterName: defaultName,
			requesterContact: defaultContact,
			slotStart: "",
			slotEnd: "",
			note: "",
		},
	});

	const { execute, isPending, serverError } = useEdenForm({
		form,
		onSubmit: async (data) => {
			return await AppointmentsService.insert({
				propertyId,
				requesterName: data.requesterName,
				requesterContact: data.requesterContact,
				slot: {
					start: new Date(data.slotStart),
					end: new Date(data.slotEnd),
				},
				note: data.note?.trim() || undefined,
			});
		},
		onSuccess: () => {
			toast.success("Site visit requested! The seller will review your slot.");
			form.reset({
				requesterName: defaultName,
				requesterContact: defaultContact,
				slotStart: "",
				slotEnd: "",
				note: "",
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

				<TextInput
					name="requesterName"
					control={form.control}
					label="Your Name"
					placeholder="Full name"
					disabled={isPending}
				/>

				<TextInput
					name="requesterContact"
					control={form.control}
					label="Phone or Email"
					placeholder="+977-98XXXXXXXX or email"
					disabled={isPending}
				/>

				<RHFInput
					name="slotStart"
					control={form.control}
					type="datetime-local"
					label="Preferred Start"
					disabled={isPending}
				/>

				<RHFInput
					name="slotEnd"
					control={form.control}
					type="datetime-local"
					label="Preferred End"
					disabled={isPending}
				/>

				<TextAreaInput
					name="note"
					control={form.control}
					label="Note for Seller (Optional)"
					rows={2}
					placeholder="Any questions or access instructions..."
					disabled={isPending}
				/>

				<Button
					type="submit"
					variant="secondary"
					disabled={isPending}
					className="w-full cursor-pointer">
					{isPending ? (
						<>
							<Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
							Requesting...
						</>
					) : (
						<>
							<CalendarClock className="mr-2 size-4" aria-hidden="true" />
							Schedule Site Visit
						</>
					)}
				</Button>
			</form>
		</FormProvider>
	);
}

export default ScheduleVisitForm;
