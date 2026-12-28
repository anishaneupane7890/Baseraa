import { afterAll, beforeAll, describe, expect, it } from "bun:test";

import { db } from "@orm/client";
import { appointments } from "@tables/appointments";
import { user } from "@tables/auth";
import { properties } from "@tables/properties";
import { inArray } from "drizzle-orm";

import type { AuthSession } from "@/auth/typebox-types";
import { AuthUser, SuperUser } from "@/auth/user_class";
import { AppointmentService } from "@/features/appointments/service";
import { BuyerService } from "@/features/buyer/service";
import { SellerService } from "@/features/seller/service";

function makeSession(id: string, email: string, name: string, role: "user" | "admin"): AuthSession {
	const now = new Date();
	return {
		user: {
			id,
			email,
			name,
			role,
			emailVerified: true,
			image: null,
			createdAt: now,
			updatedAt: now,
		},
		session: {
			id: crypto.randomUUID(),
			userId: id,
			token: `test-token-${id}`,
			expiresAt: new Date(now.getTime() + 60 * 60 * 1000),
			createdAt: now,
			updatedAt: now,
			ipAddress: null,
			userAgent: null,
		},
	};
}

function futureSlot(hoursFromNow: number, durationHours = 1) {
	const start = new Date(Date.now() + hoursFromNow * 60 * 60 * 1000);
	const end = new Date(start.getTime() + durationHours * 60 * 60 * 1000);
	return { start, end };
}

describe("Site Visit Appointments", () => {
	const suffix = crypto.randomUUID().slice(0, 8);
	const sellerId = crypto.randomUUID();
	const buyerId = crypto.randomUUID();
	const otherUserId = crypto.randomUUID();
	const adminId = crypto.randomUUID();
	const propertyId = crypto.randomUUID();

	const sellerUser = new AuthUser(
		makeSession(sellerId, `appt-seller-${suffix}@test.local`, "Appt Seller", "user"),
	);
	const buyerUser = new AuthUser(
		makeSession(buyerId, `appt-buyer-${suffix}@test.local`, "Appt Buyer", "user"),
	);
	const otherUser = new AuthUser(
		makeSession(otherUserId, `appt-other-${suffix}@test.local`, "Appt Other", "user"),
	);
	const adminUser = new SuperUser(
		makeSession(adminId, `appt-admin-${suffix}@test.local`, "Appt Admin", "admin"),
	);

	const createdAppointmentIds: string[] = [];

	beforeAll(async () => {
		await db.insert(user).values([
			{
				id: sellerId,
				name: "Appt Seller",
				email: `appt-seller-${suffix}@test.local`,
				role: "user",
				emailVerified: true,
			},
			{
				id: buyerId,
				name: "Appt Buyer",
				email: `appt-buyer-${suffix}@test.local`,
				role: "user",
				emailVerified: true,
			},
			{
				id: otherUserId,
				name: "Appt Other",
				email: `appt-other-${suffix}@test.local`,
				role: "user",
				emailVerified: true,
			},
			{
				id: adminId,
				name: "Appt Admin",
				email: `appt-admin-${suffix}@test.local`,
				role: "admin",
				emailVerified: true,
			},
		]);

		await db.insert(properties).values({
			id: propertyId,
			sellerId,
			title: `Appointment Test Property ${suffix}`,
			description: "Property for site visit appointment tests",
			category: "home",
			currencyCode: "NPR",
			price: "8500000.00",
			bookingFeeAmount: "100000.00",
			addressLine: "Lazimpat Road 12",
			locality: "Lazimpat",
			city: "Kathmandu",
			location: [27.7172, 85.324],
			status: "available",
		});
	});

	afterAll(async () => {
		if (createdAppointmentIds.length > 0) {
			await db.delete(appointments).where(inArray(appointments.id, createdAppointmentIds));
		}
		await db.delete(properties).where(inArray(properties.id, [propertyId]));
		await db.delete(user).where(inArray(user.id, [sellerId, buyerId, otherUserId, adminId]));
	});

	it("rejects booking for a non-existent property", async () => {
		await expect(
			AppointmentService.insert(
				{
					propertyId: crypto.randomUUID(),
					requesterName: "Appt Buyer",
					requesterContact: "9800000001",
					slot: futureSlot(24),
					note: "Looking forward to visiting",
				},
				buyerUser,
			),
		).rejects.toThrow(/Property not found/);
	});

	it("forbids seller from booking an appointment on their own property", async () => {
		await expect(
			AppointmentService.insert(
				{
					propertyId,
					requesterName: "Appt Seller",
					requesterContact: "9800000002",
					slot: futureSlot(24),
				},
				sellerUser,
			),
		).rejects.toThrow(/own property/);
	});

	it("rejects past or inverted appointment slots", async () => {
		const pastStart = new Date(Date.now() - 2 * 60 * 60 * 1000);
		const pastEnd = new Date(Date.now() - 1 * 60 * 60 * 1000);

		await expect(
			AppointmentService.insert(
				{
					propertyId,
					requesterName: "Appt Buyer",
					requesterContact: "9800000001",
					slot: { start: pastStart, end: pastEnd },
				},
				buyerUser,
			),
		).rejects.toThrow(/future/);

		const validFuture = futureSlot(24);
		await expect(
			AppointmentService.insert(
				{
					propertyId,
					requesterName: "Appt Buyer",
					requesterContact: "9800000001",
					slot: { start: validFuture.end, end: validFuture.start },
				},
				buyerUser,
			),
		).rejects.toThrow(/before end time/);
	});

	it("creates an appointment, enforces duplicate active slot conflict, and scopes visibility", async () => {
		const slot = futureSlot(48);
		const created = await AppointmentService.insert(
			{
				propertyId,
				requesterName: "Appt Buyer",
				requesterContact: "9800000001",
				slot,
				note: "Morning visit preferred",
			},
			buyerUser,
		);
		createdAppointmentIds.push(created.id);

		expect(created.status).toBe("pending");
		expect(created.decidedAt).toBeNull();
		expect(created.buyerId).toBe(buyerId);
		expect(created.propertyId).toBe(propertyId);

		// Duplicate active slot should throw ConflictError
		await expect(
			AppointmentService.insert(
				{
					propertyId,
					requesterName: "Appt Buyer",
					requesterContact: "9800000001",
					slot,
				},
				buyerUser,
			),
		).rejects.toThrow(/already have an active appointment/);

		// Buyer sees own appointment
		const buyerView = await AppointmentService.selectById(created.id, buyerUser);
		expect(buyerView.id).toBe(created.id);

		// Seller sees appointment on their property
		const sellerView = await AppointmentService.selectById(created.id, sellerUser);
		expect(sellerView.id).toBe(created.id);

		// Admin sees all appointments
		const adminView = await AppointmentService.selectById(created.id, adminUser);
		expect(adminView.id).toBe(created.id);

		// Unrelated user cannot view appointment
		await expect(AppointmentService.selectById(created.id, otherUser)).rejects.toThrow();

		const otherList = await AppointmentService.search({ propertyId }, otherUser);
		expect(otherList.data.length).toBe(0);
	});

	it("supports seller decision (approve) and buyer cancellation via facades", async () => {
		const slot = futureSlot(72);
		const created = await AppointmentService.insert(
			{
				propertyId,
				requesterName: "Appt Buyer",
				requesterContact: "9800000001",
				slot,
			},
			buyerUser,
		);
		createdAppointmentIds.push(created.id);

		// Buyer cannot decide on appointment
		await expect(
			AppointmentService.decide(created.id, { status: "approved" }, buyerUser),
		).rejects.toThrow(/property seller or an admin/);

		// Seller lists via seller facade
		const sellerList = await SellerService.listAppointments({ propertyId }, sellerUser);
		expect(sellerList.data.some((item) => item.id === created.id)).toBe(true);

		// Seller approves via seller facade
		const approved = await SellerService.decideAppointment(
			created.id,
			{ status: "approved" },
			sellerUser,
		);
		expect(approved.status).toBe("approved");
		expect(approved.decidedAt).not.toBeNull();

		// Buyer lists via buyer facade
		const buyerList = await BuyerService.listAppointments({ propertyId }, buyerUser);
		expect(buyerList.data.some((item) => item.id === created.id)).toBe(true);

		// Seller cannot cancel buyer's appointment
		await expect(AppointmentService.cancel(created.id, sellerUser)).rejects.toThrow(
			/cancel your own appointments/,
		);

		// Buyer cancels via buyer facade
		const cancelled = await BuyerService.cancelAppointment(created.id, buyerUser);
		expect(cancelled.status).toBe("cancelled");
	});

	it("allows admin-only delete and rejects non-admin delete", async () => {
		const slot = futureSlot(96);
		const created = await AppointmentService.insert(
			{
				propertyId,
				requesterName: "Appt Buyer",
				requesterContact: "9800000001",
				slot,
			},
			buyerUser,
		);
		createdAppointmentIds.push(created.id);

		await expect(AppointmentService.delete(created.id, buyerUser)).rejects.toThrow();
		await expect(AppointmentService.delete(created.id, sellerUser)).rejects.toThrow();

		const deleted = await AppointmentService.delete(created.id, adminUser);
		expect(deleted.success).toBe(true);
	});
});
