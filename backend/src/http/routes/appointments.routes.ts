import { Elysia } from "elysia";
import { AppointmentSelectSchema } from "../../db/typebox";
import type { HttpDependencies } from "../plugins";
import {
  DecideAppointmentInputSchema,
  IdParamSchema,
  ListAppointmentsFilterSchema,
  PaginatedAppointmentsResponseSchema,
  ScheduleAppointmentInputSchema,
  StandardErrorResponses,
} from "../schemas";

export function createAppointmentsRoutes(deps: HttpDependencies) {
  return new Elysia({
    name: "baseraa.routes.appointments",
    prefix: "/api/v1/appointments",
  })
    .use(deps.authPlugin)
    .post(
      "/",
      async ({ actor, body, set }) => {
        const appointment = await deps.services.appointments.schedule(
          actor,
          body,
        );
        set.status = 201;
        return appointment;
      },
      {
        requireAuth: true,
        body: ScheduleAppointmentInputSchema,
        response: {
          201: AppointmentSelectSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Appointments"],
          summary: "Schedule a property site-visit appointment",
        },
      },
    )
    .get(
      "/buyer",
      ({ actor, query }) =>
        deps.services.appointments.listForBuyer(actor, query),
      {
        requireAuth: true,
        query: ListAppointmentsFilterSchema,
        response: {
          200: PaginatedAppointmentsResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Appointments"],
          summary: "List appointments requested by the current buyer",
        },
      },
    )
    .get(
      "/seller",
      ({ actor, query }) =>
        deps.services.appointments.listForSeller(actor, query),
      {
        requireAuth: true,
        query: ListAppointmentsFilterSchema,
        response: {
          200: PaginatedAppointmentsResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Appointments"],
          summary: "List incoming appointments for the seller's listings",
        },
      },
    )
    .patch(
      "/:id/decision",
      ({ actor, params, body }) =>
        deps.services.appointments.decide(actor, params.id, body),
      {
        requireAuth: true,
        params: IdParamSchema,
        body: DecideAppointmentInputSchema,
        response: {
          200: AppointmentSelectSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Appointments"],
          summary: "Approve or reject an appointment request",
        },
      },
    )
    .post(
      "/:id/cancel",
      ({ actor, params }) => deps.services.appointments.cancel(actor, params.id),
      {
        requireAuth: true,
        params: IdParamSchema,
        response: {
          200: AppointmentSelectSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Appointments"],
          summary: "Cancel a pending or approved appointment",
        },
      },
    );
}
