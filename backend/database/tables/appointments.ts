import {
	check,
	foreignKey,
	getBaseColumns,
	index,
	pgTable,
	text,
	timestamp,
	uniqueIndex,
	uuid,
	varchar,
} from "@orm/core";
import { tstzrange, tstzRangeSql } from "@orm/custom-types";
import { sql } from "drizzle-orm";

import { user } from "./auth";
import { appointmentStatusEnum } from "./enums";
import { properties } from "./properties";

export const appointments = pgTable(
	"appointments",
	{
		...getBaseColumns(),
		propertyId: uuid("property_id").notNull(),
		buyerId: uuid("buyer_id").notNull(),
		requesterName: varchar("requester_name", { length: 120 }).notNull(),
		requesterContact: varchar("requester_contact", { length: 255 }).notNull(),
		slot: tstzrange("slot").notNull(),
		note: text("note"),
		status: appointmentStatusEnum("status").notNull().default("pending"),
		decidedAt: timestamp("decided_at", { withTimezone: true }),
	},
	(t) => [
		foreignKey({
			name: "fk_appointments_property",
			columns: [t.propertyId],
			foreignColumns: [properties.id],
		}).onDelete("restrict"),
		foreignKey({
			name: "fk_appointments_buyer",
			columns: [t.buyerId],
			foreignColumns: [user.id],
		}).onDelete("restrict"),
		check("ck_appointments_slot", tstzRangeSql.validBoundsCheck("slot")),
		uniqueIndex("uq_idx_appointments_active_slot")
			.on(t.propertyId, t.buyerId, t.slot)
			.where(sql`${t.status} IN ('pending', 'approved')`),
		index("idx_appointments_buyer").on(t.buyerId, t.slot),
		index("idx_appointments_property_status").on(t.propertyId, t.status, t.slot),
	],
);

export type AppointmentDbInsert = typeof appointments.$inferInsert;
export type AppointmentDbSelect = typeof appointments.$inferSelect;
export type AppointmentDbUpdate = Partial<AppointmentDbInsert>;
