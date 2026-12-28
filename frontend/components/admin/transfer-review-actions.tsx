"use client";

import { useEdenForm } from "@api/hooks/use-eden-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { zAdminTransferReviewBody } from "@models";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";

import { TextAreaInput } from "@/components/inputs/text-area-input";
import { Button } from "@/components/ui/button";
import { OwnershipTransfersService } from "@/lib/services/ownership-transfer-service";

type ReviewFormInput = z.input<typeof zAdminTransferReviewBody>;
type ReviewFormOutput = z.output<typeof zAdminTransferReviewBody>;

export interface TransferReviewActionsProps {
	transferId: string;
}

export function TransferReviewActions({ transferId }: TransferReviewActionsProps) {
	const router = useRouter();

	const form = useForm<ReviewFormInput, unknown, ReviewFormOutput>({
		resolver: zodResolver(zAdminTransferReviewBody),
		defaultValues: {
			status: "approved",
			note: "",
		},
	});

	const { execute, isPending, serverError } = useEdenForm({
		form,
		onSubmit: async (values) => {
			return await OwnershipTransfersService.adminReview(transferId, {
				status: values.status,
				note: values.note?.trim() ? values.note.trim() : undefined,
			});
		},
		onSuccess: (updated) => {
			toast.success(
				updated.adminStatus === "approved"
					? "Transfer proof approved. Buyer can now verify receipt."
					: "Transfer proof rejected.",
			);
			router.refresh();
		},
	});

	const submitDecision = (status: "approved" | "rejected") => {
		form.setValue("status", status);
		execute();
	};

	return (
		<FormProvider {...form}>
			<div className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
				<div>
					<h2 className="font-display text-base font-semibold text-foreground">
						Admin Proof Verification
					</h2>
					<p className="mt-0.5 text-xs text-muted-foreground">
						Review the seller&apos;s deed/handover proof above before approving or
						rejecting.
					</p>
				</div>

				<TextAreaInput
					name="note"
					control={form.control}
					label="Review Note (Optional)"
					placeholder="Add verification remarks or rejection reason..."
					rows={3}
				/>

				{serverError && (
					<p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
						{serverError}
					</p>
				)}

				<div className="flex flex-wrap items-center gap-3">
					<Button
						type="button"
						disabled={isPending}
						onClick={() => submitDecision("approved")}
						className="gap-2">
						{isPending ? (
							<Loader2 className="size-4 animate-spin" aria-hidden="true" />
						) : (
							<CheckCircle2 className="size-4" aria-hidden="true" />
						)}
						<span>Approve Proof</span>
					</Button>

					<Button
						type="button"
						variant="destructive"
						disabled={isPending}
						onClick={() => submitDecision("rejected")}
						className="gap-2">
						{isPending ? (
							<Loader2 className="size-4 animate-spin" aria-hidden="true" />
						) : (
							<XCircle className="size-4" aria-hidden="true" />
						)}
						<span>Reject Proof</span>
					</Button>
				</div>
			</div>
		</FormProvider>
	);
}
