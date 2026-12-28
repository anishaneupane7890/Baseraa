"use client";

import { useEdenForm } from "@api/hooks/use-eden-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { zOwnershipTransferInsertBody } from "@models";
import { AlertCircle, FileCheck2, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";

import { ImagePicker } from "@/components/inputs/image/image-picker";
import { TextAreaInput } from "@/components/inputs/text-area-input";
import { Button } from "@/components/ui/button";
import { SellerService } from "@/lib/services/seller-service";

type SubmitTransferInput = z.input<typeof zOwnershipTransferInsertBody>;
type SubmitTransferOutput = z.output<typeof zOwnershipTransferInsertBody>;

export interface SubmitTransferFormProps {
	bookingId: string;
}

export function SubmitTransferForm({ bookingId }: SubmitTransferFormProps) {
	const router = useRouter();

	const form = useForm<SubmitTransferInput, unknown, SubmitTransferOutput>({
		resolver: zodResolver(zOwnershipTransferInsertBody),
		defaultValues: {
			bookingId,
			sellerProofImages: [],
			sellerNote: "",
		},
	});

	const { execute, isPending, serverError } = useEdenForm({
		form,
		onSubmit: async (data) => {
			return await SellerService.showTransfer({
				bookingId,
				sellerProofImages:
					data.sellerProofImages && data.sellerProofImages.length > 0
						? data.sellerProofImages
						: undefined,
				sellerNote: data.sellerNote?.trim() ? data.sellerNote.trim() : null,
			});
		},
		onSuccess: () => {
			toast.success("Ownership transfer proof submitted for admin review");
			form.reset({
				bookingId,
				sellerProofImages: [],
				sellerNote: "",
			});
			router.refresh();
		},
	});

	const rootError = serverError ?? form.formState.errors.root?.message;

	return (
		<details className="rounded-lg border border-border bg-muted/30 p-3">
			<summary className="cursor-pointer text-sm font-medium text-foreground">
				Submit Ownership Transfer Proof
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

					<ImagePicker
						name="sellerProofImages"
						control={form.control}
						label="Proof Documents (up to 10 images)"
						description="Upload clear photos of deed, registration receipt, or handover documents."
						multiple
						maxFiles={10}
					/>

					<TextAreaInput
						name="sellerNote"
						control={form.control}
						label="Seller Note (optional)"
						rows={3}
						placeholder="Add registration reference or handover details..."
						disabled={isPending}
					/>

					<div className="flex justify-end">
						<Button
							type="submit"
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
									<FileCheck2 className="mr-1.5 size-3.5" aria-hidden="true" />
									Submit Transfer Proof
								</>
							)}
						</Button>
					</div>
				</form>
			</FormProvider>
		</details>
	);
}
