import Elysia, { t } from "elysia";

import { bookingStatusSchema } from "./enums";
import { propertySchema } from "./property_models";
import {
	buildOrderByFieldEnum,
	buildSearchFieldEnum,
	buildSearchFilterSchema,
} from "./search_filters";
import {
	baseInsertSchemaProperties,
	baseSelectSchemaProperties,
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

export const bookingReservationInsertSchema = t.Object(
	{
		...baseInsertSchemaProperties,
		propertyId: uuid("property being reserved"),
		proposedMeetingTime: dateTime("proposed meeting time with the seller"),
		bookingPricePaid: positiveNumericValue({
			description: "Reservation fee paid by the buyer to hold the property",
		}),
	},
	{
		$id: "BookingReservationInsertBody",
		description: "Payload to reserve a property by paying the reservation fee",
	},
);

export type BookingReservationInsertBody = Infer<typeof bookingReservationInsertSchema>;

export const bookingReservationUpdateSchema = buildUpdateSchema(
	t.Object(
		{
			...baseInsertSchemaProperties,
			proposedMeetingTime: dateTime("updated meeting time with the seller"),
			bookingStatus: Ref(bookingStatusSchema),
		},
		{ $id: "BookingReservationEditable" },
	),
	{ $id: "BookingReservationUpdateBody", title: "BookingReservationUpdateBody" },
);

export type BookingReservationUpdateBody = Infer<typeof bookingReservationUpdateSchema>;

export const bookingReservationSchema = t.Object(
	{
		...baseSelectSchemaProperties,
		buyerId: uuid("buyer who reserved the property"),
		propertyId: uuid("reserved property"),
		proposedMeetingTime: dateTime("proposed meeting time with the seller"),
		bookingPricePaid: positiveNumericValue({
			description: "Reservation fee paid by the buyer",
		}),
		bookingStatus: Ref(bookingStatusSchema),
		cancelledAt: optional(dateTime("when the reservation was cancelled")),
		refundedAt: optional(dateTime("when the full reservation refund was completed")),
		property: Ref(propertySchema),
		buyer: Ref(userProfileSchema),
	},
	{
		$id: "BookingReservation",
		description: "A property reservation created after paying the reservation fee",
	},
);

export type BookingReservation = Infer<typeof bookingReservationSchema>;

export const bookingReservationListSchema = listOfObject(bookingReservationSchema);

export const bookingReservationDetailsSchema = t.Object(
	{
		...bookingReservationSchema.properties,
	},
	{
		$id: "BookingReservationDetails",
		description: "Full details of a property booking reservation",
	},
);

export type BookingReservationDetails = Infer<typeof bookingReservationDetailsSchema>;

export const bookingReservationSearchResultSchema = withPagination(bookingReservationSchema);
export type BookingReservationSearchResult = Infer<typeof bookingReservationSearchResultSchema>;

export const bookingReservationSearchFields = ["propertyId"] as const;
export type BookingReservationSearchFields = (typeof bookingReservationSearchFields)[number];

export const bookingReservationOrderByFields = ["created_at", "proposed_meeting_time"] as const;
export type BookingReservationOrderByFields = (typeof bookingReservationOrderByFields)[number];

export const bookingReservationSearchFieldSchema = buildSearchFieldEnum(
	bookingReservationSearchFields,
	{
		itemName: "bookingReservation",
	},
);

export const bookingReservationOrderByFieldSchema = buildOrderByFieldEnum(
	bookingReservationOrderByFields,
	{
		itemName: "bookingReservation",
	},
);

const _bookingReservationSearchFilterSchema = buildSearchFilterSchema({
	itemName: "bookingReservation",
	searchFields: bookingReservationSearchFieldSchema,
	orderByFields: bookingReservationOrderByFieldSchema,
});

export const bookingReservationSearchFilterSchema = t.Object(
	{
		..._bookingReservationSearchFilterSchema.properties,
		bookingStatus: optional(Ref(bookingStatusSchema)),
		propertyId: optional(uuid("filter reservations by property")),
	},
	{
		$id: "BookingReservationSearchFilter",
		title: "BookingReservationSearchFilter",
		description: "Search filter for BookingReservation",
	},
);

export type BookingReservationSearchFilter = Infer<typeof bookingReservationSearchFilterSchema>;
export type BookingReservationSearchFilterTSchema = typeof bookingReservationSearchFilterSchema;

export const bookingReservationElysiaModels = new Elysia({
	name: "booking-reservation-models",
}).model({
	BookingReservationInsertBody: bookingReservationInsertSchema,
	BookingReservationUpdateBody: bookingReservationUpdateSchema,
	BookingReservation: bookingReservationSchema,
	BookingReservationList: bookingReservationListSchema,
	BookingReservationDetails: bookingReservationDetailsSchema,
	BookingReservationSearchResult: bookingReservationSearchResultSchema,
	BookingReservationSearchFilter: bookingReservationSearchFilterSchema,
	BookingReservationSearchField: bookingReservationSearchFieldSchema,
	BookingReservationSortField: bookingReservationOrderByFieldSchema,
});
