import Elysia, { t } from "elysia";

import { bookingReservationSchema } from "./booking_reservation_models";
import { propertySchema } from "./property_models";
import {
	buildOrderByFieldEnum,
	buildSearchFieldEnum,
	buildSearchFilterSchema,
} from "./search_filters";
import {
	baseInsertSchemaProperties,
	baseSelectSchemaProperties,
	booleanIndicator,
	buildUpdateSchema,
	dateTime,
	listOfObject,
	optional,
	positiveNumericValue,
	Ref,
	userProfileSchema,
	uuid,
	withPagination,
	type Infer,
} from "./utility_types";

export const propertyBookingInsertSchema = t.Object(
	{
		...baseInsertSchemaProperties,
		propertyId: uuid("property being booked with full payment"),
		reservationId: optional(uuid("existing reservation being upgraded to a full booking")),
		amountPaid: positiveNumericValue({
			description: "Full property amount paid by the buyer into Baseraa escrow",
		}),
		paymentReference: optional(
			t.String({
				maxLength: 120,
				description: "Bank or payment gateway transaction reference",
			}),
		),
	},
	{
		$id: "PropertyBookingInsertBody",
		description: "Payload to record a full property booking payment into escrow",
	},
);

export type PropertyBookingInsertBody = Infer<typeof propertyBookingInsertSchema>;

export const propertyBookingUpdateSchema = buildUpdateSchema(propertyBookingInsertSchema);
export type PropertyBookingUpdateBody = Infer<typeof propertyBookingUpdateSchema>;

export const propertyBookingSchema = t.Object(
	{
		...baseSelectSchemaProperties,
		buyerId: uuid("buyer who paid the full amount"),
		propertyId: uuid("booked property"),
		reservationId: optional(uuid("originating booking reservation")),
		amountPaid: positiveNumericValue({
			description: "Full property amount held in Baseraa escrow",
		}),
		paymentReference: optional(
			t.String({
				maxLength: 120,
				description: "Bank or payment gateway transaction reference",
			}),
		),
		cancelRequested: booleanIndicator("whether the buyer requested cancellation"),
		cancelRequestedAt: optional(dateTime("when cancellation was requested")),
		cancelReason: optional(
			t.String({ description: "Buyer's reason for cancellation request" }),
		),
		cancelledAt: optional(dateTime("when admin approved and finalized cancellation")),
		property: Ref(propertySchema),
		buyer: Ref(userProfileSchema),
	},
	{
		$id: "PropertyBooking",
		description: "A completed full-payment property booking held in Baseraa escrow",
	},
);

export type PropertyBooking = Infer<typeof propertyBookingSchema>;

export const propertyBookingListSchema = listOfObject(propertyBookingSchema);

export const propertyBookingDetailsSchema = t.Object(
	{
		...propertyBookingSchema.properties,
		reservation: optional(Ref(bookingReservationSchema)),
	},
	{
		$id: "PropertyBookingDetails",
		description:
			"Full details of a property booking including optional originating reservation",
	},
);

export type PropertyBookingDetails = Infer<typeof propertyBookingDetailsSchema>;

export const propertyBookingSearchResultSchema = withPagination(propertyBookingSchema);
export type PropertyBookingSearchResult = Infer<typeof propertyBookingSearchResultSchema>;

export const propertyBookingSearchFields = ["paymentReference"] as const;
export type PropertyBookingSearchFields = (typeof propertyBookingSearchFields)[number];

export const propertyBookingOrderByFields = ["created_at", "amount_paid"] as const;
export type PropertyBookingOrderByFields = (typeof propertyBookingOrderByFields)[number];

export const propertyBookingSearchFieldSchema = buildSearchFieldEnum(propertyBookingSearchFields, {
	itemName: "propertyBooking",
});

export const propertyBookingOrderByFieldSchema = buildOrderByFieldEnum(
	propertyBookingOrderByFields,
	{
		itemName: "propertyBooking",
	},
);

const _propertyBookingSearchFilterSchema = buildSearchFilterSchema({
	itemName: "propertyBooking",
	searchFields: propertyBookingSearchFieldSchema,
	orderByFields: propertyBookingOrderByFieldSchema,
});

export const propertyBookingSearchFilterSchema = t.Object(
	{
		..._propertyBookingSearchFilterSchema.properties,
		propertyId: optional(uuid("filter bookings by property")),
	},
	{
		$id: "PropertyBookingSearchFilter",
		title: "PropertyBookingSearchFilter",
		description: "Search filter for PropertyBooking",
	},
);

export type PropertyBookingSearchFilter = Infer<typeof propertyBookingSearchFilterSchema>;
export type PropertyBookingSearchFilterTSchema = typeof propertyBookingSearchFilterSchema;

export const bookingCancelRequestSchema = t.Object(
	{
		reason: t.String({
			minLength: 5,
			maxLength: 1000,
			description: "Reason for requesting booking cancellation",
		}),
	},
	{
		$id: "BookingCancelRequestBody",
		description: "Payload for a buyer to request cancellation of a full property booking",
	},
);

export type BookingCancelRequestBody = Infer<typeof bookingCancelRequestSchema>;

export const propertyBookingElysiaModels = new Elysia({
	name: "property-booking-models",
}).model({
	PropertyBookingInsertBody: propertyBookingInsertSchema,
	PropertyBookingUpdateBody: propertyBookingUpdateSchema,
	PropertyBooking: propertyBookingSchema,
	PropertyBookingList: propertyBookingListSchema,
	PropertyBookingDetails: propertyBookingDetailsSchema,
	PropertyBookingSearchResult: propertyBookingSearchResultSchema,
	PropertyBookingSearchFilter: propertyBookingSearchFilterSchema,
	PropertyBookingSearchField: propertyBookingSearchFieldSchema,
	PropertyBookingSortField: propertyBookingOrderByFieldSchema,
	BookingCancelRequestBody: bookingCancelRequestSchema,
});
