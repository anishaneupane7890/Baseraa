import { and, asc, desc, eq, inArray, isNull, ne, sql, type SQL } from "drizzle-orm";
import { t, type Static } from "elysia";
import {
  appointments,
  bookingReservations,
  properties,
  users,
  type Appointment,
} from "../db/schema";
import {
  AppointmentStatusSchema,
  DateStringSchema,
  TimeStringSchema,
  UuidSchema,
  varcharSchema,
} from "../db/typebox";
import {
  Errors,
  buildPaginatedResult,
  isPgErrorCode,
  normalizePagination,
  resolveServiceContext,
  validateSchema,
  type Actor,
  type PaginatedResult,
  type ResolvedServiceContext,
  type ServiceContext,
} from "./shared";

export const ScheduleAppointmentInputSchema = t.Object({
  propertyId: UuidSchema,
  requesterName: varcharSchema(120),
  requesterContact: varcharSchema(255),
  preferredDate: DateStringSchema,
  slotStart: TimeStringSchema,
  slotEnd: TimeStringSchema,
  note: t.Optional(t.Nullable(t.String({ maxLength: 2000 }))),
});
export type ScheduleAppointmentInput = Static<
  typeof ScheduleAppointmentInputSchema
>;

export const DecideAppointmentInputSchema = t.Object({
  status: t.UnionEnum(["approved", "rejected"] as const, {
    default: undefined,
  }),
});
export type DecideAppointmentInput = Static<typeof DecideAppointmentInputSchema>;

export const ListAppointmentsFilterSchema = t.Object({
  propertyId: t.Optional(UuidSchema),
  status: t.Optional(AppointmentStatusSchema),
  page: t.Optional(t.Integer({ minimum: 1 })),
  pageSize: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
});
export type ListAppointmentsFilter = Static<typeof ListAppointmentsFilterSchema>;

export interface AppointmentWithProperty {
  appointment: Appointment;
  property: {
    id: string;
    listingCode: string;
    slug: string;
    title: string;
    city: string;
    locality: string;
    sellerId: string;
  };
  buyerSummary: {
    id: string;
    accountCode: string;
    fullName: string;
  };
}

function normalizeTimeToSeconds(value: string): string {
  const [hh = "00", mm = "00", ss = "00"] = value.split(":");
  const sec = ss.split(".")[0] ?? "00";
  return `${hh.padStart(2, "0")}:${mm.padStart(2, "0")}:${sec.padStart(2, "0")}`;
}

export class AppointmentsService {
  private readonly ctx: ResolvedServiceContext;

  constructor(ctx?: ServiceContext) {
    this.ctx = resolveServiceContext(ctx);
  }

  /**
   * Schedules a property site visit. Any authenticated user (except the owner)
   * can book an appointment prior to paying a booking fee.
   */
  async schedule(
    actor: Actor,
    input: ScheduleAppointmentInput,
  ): Promise<Appointment> {
    const data = validateSchema(ScheduleAppointmentInputSchema, input);
    const startNorm = normalizeTimeToSeconds(data.slotStart);
    const endNorm = normalizeTimeToSeconds(data.slotEnd);

    if (endNorm <= startNorm) {
      throw Errors.validation("slotEnd must be later than slotStart");
    }

    const now = this.ctx.clock();
    const todayIso = now.toISOString().slice(0, 10);
    if (data.preferredDate < todayIso) {
      throw Errors.validation("preferredDate cannot be in the past");
    }

    const [property] = await this.ctx.db
      .select()
      .from(properties)
      .where(
        and(eq(properties.id, data.propertyId), isNull(properties.deletedAt)),
      )
      .limit(1);

    if (!property || property.moderationStatus !== "approved") {
      throw Errors.notFound("Property listing not found");
    }

    if (property.sellerId === actor.id) {
      throw Errors.forbidden("Owners cannot book visit appointments on their own listing");
    }

    if (property.availabilityStatus === "sold" || property.availabilityStatus === "rented") {
      throw Errors.precondition(
        `Cannot schedule a visit for a property that is already ${property.availabilityStatus}`,
      );
    }

    if (property.availabilityStatus === "reserved") {
      const myReservation = await this.ctx.db
        .select({ id: bookingReservations.id })
        .from(bookingReservations)
        .where(
          and(
            eq(bookingReservations.propertyId, property.id),
            eq(bookingReservations.buyerId, actor.id),
            eq(bookingReservations.dealStatus, "active"),
            eq(bookingReservations.transferStatus, "verified"),
          ),
        )
        .limit(1);

      if (myReservation.length === 0) {
        throw Errors.conflict(
          "Property is currently reserved by another buyer in escrow",
        );
      }
    }

    // Prevent overlapping approved appointments on the same property and date
    const approvedSameDay = await this.ctx.db
      .select({
        id: appointments.id,
        slotStart: appointments.slotStart,
        slotEnd: appointments.slotEnd,
      })
      .from(appointments)
      .where(
        and(
          eq(appointments.propertyId, property.id),
          eq(appointments.preferredDate, data.preferredDate),
          eq(appointments.status, "approved"),
        ),
      );

    for (const slot of approvedSameDay) {
      const existingStart = normalizeTimeToSeconds(slot.slotStart);
      const existingEnd = normalizeTimeToSeconds(slot.slotEnd);
      if (startNorm < existingEnd && endNorm > existingStart) {
        throw Errors.conflict(
          "This time slot overlaps an already-approved appointment for this property",
        );
      }
    }

    try {
      const [created] = await this.ctx.db
        .insert(appointments)
        .values({
          propertyId: property.id,
          buyerId: actor.id,
          requesterName: data.requesterName.trim(),
          requesterContact: data.requesterContact.trim(),
          preferredDate: data.preferredDate,
          slotStart: startNorm,
          slotEnd: endNorm,
          note: data.note?.trim() || null,
          status: "pending",
          createdAt: now,
          updatedAt: now,
        })
        .returning();

      if (!created) {
        throw new Error("Failed to create appointment");
      }
      return created;
    } catch (err) {
      if (isPgErrorCode(err, "23505")) {
        throw Errors.conflict(
          "You already have an active appointment request for this date and start time",
        );
      }
      throw err;
    }
  }

  async decide(
    actor: Actor,
    appointmentId: string,
    input: DecideAppointmentInput,
  ): Promise<Appointment> {
    validateSchema(UuidSchema, appointmentId);
    const data = validateSchema(DecideAppointmentInputSchema, input);

    const now = this.ctx.clock();

    return this.ctx.db.transaction(async (tx) => {
      const [row] = await tx
        .select({
          appointment: appointments,
          sellerId: properties.sellerId,
        })
        .from(appointments)
        .innerJoin(properties, eq(appointments.propertyId, properties.id))
        .where(eq(appointments.id, appointmentId))
        .limit(1);

      if (!row) {
        throw Errors.notFound("Appointment not found");
      }

      if (actor.role !== "admin" && actor.id !== row.sellerId) {
        throw Errors.forbidden("Only the property owner or an admin can decide this appointment");
      }

      if (row.appointment.status !== "pending") {
        throw Errors.conflict(
          `Appointment is already '${row.appointment.status}'`,
        );
      }

      if (data.status === "approved") {
        const startNorm = normalizeTimeToSeconds(row.appointment.slotStart);
        const endNorm = normalizeTimeToSeconds(row.appointment.slotEnd);

        const approvedOthers = await tx
          .select({
            id: appointments.id,
            slotStart: appointments.slotStart,
            slotEnd: appointments.slotEnd,
          })
          .from(appointments)
          .where(
            and(
              eq(appointments.propertyId, row.appointment.propertyId),
              eq(appointments.preferredDate, row.appointment.preferredDate),
              eq(appointments.status, "approved"),
              ne(appointments.id, row.appointment.id),
            ),
          );

        for (const other of approvedOthers) {
          const otherStart = normalizeTimeToSeconds(other.slotStart);
          const otherEnd = normalizeTimeToSeconds(other.slotEnd);
          if (startNorm < otherEnd && endNorm > otherStart) {
            throw Errors.conflict(
              "Cannot approve because another appointment is already approved for an overlapping slot",
            );
          }
        }
      }

      const [updated] = await tx
        .update(appointments)
        .set({
          status: data.status,
          decidedAt: now,
          updatedAt: now,
        })
        .where(eq(appointments.id, appointmentId))
        .returning();

      if (!updated) {
        throw Errors.notFound("Appointment not found");
      }
      return updated;
    });
  }

  async cancel(actor: Actor, appointmentId: string): Promise<Appointment> {
    validateSchema(UuidSchema, appointmentId);
    const now = this.ctx.clock();

    const [existing] = await this.ctx.db
      .select()
      .from(appointments)
      .where(eq(appointments.id, appointmentId))
      .limit(1);

    if (!existing) {
      throw Errors.notFound("Appointment not found");
    }

    if (actor.role !== "admin" && actor.id !== existing.buyerId) {
      throw Errors.forbidden("Only the requester or an admin can cancel this appointment");
    }

    if (existing.status !== "pending" && existing.status !== "approved") {
      throw Errors.conflict(
        `Cannot cancel an appointment with status '${existing.status}'`,
      );
    }

    const [updated] = await this.ctx.db
      .update(appointments)
      .set({ status: "cancelled", updatedAt: now })
      .where(eq(appointments.id, appointmentId))
      .returning();

    if (!updated) {
      throw Errors.notFound("Appointment not found");
    }
    return updated;
  }

  async listForBuyer(
    actor: Actor,
    filters?: ListAppointmentsFilter,
  ): Promise<PaginatedResult<AppointmentWithProperty>> {
    const parsed = validateSchema(ListAppointmentsFilterSchema, filters ?? {});
    const { page, pageSize, offset } = normalizePagination(parsed);

    const conditions: SQL[] = [eq(appointments.buyerId, actor.id)];
    if (parsed.propertyId) {
      conditions.push(eq(appointments.propertyId, parsed.propertyId));
    }
    if (parsed.status) {
      conditions.push(eq(appointments.status, parsed.status));
    }

    return this.queryAppointments(
      and(...conditions)!,
      [desc(appointments.preferredDate), desc(appointments.slotStart)],
      page,
      pageSize,
      offset,
    );
  }

  async listForSeller(
    actor: Actor,
    filters?: ListAppointmentsFilter,
  ): Promise<PaginatedResult<AppointmentWithProperty>> {
    const parsed = validateSchema(ListAppointmentsFilterSchema, filters ?? {});
    const { page, pageSize, offset } = normalizePagination(parsed);

    const conditions: SQL[] =
      actor.role === "admin" ? [] : [eq(properties.sellerId, actor.id)];
    if (parsed.propertyId) {
      conditions.push(eq(appointments.propertyId, parsed.propertyId));
    }
    if (parsed.status) {
      conditions.push(eq(appointments.status, parsed.status));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    return this.queryAppointments(
      whereClause,
      [asc(appointments.preferredDate), asc(appointments.slotStart)],
      page,
      pageSize,
      offset,
    );
  }

  private async queryAppointments(
    whereClause: SQL | undefined,
    orderByCols: SQL[],
    page: number,
    pageSize: number,
    offset: number,
  ): Promise<PaginatedResult<AppointmentWithProperty>> {
    const [countRow] = await this.ctx.db
      .select({ count: sql<number>`count(*)::int` })
      .from(appointments)
      .innerJoin(properties, eq(appointments.propertyId, properties.id))
      .where(whereClause);

    const total = countRow?.count ?? 0;
    if (total === 0) {
      return buildPaginatedResult([], 0, page, pageSize);
    }

    const rows = await this.ctx.db
      .select({
        appointment: appointments,
        property: {
          id: properties.id,
          listingCode: properties.listingCode,
          slug: properties.slug,
          title: properties.title,
          city: properties.city,
          locality: properties.locality,
          sellerId: properties.sellerId,
        },
        buyerSummary: {
          id: users.id,
          accountCode: users.accountCode,
          fullName: users.fullName,
        },
      })
      .from(appointments)
      .innerJoin(properties, eq(appointments.propertyId, properties.id))
      .innerJoin(users, eq(appointments.buyerId, users.id))
      .where(whereClause)
      .orderBy(...orderByCols)
      .limit(pageSize)
      .offset(offset);

    return buildPaginatedResult(rows, total, page, pageSize);
  }
}

export function createAppointmentsService(
  ctx?: ServiceContext,
): AppointmentsService {
  return new AppointmentsService(ctx);
}
