"use client";

import { useEdenForm } from "@api/hooks/use-eden-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { zBuyerTransferApprovalBody } from "@models";
import { AlertCircle, CheckCircle2, Clock, Loader2, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";

import { TextAreaInput } from "@/components/inputs/text-area-input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BuyerService } from "@/lib/services/buyer-service";

type ApproveTransferInput = z.input<typeof zBuyerTransferApprovalBody>;
type ApproveTransferOutput = z.output<typeof zBuyerTransferApprovalBody>;

export interface ApproveTransferFormProps {
	transferId: string;
	adminStatus: "pending" | "approved" | "rejected";
	buyerVerified: boolean;
}

export function ApproveTransferForm({
	transferId,
	adminStatus,
	buyerVerified,
}: ApproveTransferFormProps) {
	const router = useRouter();

	const form = useForm<ApproveTransferInput, unknown, ApproveTransferOutput>({
		resolver: zodResolver(zBuyerTransferApprovalBody),
		defaultValues: {
			note: "",
		},
	});

	const { execute, isPending, serverError } = useEdenForm({
		form,
		onSubmit: async (data) => {
			return await BuyerService.approveTransfer(transferId, {
				note: data.note?.trim() ? data.note.trim() : null,
			});
		},
		onSuccess: () => {
			toast.success("Ownership transfer approved");
			form.reset();
			router.refresh();
		},
	});

	if (buyerVerified) {
		return (
			<Badge className="bg-status-resolved text-status-resolved-foreground">
				<CheckCircle2 className="size-3.5" aria-hidden="true" />
				Approved by You
			</Badge>
		);
	}

	if (adminStatus === "pending") {
		return (
			<Badge className="bg-status-pending text-status-pending-foreground">
				<Clock className="size-3.5" aria-hidden="true" />
				Awaiting Admin Proof Review
			</Badge>
		);
	}

	if (adminStatus === "rejected") {
		return (
			<Badge variant="destructive">
				<ShieldAlert className="size-3.5" aria-hidden="true" />
				Rejected by Admin
			</Badge>
		);
	}

	const rootError = serverError ?? form.formState.errors.root?.message;

	return (
		<FormProvider {...form}>
			<form
				onSubmit={execute}
				noValidate
				className="flex flex-col gap-3 rounded-lg border border-border bg-muted/30 p-3">
				{rootError && (
					<div
						role="alert"
						className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-xs font-medium text-destructive">
						<AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
						<span>{rootError}</span>
					</div>
				)}

				<TextAreaInput
					name="note"
					control={form.control}
					label="Approval Note (optional)"
					rows={2}
					placeholder="Confirm receipt of ownership documents..."
					disabled={isPending}
				/>

				<div className="flex justify-end">
					<Button type="submit" size="sm" disabled={isPending} className="cursor-pointer">
						{isPending ? (
							<>
								<Loader2
									className="mr-1.5 size-3.5 animate-spin"
									aria-hidden="true"
								/>
								Approving...
							</>
						) : (
							<>
								<CheckCircle2 className="mr-1.5 size-3.5" aria-hidden="true" />
								Approve Ownership Transfer
							</>
						)}
					</Button>
				</div>
			</form>
		</FormProvider>
	);
}
