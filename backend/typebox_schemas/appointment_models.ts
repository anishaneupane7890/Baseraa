import Elysia, { t } from "elysia";

import { appointmentStatusSchema } from "./enums";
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
	Ref,
	tstzRangeSchema,
	userProfileSchema,
	uuid,
	withPagination,
	type Infer,
} from "./utility_types";

export const appointmentInsertSchema = t.Object(
	{
		...baseInsertSchemaProperties,
		propertyId: uuid("property for the site visit appointment"),
		requesterName: t.String({
			minLength: 1,
			maxLength: 120,
			description: "Full name of the person requesting the site visit",
			error: "Requester name must be between 1 and 120 characters",
		}),
		requesterContact: t.String({
			minLength: 1,
			maxLength: 255,
			description: "Contact phone number or email for the site visit",
			error: "Requester contact must be between 1 and 255 characters",
		}),
		slot: Ref(tstzRangeSchema),
		note: optional(
			t.String({
				maxLength: 1000,
				description: "Optional note or questions for the seller",
			}),
		),
	},
	{
		$id: "AppointmentInsertBody",
		description: "Payload to schedule a site visit appointment for a property",
	},
);

export type AppointmentInsertBody = Infer<typeof appointmentInsertSchema>;

export const appointmentUpdateSchema = buildUpdateSchema(
	t.Object(
		{
			...baseInsertSchemaProperties,
			requesterName: t.String({
				minLength: 1,
				maxLength: 120,
				description: "Updated requester name",
			}),
			requesterContact: t.String({
				minLength: 1,
				maxLength: 255,
				description: "Updated requester contact",
			}),
			slot: Ref(tstzRangeSchema),
			note: optional(
				t.String({
					maxLength: 1000,
					description: "Updated note for the seller",
				}),
			),
		},
		{ $id: "AppointmentEditable" },
	),
	{ $id: "AppointmentUpdateBody", title: "AppointmentUpdateBody" },
);

export type AppointmentUpdateBody = Infer<typeof appointmentUpdateSchema>;

export const appointmentDecisionSchema = t.Object(
	{
		status: t.UnionEnum(["approved", "rejected"] as const, {
			description: "Seller or admin decision on the site visit appointment",
			error: "Decision status must be either 'approved' or 'rejected'",
		}),
	},
	{
		$id: "AppointmentDecisionBody",
		description: "Payload for a property seller or admin to approve or reject an appointment",
	},
);

export type AppointmentDecisionBody = Infer<typeof appointmentDecisionSchema>;

export const appointmentSchema = t.Object(
	{
		...baseSelectSchemaProperties,
		propertyId: uuid("property for the site visit appointment"),
		buyerId: uuid("buyer who requested the site visit appointment"),
		requesterName: t.String({
			description: "Full name of the requester",
		}),
		requesterContact: t.String({
			description: "Contact details of the requester",
		}),
		slot: Ref(tstzRangeSchema),
		note: optional(
			t.String({
				description: "Optional note from the requester",
			}),
		),
		status: Ref(appointmentStatusSchema),
		decidedAt: optional(dateTime("when the appointment was approved or rejected")),
	},
	{
		$id: "Appointment",
		description: "A site visit appointment scheduled by a buyer for a property",
	},
);

export type Appointment = Infer<typeof appointmentSchema>;

export const appointmentListSchema = listOfObject(appointmentSchema);

export const appointmentDetailsSchema = t.Object(
	{
		...appointmentSchema.properties,
		buyer: Ref(userProfileSchema),
		property: Ref(propertySchema),
	},
	{
		$id: "AppointmentDetails",
		description: "Full details of a site visit appointment including buyer and property",
	},
);

export type AppointmentDetails = Infer<typeof appointmentDetailsSchema>;

export const appointmentSearchResultSchema = withPagination(appointmentDetailsSchema);
export type AppointmentSearchResult = Infer<typeof appointmentSearchResultSchema>;

export const appointmentSearchFields = ["requesterName", "requesterContact", "note"] as const;
export type AppointmentSearchFields = (typeof appointmentSearchFields)[number];

export const appointmentOrderByFields = ["created_at", "updated_at", "decided_at"] as const;
export type AppointmentOrderByFields = (typeof appointmentOrderByFields)[number];

export const appointmentSearchFieldSchema = buildSearchFieldEnum(appointmentSearchFields, {
	itemName: "appointment",
});

export const appointmentOrderByFieldSchema = buildOrderByFieldEnum(appointmentOrderByFields, {
	itemName: "appointment",
});

const _appointmentSearchFilterSchema = buildSearchFilterSchema({
	itemName: "appointment",
	searchFields: appointmentSearchFieldSchema,
	orderByFields: appointmentOrderByFieldSchema,
});

export const appointmentSearchFilterSchema = t.Object(
	{
		..._appointmentSearchFilterSchema.properties,
		propertyId: optional(uuid("filter appointments by property")),
		buyerId: optional(uuid("filter appointments by buyer")),
		status: optional(Ref(appointmentStatusSchema)),
	},
	{
		$id: "AppointmentSearchFilter",
		title: "AppointmentSearchFilter",
		description: "Search filter for Appointment",
	},
);

export type AppointmentSearchFilter = Infer<typeof appointmentSearchFilterSchema>;
export type AppointmentSearchFilterTSchema = typeof appointmentSearchFilterSchema;

export const appointmentElysiaModels = new Elysia({
	name: "appointment-models",
}).model({
	AppointmentInsertBody: appointmentInsertSchema,
	AppointmentUpdateBody: appointmentUpdateSchema,
	AppointmentDecisionBody: appointmentDecisionSchema,
	Appointment: appointmentSchema,
	AppointmentList: appointmentListSchema,
	AppointmentDetails: appointmentDetailsSchema,
	AppointmentSearchResult: appointmentSearchResultSchema,
	AppointmentSearchFilter: appointmentSearchFilterSchema,
	AppointmentSearchField: appointmentSearchFieldSchema,
	AppointmentSortField: appointmentOrderByFieldSchema,
});
