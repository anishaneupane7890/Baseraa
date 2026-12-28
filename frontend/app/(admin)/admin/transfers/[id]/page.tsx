import { ArrowLeft, CheckCircle2, Clock, ShieldCheck } from "lucide-react";
import Link from "next/link";

import { ReleasePayoutForm } from "@/components/admin/release-payout-form";
import { TransferReviewActions } from "@/components/admin/transfer-review-actions";
import { ImageGallery } from "@/components/image/image-gallery";
import { fetchOwnershipTransferById } from "@/lib/services/ownership-transfer-service";
import { cn } from "@/lib/utils";

function formatDate(value?: string | Date | null) {
	if (!value) return "—";
	return new Date(value).toLocaleString();
}

export default async function AdminTransferDetailPage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const { id } = await params;
	const transfer = await fetchOwnershipTransferById(id);
	const [featuredProof, ...additionalProofs] = transfer.sellerProofImages;

	const canAdminReview = transfer.adminStatus === "pending";
	const canReleasePayout =
		transfer.adminStatus === "approved" && transfer.buyerVerified && !transfer.payoutReleased;

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<Link
						href="/admin/transfers"
						className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">
						<ArrowLeft className="size-3.5" aria-hidden="true" />
						<span>Back to Ownership Transfers</span>
					</Link>
					<h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground">
						{transfer.booking.property.title}
					</h1>
					<p className="mt-0.5 text-sm text-muted-foreground">
						Transfer ID: <span className="font-mono text-xs">{transfer.id}</span>
					</p>
				</div>

				<span
					className={cn(
						"inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold capitalize",
						transfer.adminStatus === "approved" &&
							"bg-status-resolved text-status-resolved-foreground",
						transfer.adminStatus === "rejected" && "bg-destructive/15 text-destructive",
						transfer.adminStatus === "pending" &&
							"bg-status-pending text-status-pending-foreground",
					)}>
					<ShieldCheck className="size-3.5" aria-hidden="true" />
					<span>Admin: {transfer.adminStatus}</span>
				</span>
			</div>

			{/* Parties & Booking Summary */}
			<div className="grid gap-4 md:grid-cols-3">
				<div className="rounded-xl border border-border bg-card p-4 shadow-(--shadow-card)">
					<p className="text-xs font-medium text-muted-foreground">Property</p>
					<Link
						href={`/properties/${transfer.booking.property.id}`}
						className="mt-1 block text-sm font-semibold text-foreground hover:text-primary">
						{transfer.booking.property.title}
					</Link>
					<p className="mt-0.5 text-xs text-muted-foreground">
						{transfer.booking.property.locality}, {transfer.booking.property.city}
					</p>
				</div>

				<div className="rounded-xl border border-border bg-card p-4 shadow-(--shadow-card)">
					<p className="text-xs font-medium text-muted-foreground">Buyer</p>
					<p className="mt-1 text-sm font-semibold text-foreground">
						{transfer.booking.buyer.name}
					</p>
					<p className="mt-0.5 text-xs text-muted-foreground">
						Escrow Paid: {transfer.booking.property.currencyCode}{" "}
						{transfer.booking.amountPaid.toLocaleString()}
					</p>
				</div>

				<div className="rounded-xl border border-border bg-card p-4 shadow-(--shadow-card)">
					<p className="text-xs font-medium text-muted-foreground">Seller</p>
					<p className="mt-1 text-sm font-semibold text-foreground">
						{transfer.booking.property.seller.name}
					</p>
					<p className="mt-0.5 text-xs text-muted-foreground">
						Submitted: {formatDate(transfer.sellerVerifiedAt)}
					</p>
				</div>
			</div>

			{/* Seller Handover Note & Proof Images */}
			<section className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
				<div>
					<h2 className="font-display text-base font-semibold text-foreground">
						Seller Proof Documents &amp; Handover Note
					</h2>
					<p className="mt-1 text-sm text-muted-foreground">
						{transfer.sellerNote || "No seller note provided."}
					</p>
				</div>

				{featuredProof ? (
					<ImageGallery
						featuredImage={featuredProof}
						additionalImages={additionalProofs}
					/>
				) : (
					<div className="rounded-lg border border-dashed border-border bg-muted/30 p-6 text-center text-xs text-muted-foreground">
						No proof images were attached by the seller.
					</div>
				)}
			</section>

			{/* Audit Trail */}
			<section className="space-y-3 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
				<h2 className="font-display text-base font-semibold text-foreground">
					Verification &amp; Payout Audit Trail
				</h2>
				<dl className="grid gap-3 text-sm sm:grid-cols-2">
					<div className="rounded-lg bg-muted/40 p-3">
						<dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
							<CheckCircle2 className="size-3.5 text-primary" aria-hidden="true" />
							<span>Admin Review</span>
						</dt>
						<dd className="mt-1 font-medium capitalize text-foreground">
							{transfer.adminStatus}
							{transfer.adminReviewer ? ` by ${transfer.adminReviewer.name}` : ""}
						</dd>
						<p className="mt-0.5 text-xs text-muted-foreground">
							{formatDate(transfer.adminReviewedAt)}
						</p>
						{transfer.adminNote && (
							<p className="mt-1 text-xs text-foreground">{transfer.adminNote}</p>
						)}
					</div>

					<div className="rounded-lg bg-muted/40 p-3">
						<dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
							<Clock className="size-3.5 text-primary" aria-hidden="true" />
							<span>Buyer Confirmation</span>
						</dt>
						<dd className="mt-1 font-medium text-foreground">
							{transfer.buyerVerified
								? "Verified by Buyer"
								: "Pending Buyer Verification"}
						</dd>
						<p className="mt-0.5 text-xs text-muted-foreground">
							{formatDate(transfer.buyerVerifiedAt)}
						</p>
						{transfer.buyerNote && (
							<p className="mt-1 text-xs text-foreground">{transfer.buyerNote}</p>
						)}
					</div>

					<div className="rounded-lg bg-muted/40 p-3 sm:col-span-2">
						<dt className="text-xs font-medium text-muted-foreground">Escrow Payout</dt>
						<dd className="mt-1 font-medium text-foreground">
							{transfer.payoutReleased
								? `Released (${transfer.payoutReference ?? "No reference"})`
								: "Not yet released"}
						</dd>
						<p className="mt-0.5 text-xs text-muted-foreground">
							{transfer.payoutReleased
								? `Released at ${formatDate(transfer.payoutReleasedAt)}${
										transfer.payoutReleaser
											? ` by ${transfer.payoutReleaser.name}`
											: ""
									}`
								: "Payout unlocks once admin approves proof and buyer confirms receipt."}
						</p>
					</div>
				</dl>
			</section>

			{/* Interactive Client Islands */}
			{canAdminReview && <TransferReviewActions transferId={transfer.id} />}
			{canReleasePayout && <ReleasePayoutForm transferId={transfer.id} />}
		</div>
	);
}
