import { db } from "@orm/client";
import { ilike } from "@orm/core";
import { tstzRangeSql } from "@orm/custom-types";
import {
	appointmentSearchFilterSchema,
	type Appointment,
	type AppointmentDecisionBody,
	type AppointmentDetails,
	type AppointmentInsertBody,
	type AppointmentSearchFilter,
	type AppointmentSearchFilterTSchema,
	type AppointmentSearchResult,
	type AppointmentUpdateBody,
} from "@schemas/appointment_models";
import type { InferOrderByMap, InferSearchFieldMap } from "@schemas/search_filters";
import type { TstzRange } from "@schemas/utility_types";
import { appointments } from "@tables/appointments";
import { properties } from "@tables/properties";
import { and, eq, inArray, isNull, or, sql } from "drizzle-orm";

import type { AppUser, AuthUser } from "@/auth/user_class";
import { BadRequestError, ConflictError, ForbiddenError } from "@/error_handler";

import {
	BaseService,
	checkIdExists,
	type BaseTable,
	type InsertPrepare,
	type SqlQuery,
} from "../base_service";
import { getPropertyExtraFields, mapPropertyRow } from "../properties/service";

type RawProperty = Parameters<typeof mapPropertyRow>[0];

function mapAppointmentRow<T extends { property: RawProperty }>(row: T) {
	return {
		...row,
		property: mapPropertyRow(row.property),
	};
}

function validateFutureSlot(slot: TstzRange, user: AuthUser, operation: string): void {
	const start = slot.start instanceof Date ? slot.start : new Date(slot.start);
	const end = slot.end instanceof Date ? slot.end : new Date(slot.end);

	if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
		throw BadRequestError("Appointment slot must have valid start and end timestamps", {
			user: user.errorContext,
			operation,
		});
	}

	if (start.getTime() >= end.getTime()) {
		throw BadRequestError("Appointment slot start time must be before end time", {
			user: user.errorContext,
			operation,
		});
	}

	if (start.getTime() <= Date.now()) {
		throw BadRequestError("Appointment slot must be scheduled in the future", {
			user: user.errorContext,
			operation,
		});
	}
}

class _AppointmentService extends BaseService<
	AppointmentInsertBody,
	AppointmentUpdateBody,
	Appointment,
	AppointmentDetails,
	AppointmentSearchResult,
	AppointmentSearchFilterTSchema,
	AppointmentSearchFilter
> {
	constructor() {
		super("appointments", appointmentSearchFilterSchema);
	}

	override get table(): BaseTable {
		return appointments;
	}

	override getSearchMap(query: string): InferSearchFieldMap<AppointmentSearchFilterTSchema> {
		return {
			requesterName: ilike(appointments.requesterName, query),
			requesterContact: ilike(appointments.requesterContact, query),
			note: ilike(appointments.note, query),
		};
	}

	override get orderFieldMap(): InferOrderByMap<AppointmentSearchFilterTSchema> {
		return {
			created_at: appointments.createdAt,
			updated_at: appointments.updatedAt,
			decided_at: appointments.decidedAt,
		};
	}

	private buildVisibilityCondition(user: AuthUser): SqlQuery {
		if (user.isAdmin()) {
			return undefined;
		}
		return or(
			eq(appointments.buyerId, user.id),
			sql`${appointments.propertyId} IN (SELECT id FROM properties WHERE seller_id = ${user.id})`,
		);
	}

	override async insertImpl(
		data: InsertPrepare<AppointmentInsertBody>,
		user: AuthUser,
	): Promise<void> {
		const operation = "insert appointments";

		const propertyExists = await checkIdExists(properties, data.propertyId);
		if (!propertyExists) {
			throw BadRequestError("Property not found", {
				user: user.errorContext,
				operation,
			});
		}

		const [property] = await db
			.select({ id: properties.id, sellerId: properties.sellerId })
			.from(properties)
			.where(and(eq(properties.id, data.propertyId), isNull(properties.deletedAt)))
			.limit(1);

		if (!property) {
			throw BadRequestError("Property not found", {
				user: user.errorContext,
				operation,
			});
		}

		if (property.sellerId === user.id) {
			throw BadRequestError("You cannot schedule an appointment for your own property", {
				user: user.errorContext,
				operation,
			});
		}

		validateFutureSlot(data.slot, user, operation);

		const [duplicate] = await db
			.select({ id: appointments.id })
			.from(appointments)
			.where(
				and(
					eq(appointments.propertyId, data.propertyId),
					eq(appointments.buyerId, user.id),
					inArray(appointments.status, ["pending", "approved"]),
					tstzRangeSql.isExactly(appointments.slot, data.slot),
				),
			)
			.limit(1);

		if (duplicate) {
			throw ConflictError(
				"You already have an active appointment for this property and time slot",
				{
					user: user.errorContext,
					operation,
				},
			);
		}

		await db.insert(appointments).values({
			id: data.id,
			createdAt: data.createdAt,
			updatedAt: data.updatedAt,
			propertyId: data.propertyId,
			buyerId: user.id,
			requesterName: data.requesterName,
			requesterContact: data.requesterContact,
			slot: data.slot,
			note: data.note ?? null,
			status: "pending",
			decidedAt: null,
		});
	}

	override async updateImpl(
		id: string,
		data: AppointmentUpdateBody,
		user: AuthUser,
	): Promise<void> {
		const operation = "update appointments";
		const existing = await this.selectById(id, user);

		if (existing.buyerId !== user.id && !user.isAdmin()) {
			throw ForbiddenError("You can only update your own appointments", {
				user: user.errorContext,
				operation,
			});
		}

		if (existing.status !== "pending") {
			throw BadRequestError("Only pending appointments can be updated", {
				user: user.errorContext,
				operation,
			});
		}

		if (data.slot !== undefined) {
			validateFutureSlot(data.slot, user, operation);
		}

		await db
			.update(appointments)
			.set({
				...(data.requesterName !== undefined ? { requesterName: data.requesterName } : {}),
				...(data.requesterContact !== undefined
					? { requesterContact: data.requesterContact }
					: {}),
				...(data.slot !== undefined ? { slot: data.slot } : {}),
				...(data.note !== undefined ? { note: data.note } : {}),
				updatedAt: new Date(),
			})
			.where(eq(appointments.id, id));
	}

	override async deleteImpl(id: string, user: AuthUser): Promise<void> {
		user.ensureAdmin({ operation: "delete appointments" });
		await db.delete(appointments).where(eq(appointments.id, id));
	}

	async cancel(id: string, user: AppUser): Promise<AppointmentDetails> {
		const operation = "cancel appointments";
		user.ensureLoggedIn({ operation });
		const existing = await this.selectById(id, user);

		if (existing.buyerId !== user.id && !user.isAdmin()) {
			throw ForbiddenError("You can only cancel your own appointments", {
				user: user.errorContext,
				operation,
			});
		}

		if (existing.status !== "pending" && existing.status !== "approved") {
			throw BadRequestError("Only pending or approved appointments can be cancelled", {
				user: user.errorContext,
				operation,
			});
		}

		await db
			.update(appointments)
			.set({
				status: "cancelled",
				updatedAt: new Date(),
			})
			.where(eq(appointments.id, id));

		return await this.selectById(id, user);
	}

	async decide(
		id: string,
		body: AppointmentDecisionBody,
		user: AppUser,
	): Promise<AppointmentDetails> {
		const operation = "decide appointments";
		user.ensureLoggedIn({ operation });
		const existing = await this.selectById(id, user);

		if (existing.property.sellerId !== user.id && !user.isAdmin()) {
			throw ForbiddenError(
				"Only the property seller or an admin can decide on this appointment",
				{
					user: user.errorContext,
					operation,
				},
			);
		}

		if (existing.status !== "pending") {
			throw BadRequestError("Only pending appointments can be approved or rejected", {
				user: user.errorContext,
				operation,
			});
		}

		const now = new Date();
		await db
			.update(appointments)
			.set({
				status: body.status,
				decidedAt: now,
				updatedAt: now,
			})
			.where(eq(appointments.id, id));

		return await this.selectById(id, user);
	}

	override async selectByIdImpl(
		id: string,
		user: AppUser,
		baseConditions: SqlQuery[] = [],
	): Promise<AppointmentDetails | undefined> {
		user.ensureLoggedIn({ operation: "select appointments" });
		const visibility = this.buildVisibilityCondition(user);

		const row = await db.query.appointments.findFirst({
			where: and(eq(appointments.id, id), visibility, ...baseConditions),
			with: {
				buyer: true,
				property: {
					extras: (fields) => getPropertyExtraFields(user, fields.id),
					with: {
						seller: true,
					},
				},
			},
		});

		return row ? mapAppointmentRow(row) : undefined;
	}

	override async search(
		filters: AppointmentSearchFilter,
		user: AppUser,
		baseConditions: SqlQuery[] = [],
	): Promise<AppointmentSearchResult> {
		user.ensureLoggedIn({ operation: "search appointments" });
		const visibility = this.buildVisibilityCondition(user);

		const conditions: SqlQuery[] = [
			visibility,
			...baseConditions,
			this.buildTimeRangeCondition(appointments.createdAt, filters.timeRange),
			filters.propertyId ? eq(appointments.propertyId, filters.propertyId) : undefined,
			filters.buyerId ? eq(appointments.buyerId, filters.buyerId) : undefined,
			filters.status ? eq(appointments.status, filters.status) : undefined,
		];

		const dbFilters = this.buildDbFilters(filters, conditions);

		const [rows, count] = await Promise.all([
			db.query.appointments.findMany({
				...dbFilters,
				with: {
					buyer: true,
					property: {
						extras: (fields) => getPropertyExtraFields(user, fields.id),
						with: {
							seller: true,
						},
					},
				},
			}),
			db.$count(appointments, dbFilters.where),
		]);

		const data = rows.map(mapAppointmentRow);
		const meta = this.getMeta(filters, count);
		return { data, meta };
	}
}

export const AppointmentService = new _AppointmentService();
