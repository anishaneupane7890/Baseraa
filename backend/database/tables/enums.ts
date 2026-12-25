import { pgEnum } from "@orm/core";
import {
	possibleAppointmentStatuses,
	possibleAreaMeasures,
	possibleAvailabilityStatuses,
	possibleBlogCategories,
	possibleBlogStatuses,
	possibleDownPaymentModes,
	possibleEscrowDealStatuses,
	possibleEscrowTransferStatuses,
	possibleListingTypes,
	// possibleMediaTypes,
	possibleModerationStatuses,
	possiblePropertyCategories,
	possibleRentIntervals,
	possibleSellerDecisionStatuses,
} from "@schemas/enums";

export const propertyCategoryEnum = pgEnum("property_category", possiblePropertyCategories);

export const listingTypeEnum = pgEnum("listing_type", possibleListingTypes);

export const rentIntervalEnum = pgEnum("rent_interval", possibleRentIntervals);

export const areaMeasureEnum = pgEnum("area_measure", possibleAreaMeasures);

export const moderationStatusEnum = pgEnum("moderation_status", possibleModerationStatuses);

export const availabilityStatusEnum = pgEnum("availability_status", possibleAvailabilityStatuses);

// export const mediaTypeEnum = pgEnum("media_type", possibleMediaTypes);

export const appointmentStatusEnum = pgEnum("appointment_status", possibleAppointmentStatuses);

export const escrowTransferStatusEnum = pgEnum(
	"escrow_transfer_status",
	possibleEscrowTransferStatuses,
);

export const sellerDecisionStatusEnum = pgEnum(
	"seller_decision_status",
	possibleSellerDecisionStatuses,
);

export const escrowDealStatusEnum = pgEnum("escrow_deal_status", possibleEscrowDealStatuses);

export const downPaymentModeEnum = pgEnum("down_payment_mode", possibleDownPaymentModes);

export const blogCategoryEnum = pgEnum("blog_category", possibleBlogCategories);

export const blogStatusEnum = pgEnum("blog_status", possibleBlogStatuses);
