import Elysia, { t } from "elysia";

import { moderationStatusSchema } from "./enums";
import { propertyBookingSchema } from "./property_booking_models";
import {
	buildOrderByFieldEnum,
	buildSearchFieldEnum,
	buildSearchFilterSchema,
} from "./search_filters";
import {
	baseInsertSchemaProperties,
	baseSelectSchemaProperties,
	booleanIndicator,
	dateTime,
	listOfObject,
	multipleImageInsert,
	multipleImageSelect,
	optional,
	Ref,
	userProfileSchema,
	uuid,
	withPagination,
	type Infer,
} from "./utility_types";

export const ownershipTransferInsertSchema = t.Object(
	{
		...baseInsertSchemaProperties,
		bookingId: uuid("property booking whose ownership transfer is being tracked"),
		sellerProofImages: optional(multipleImageInsert("ownership transfer proof", 0)),
		sellerNote: optional(
			t.String({
				maxLength: 2000,
				description: "Optional seller note regarding deed or ownership handover",
			}),
		),
	},
	{
		$id: "OwnershipTransferInsertBody",
		description: "Payload for the seller to submit ownership transfer verification",
	},
);

export type OwnershipTransferInsertBody = Infer<typeof ownershipTransferInsertSchema>;

export const ownershipTransferUpdateSchema = t.Object(
	{
		sellerVerified: optional(
			booleanIndicator("seller confirms ownership has been transferred"),
		),
		sellerProofImages: optional(multipleImageInsert("ownership transfer proof", 0)),
		sellerNote: optional(
			t.String({
				maxLength: 2000,
				description: "Seller note regarding deed or ownership handover",
			}),
		),
		buyerVerified: optional(booleanIndicator("buyer confirms receipt of property ownership")),
		buyerNote: optional(
			t.String({
				maxLength: 2000,
				description: "Buyer note confirming ownership transfer",
			}),
		),
		payoutReleased: optional(
			booleanIndicator("admin confirms escrowed funds have been released to the seller"),
		),
		payoutReference: optional(
			t.String({
				maxLength: 120,
				description: "Payout bank transfer reference recorded by admin",
			}),
		),
	},
	{
		$id: "OwnershipTransferUpdateBody",
		title: "OwnershipTransferUpdateBody",
		description: "Payload to update seller verification, buyer verification, or payout release",
	},
);

export type OwnershipTransferUpdateBody = Infer<typeof ownershipTransferUpdateSchema>;

export const ownershipTransferSchema = t.Object(
	{
		...baseSelectSchemaProperties,
		bookingId: uuid("property booking"),
		sellerVerified: booleanIndicator("whether the seller has verified ownership transfer"),
		sellerVerifiedAt: optional(dateTime("when the seller verified ownership transfer")),
		sellerProofImages: multipleImageSelect("ownership transfer proof"),
		sellerNote: optional(t.String({ description: "Seller handover note" })),
		adminStatus: Ref(moderationStatusSchema),
		adminReviewedAt: optional(dateTime("when an admin reviewed the ownership transfer proof")),
		adminReviewedBy: optional(uuid("admin who reviewed the ownership transfer proof")),
		adminNote: optional(t.String({ description: "Admin review note" })),
		buyerVerified: booleanIndicator("whether the buyer has verified ownership receipt"),
		buyerVerifiedAt: optional(dateTime("when the buyer verified ownership receipt")),
		buyerNote: optional(t.String({ description: "Buyer confirmation note" })),
		payoutReleased: booleanIndicator("whether Baseraa has released funds to the seller"),
		payoutReleasedAt: optional(dateTime("when payout was released to the seller")),
		payoutReleasedBy: optional(uuid("admin who released the payout")),
		payoutReference: optional(t.String({ description: "Payout transfer reference" })),
		booking: Ref(propertyBookingSchema),
		adminReviewer: optional(Ref(userProfileSchema)),
		payoutReleaser: optional(Ref(userProfileSchema)),
	},
	{
		$id: "OwnershipTransfer",
		description: "Dual-party ownership transfer verification and escrow payout record",
	},
);

export type OwnershipTransfer = Infer<typeof ownershipTransferSchema>;

export const ownershipTransferListSchema = listOfObject(ownershipTransferSchema);

export const ownershipTransferDetailsSchema = t.Object(
	{
		...ownershipTransferSchema.properties,
	},
	{
		$id: "OwnershipTransferDetails",
		description: "Full details of an ownership transfer and escrow payout record",
	},
);

export type OwnershipTransferDetails = Infer<typeof ownershipTransferDetailsSchema>;

export const ownershipTransferSearchResultSchema = withPagination(ownershipTransferSchema);
export type OwnershipTransferSearchResult = Infer<typeof ownershipTransferSearchResultSchema>;

export const ownershipTransferSearchFields = ["payoutReference"] as const;
export type OwnershipTransferSearchFields = (typeof ownershipTransferSearchFields)[number];

export const ownershipTransferOrderByFields = ["created_at", "payout_released_at"] as const;
export type OwnershipTransferOrderByFields = (typeof ownershipTransferOrderByFields)[number];

export const ownershipTransferSearchFieldSchema = buildSearchFieldEnum(
	ownershipTransferSearchFields,
	{
		itemName: "ownershipTransfer",
	},
);

export const ownershipTransferOrderByFieldSchema = buildOrderByFieldEnum(
	ownershipTransferOrderByFields,
	{
		itemName: "ownershipTransfer",
	},
);

const _ownershipTransferSearchFilterSchema = buildSearchFilterSchema({
	itemName: "ownershipTransfer",
	searchFields: ownershipTransferSearchFieldSchema,
	orderByFields: ownershipTransferOrderByFieldSchema,
});

export const ownershipTransferSearchFilterSchema = t.Object(
	{
		..._ownershipTransferSearchFilterSchema.properties,
		sellerVerified: optional(booleanIndicator("filter by seller verification status")),
		adminStatus: optional(Ref(moderationStatusSchema)),
		buyerVerified: optional(booleanIndicator("filter by buyer verification status")),
		payoutReleased: optional(booleanIndicator("filter by payout release status")),
	},
	{
		$id: "OwnershipTransferSearchFilter",
		title: "OwnershipTransferSearchFilter",
		description: "Search filter for OwnershipTransfer",
	},
);

export type OwnershipTransferSearchFilter = Infer<typeof ownershipTransferSearchFilterSchema>;
export type OwnershipTransferSearchFilterTSchema = typeof ownershipTransferSearchFilterSchema;

export const adminTransferReviewSchema = t.Object(
	{
		status: t.UnionEnum(["approved", "rejected"], {
			description: "Admin review decision on the seller's ownership transfer proof",
		}),
		note: optional(
			t.String({
				maxLength: 2000,
				description: "Optional admin review note",
			}),
		),
	},
	{
		$id: "AdminTransferReviewBody",
		description: "Payload for admin to approve or reject seller ownership transfer proof",
	},
);

export type AdminTransferReviewBody = Infer<typeof adminTransferReviewSchema>;

export const buyerTransferApprovalSchema = t.Object(
	{
		note: optional(
			t.String({
				maxLength: 2000,
				description: "Optional buyer confirmation note",
			}),
		),
	},
	{
		$id: "BuyerTransferApprovalBody",
		description: "Payload for the buyer to approve property ownership transfer",
	},
);

export type BuyerTransferApprovalBody = Infer<typeof buyerTransferApprovalSchema>;

export const adminPayoutReleaseSchema = t.Object(
	{
		payoutReference: t.String({
			minLength: 3,
			maxLength: 120,
			description: "Bank or payout transfer reference",
		}),
	},
	{
		$id: "AdminPayoutReleaseBody",
		description: "Payload for admin to release escrowed funds to the seller",
	},
);

export type AdminPayoutReleaseBody = Infer<typeof adminPayoutReleaseSchema>;

export const ownershipTransferElysiaModels = new Elysia({
	name: "ownership-transfer-models",
}).model({
	OwnershipTransferInsertBody: ownershipTransferInsertSchema,
	OwnershipTransferUpdateBody: ownershipTransferUpdateSchema,
	OwnershipTransfer: ownershipTransferSchema,
	OwnershipTransferList: ownershipTransferListSchema,
	OwnershipTransferDetails: ownershipTransferDetailsSchema,
	OwnershipTransferSearchResult: ownershipTransferSearchResultSchema,
	OwnershipTransferSearchFilter: ownershipTransferSearchFilterSchema,
	OwnershipTransferSearchField: ownershipTransferSearchFieldSchema,
	OwnershipTransferSortField: ownershipTransferOrderByFieldSchema,
	AdminTransferReviewBody: adminTransferReviewSchema,
	BuyerTransferApprovalBody: buyerTransferApprovalSchema,
	AdminPayoutReleaseBody: adminPayoutReleaseSchema,
});
