"use client";

import { useEdenForm } from "@api/hooks/use-eden-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { zAdminPayoutReleaseBody } from "@models";
import { Banknote, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";

import TextInput from "@/components/inputs/keyboard-inputs/text-input";
import { Button } from "@/components/ui/button";
import { OwnershipTransfersService } from "@/lib/services/ownership-transfer-service";

type PayoutFormInput = z.input<typeof zAdminPayoutReleaseBody>;
type PayoutFormOutput = z.output<typeof zAdminPayoutReleaseBody>;

export interface ReleasePayoutFormProps {
	transferId: string;
}

export function ReleasePayoutForm({ transferId }: ReleasePayoutFormProps) {
	const router = useRouter();

	const form = useForm<PayoutFormInput, unknown, PayoutFormOutput>({
		resolver: zodResolver(zAdminPayoutReleaseBody),
		defaultValues: {
			payoutReference: "",
		},
	});

	const { execute, isPending, serverError } = useEdenForm({
		form,
		onSubmit: async (values) => {
			return await OwnershipTransfersService.releasePayout(transferId, values);
		},
		onSuccess: () => {
			toast.success("Escrow payout released to seller.");
			router.refresh();
		},
	});

	return (
		<FormProvider {...form}>
			<form
				onSubmit={execute}
				className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
				<div>
					<h2 className="font-display text-base font-semibold text-foreground">
						Release Escrow Payout
					</h2>
					<p className="mt-0.5 text-xs text-muted-foreground">
						Both admin review and buyer confirmation are complete. Enter the bank
						transfer reference to release funds to the seller.
					</p>
				</div>

				<TextInput
					name="payoutReference"
					control={form.control}
					label="Payout Transfer Reference"
					placeholder="e.g. NCHL-2026-009812"
				/>

				{serverError && (
					<p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
						{serverError}
					</p>
				)}

				<Button type="submit" disabled={isPending} className="gap-2">
					{isPending ? (
						<Loader2 className="size-4 animate-spin" aria-hidden="true" />
					) : (
						<Banknote className="size-4" aria-hidden="true" />
					)}
					<span>Release Payout</span>
				</Button>
			</form>
		</FormProvider>
	);
}
