import Elysia, { t } from "elysia";

export const possibleAreaMeasures = [
	"kattha",
	"meter",
	"acre",
	"sq_ft",
	"sq_m",
	"ropani",
	"aana",
	"dhur",
] as const;
export type AreaMeasure = (typeof possibleAreaMeasures)[number];
export const areaMeasureSchema = t.UnionEnum(possibleAreaMeasures, {
	$id: "AreaMeasure",
	default: undefined,
});

export const possiblePropertyCategories = ["home", "land", "apartment"] as const;
export type PropertyCategory = (typeof possiblePropertyCategories)[number];
export const propertyCategorySchema = t.UnionEnum(possiblePropertyCategories, {
	$id: "PropertyCategory",
	default: undefined,
});

export const possibleListingTypes = ["sale", "rent"] as const;
export type ListingType = (typeof possibleListingTypes)[number];
export const listingTypeSchema = t.UnionEnum(possibleListingTypes, {
	$id: "ListingType",
	default: undefined,
});

export const possibleRentIntervals = ["monthly", "yearly"] as const;
export type RentInterval = (typeof possibleRentIntervals)[number];
export const rentIntervalSchema = t.UnionEnum(possibleRentIntervals, {
	$id: "RentInterval",
	default: undefined,
});

export const possibleModerationStatuses = ["pending", "approved", "rejected"] as const;
export type ModerationStatus = (typeof possibleModerationStatuses)[number];
export const moderationStatusSchema = t.UnionEnum(possibleModerationStatuses, {
	$id: "ModerationStatus",
	default: undefined,
});

export const possiblePropertyStatuses = [
	"available",
	"booked",
	"sold",
	//  "rented" // renting is not allowed as discussed
] as const;
export type PropertyStatus = (typeof possiblePropertyStatuses)[number];
export const propertyStatusSchema = t.UnionEnum(possiblePropertyStatuses, {
	$id: "PropertyStatus",
	default: undefined,
});

// export const possibleMediaTypes = ["photo", "video"] as const;
// export type MediaType = (typeof possibleMediaTypes)[number];
// export const mediaTypeSchema = t.UnionEnum(possibleMediaTypes, {
// 	$id: "MediaType",
// });

export const possibleBookingStatuses = ["reserved", "booked", "cancelled"] as const;
export type BookingStatus = (typeof possibleBookingStatuses)[number];
export const bookingStatusSchema = t.UnionEnum(possibleBookingStatuses, {
	$id: "BookingStatus",
	default: undefined,
});

export const possibleAppointmentStatuses = [
	"pending",
	"approved",
	"rejected",
	"cancelled",
] as const;
export type AppointmentStatus = (typeof possibleAppointmentStatuses)[number];
export const appointmentStatusSchema = t.UnionEnum(possibleAppointmentStatuses, {
	$id: "AppointmentStatus",
	default: undefined,
});

export const possibleEscrowTransferStatuses = [
	"pending",
	"verified",
	"failed",
	"refunded",
] as const;
export type EscrowTransferStatus = (typeof possibleEscrowTransferStatuses)[number];
export const escrowTransferStatusSchema = t.UnionEnum(possibleEscrowTransferStatuses, {
	$id: "EscrowTransferStatus",
	default: undefined,
});

export const possibleSellerDecisionStatuses = ["pending", "approved", "rejected"] as const;
export type SellerDecisionStatus = (typeof possibleSellerDecisionStatuses)[number];
export const sellerDecisionStatusSchema = t.UnionEnum(possibleSellerDecisionStatuses, {
	$id: "SellerDecisionStatus",
	default: undefined,
});

export const possibleEscrowDealStatuses = [
	"active",
	"completed",
	"rejected",
	"expired",
	"cancelled",
] as const;
export type EscrowDealStatus = (typeof possibleEscrowDealStatuses)[number];
export const escrowDealStatusSchema = t.UnionEnum(possibleEscrowDealStatuses, {
	$id: "EscrowDealStatus",
	default: undefined,
});

export const possibleDownPaymentModes = ["percent", "amount"] as const;
export type DownPaymentMode = (typeof possibleDownPaymentModes)[number];
export const downPaymentModeSchema = t.UnionEnum(possibleDownPaymentModes, {
	$id: "DownPaymentMode",
	default: undefined,
});

export const possibleBlogCategories = [
	"market_trends",
	"property_deals",
	"buyer_guides",
	"financing",
] as const;
export type BlogCategory = (typeof possibleBlogCategories)[number];
export const blogCategorySchema = t.UnionEnum(possibleBlogCategories, {
	$id: "BlogCategory",
	default: undefined,
});

export const possibleBlogStatuses = ["draft", "published"] as const;
export type BlogStatus = (typeof possibleBlogStatuses)[number];
export const blogStatusSchema = t.UnionEnum(possibleBlogStatuses, {
	$id: "BlogStatus",
	default: undefined,
});

export const enumElysiaModels = new Elysia({
	name: "enum-models",
}).model({
	AreaMeasure: areaMeasureSchema,
	PropertyCategory: propertyCategorySchema,
	ListingType: listingTypeSchema,
	RentInterval: rentIntervalSchema,
	ModerationStatus: moderationStatusSchema,
	PropertyStatus: propertyStatusSchema,
	// MediaType: mediaTypeSchema,
	AppointmentStatus: appointmentStatusSchema,
	EscrowTransferStatus: escrowTransferStatusSchema,
	SellerDecisionStatus: sellerDecisionStatusSchema,
	EscrowDealStatus: escrowDealStatusSchema,
	DownPaymentMode: downPaymentModeSchema,
	BlogCategory: blogCategorySchema,
	BlogStatus: blogStatusSchema,

	BookingStatus: bookingStatusSchema,
});
