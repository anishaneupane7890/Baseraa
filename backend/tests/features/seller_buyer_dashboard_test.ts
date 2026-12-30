import { afterAll, beforeAll, describe, expect, it } from "bun:test";

import { db } from "@orm/client";
import { elysiaModels } from "@schemas/elysia_models";
import { appointments } from "@tables/appointments";
import { user } from "@tables/auth";
import { bookingReservations } from "@tables/buyer_seller";
import { properties } from "@tables/properties";
import { eq, inArray } from "drizzle-orm";
import Elysia from "elysia";

import type { AuthSession } from "@/auth/typebox-types";
import { AuthUser, SuperUser } from "@/auth/user_class";
import { propertyRoutes } from "@/features/properties/routes";
import { PropertyService } from "@/features/properties/service";

const app = new Elysia({ normalize: "typebox" }).use(propertyRoutes);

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

describe("Seller/Buyer Dashboard Search & Property Edit Locks", () => {
	const suffix = crypto.randomUUID().slice(0, 8);
	const sellerId = crypto.randomUUID();
	const buyerId = crypto.randomUUID();
	const adminId = crypto.randomUUID();

	const aptAvailableId = crypto.randomUUID();
	const landBookedId = crypto.randomUUID();
	const homeSoldId = crypto.randomUUID();
	const reservationCancelledId = crypto.randomUUID();
	const appointmentApprovedId = crypto.randomUUID();

	const sellerUser = new AuthUser(
		makeSession(sellerId, `seller-dash-${suffix}@test.local`, "Dash Seller", "user"),
	);
	const adminUser = new SuperUser(
		makeSession(adminId, `admin-dash-${suffix}@test.local`, "Dash Admin", "admin"),
	);

	const createdPropertyIds = [aptAvailableId, landBookedId, homeSoldId];
	const createdUserIds = [sellerId, buyerId, adminId];

	const basePhotos = [
		"properties/test/p1.webp",
		"properties/test/p2.webp",
		"properties/test/p3.webp",
		"properties/test/p4.webp",
		"properties/test/p5.webp",
		"properties/test/p6.webp",
	];

	beforeAll(async () => {
		const now = new Date();
		await db.insert(user).values([
			{
				id: sellerId,
				name: "Dash Seller",
				email: `seller-dash-${suffix}@test.local`,
				emailVerified: true,
				role: "user",
				createdAt: now,
				updatedAt: now,
			},
			{
				id: buyerId,
				name: "Dash Buyer",
				email: `buyer-dash-${suffix}@test.local`,
				emailVerified: true,
				role: "user",
				createdAt: now,
				updatedAt: now,
			},
			{
				id: adminId,
				name: "Dash Admin",
				email: `admin-dash-${suffix}@test.local`,
				emailVerified: true,
				role: "admin",
				createdAt: now,
				updatedAt: now,
			},
		]);

		await db.insert(properties).values([
			{
				id: aptAvailableId,
				sellerId,
				title: `Apartment Available ${suffix}`,
				description: "A modern apartment listing for dashboard search filter testing.",
				category: "apartment",
				currencyCode: "NPR",
				price: "18000000",
				bookingFeeAmount: "50000",
				bedrooms: 3,
				bathrooms: 2,
				builtAreaSqft: "1400",
				addressLine: "Ward 2, Lazimpat",
				locality: "Lazimpat",
				city: "Kathmandu",
				location: [27.7215, 85.3206],
				status: "available",
				photos: basePhotos,
				video: "properties/test/tour.mp4",
				createdAt: now,
				updatedAt: now,
			},
			{
				id: landBookedId,
				sellerId,
				title: `Land Booked ${suffix}`,
				description: "A booked land parcel that must remain locked from seller edits.",
				category: "land",
				currencyCode: "NPR",
				price: "12000000",
				bookingFeeAmount: "40000",
				plotAreaValue: "6",
				plotAreaUnit: "aana",
				plotAreaSqft: "2053.5",
				addressLine: "Ward 5, Bhaisepati",
				locality: "Bhaisepati",
				city: "Lalitpur",
				location: [27.6588, 85.3025],
				status: "booked",
				photos: basePhotos.slice(0, 5),
				createdAt: now,
				updatedAt: now,
			},
			{
				id: homeSoldId,
				sellerId,
				title: `Home Sold ${suffix}`,
				description: "A sold home listing that must remain locked from seller edits.",
				category: "home",
				currencyCode: "NPR",
				price: "32000000",
				bookingFeeAmount: "100000",
				bedrooms: 4,
				bathrooms: 3,
				builtAreaSqft: "2400",
				addressLine: "Ward 4, Budhanilkantha",
				locality: "Budhanilkantha",
				city: "Kathmandu",
				location: [27.7654, 85.3653],
				status: "sold",
				photos: basePhotos.slice(0, 5),
				createdAt: now,
				updatedAt: now,
			},
		]);

		const futureStart = new Date(Date.now() + 24 * 60 * 60 * 1000);
		const futureEnd = new Date(futureStart.getTime() + 60 * 60 * 1000);

		await db.insert(bookingReservations).values({
			id: reservationCancelledId,
			buyerId,
			propertyId: aptAvailableId,
			proposedMeetingTime: futureStart,
			bookingPricePaid: "50000",
			bookingStatus: "cancelled",
			cancelledAt: now,
			createdAt: now,
			updatedAt: now,
		});

		await db.insert(appointments).values({
			id: appointmentApprovedId,
			propertyId: aptAvailableId,
			buyerId,
			requesterName: "Dash Buyer",
			requesterContact: "9800000000",
			slot: { start: futureStart, end: futureEnd },
			status: "approved",
			decidedAt: now,
			createdAt: now,
			updatedAt: now,
		});
	});

	afterAll(async () => {
		await db.delete(appointments).where(eq(appointments.id, appointmentApprovedId));
		await db
			.delete(bookingReservations)
			.where(eq(bookingReservations.id, reservationCancelledId));
		await db.delete(properties).where(inArray(properties.id, createdPropertyIds));
		await db.delete(user).where(inArray(user.id, createdUserIds));
	});

	it("does not silently default omitted category/status enum filters on GET /properties", async () => {
		const res = await app.handle(
			new Request(`http://localhost/properties?page=1&limit=50&searchQuery=${suffix}`),
		);
		expect(res.status).toBe(200);
		const json = (await res.json()) as {
			data: Array<{ id: string; category: string; status: string }>;
		};
		const ids = json.data.map((p) => p.id);

		expect(ids).toContain(aptAvailableId);
		expect(ids).toContain(landBookedId);
		expect(ids).toContain(homeSoldId);
	});

	it("still filters by category and status when explicitly requested", async () => {
		const res = await app.handle(
			new Request(
				`http://localhost/properties?page=1&limit=50&searchQuery=${suffix}&category=apartment&status=available`,
			),
		);
		expect(res.status).toBe(200);
		const json = (await res.json()) as { data: Array<{ id: string }> };
		expect(json.data.map((p) => p.id)).toEqual([aptAvailableId]);
	});

	it("forbids non-admin seller from editing or deleting booked/sold properties, but allows admin", async () => {
		await expect(
			PropertyService.update(landBookedId, { title: "Should Fail Booked" }, sellerUser),
		).rejects.toThrow("Cannot edit a property that is already booked or sold");

		await expect(
			PropertyService.update(homeSoldId, { title: "Should Fail Sold" }, sellerUser),
		).rejects.toThrow("Cannot edit a property that is already booked or sold");

		await expect(PropertyService.delete(landBookedId, sellerUser)).rejects.toThrow(
			"Cannot delete a property that is already booked or sold",
		);

		const adminUpdated = await PropertyService.update(
			landBookedId,
			{ title: `Land Booked Admin Updated ${suffix}` },
			adminUser,
		);
		expect(adminUpdated.title).toBe(`Land Booked Admin Updated ${suffix}`);
	});

	it("enforces 5-10 photo bounds on incremental photo removal and allows removing video", async () => {
		await expect(
			PropertyService.update(
				aptAvailableId,
				{ removedPhotos: [basePhotos[0]!, basePhotos[1]!] },
				sellerUser,
			),
		).rejects.toThrow("A property must have between 5 and 10 photos");

		const origDeleteAll = PropertyService.deleteAllFiles.bind(PropertyService);
		const origDeleteOne = PropertyService.deleteFile.bind(PropertyService);
		PropertyService.deleteAllFiles = async () => {};
		PropertyService.deleteFile = async () => {};

		try {
			const updated = await PropertyService.update(
				aptAvailableId,
				{
					removedPhotos: [basePhotos[5]!],
					removeVideo: true,
				},
				sellerUser,
			);
			expect(updated.photos).toHaveLength(5);
			expect(updated.photos).not.toContain(basePhotos[5]!);
			expect(updated.video).toBeNull();
		} finally {
			PropertyService.deleteAllFiles = origDeleteAll;
			PropertyService.deleteFile = origDeleteOne;
		}
	});

	it("accepts both JSON and multipart PATCH bodies without requiring video and rejects invalid boolean with 422", async () => {
		const patchApp = new Elysia({ normalize: "typebox" }).use(elysiaModels).patch(
			"/properties/:id",
			async ({ params, body, status }) => {
				const updated = await PropertyService.update(params.id, body, sellerUser);
				return status(200, updated);
			},
			{
				body: "PropertyUpdateBody",
				response: { 200: "Property" },
			},
		);

		// 1. JSON PATCH without video, photos, or removeVideo
		const jsonRes = await patchApp.handle(
			new Request(`http://localhost/properties/${aptAvailableId}`, {
				method: "PATCH",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({
					title: `Apartment JSON Updated ${suffix}`,
					description: "Updated via JSON without changing video or photos at all.",
					category: "apartment",
					price: 18500000,
					bookingFeeAmount: 50000,
					addressLine: "Ward 2, Lazimpat",
					locality: "Lazimpat",
					city: "Kathmandu",
					location: [27.7215, 85.3206],
				}),
			}),
		);
		expect(jsonRes.status).toBe(200);
		const jsonBody = (await jsonRes.json()) as { title: string; price: number };
		expect(jsonBody.title).toBe(`Apartment JSON Updated ${suffix}`);
		expect(jsonBody.price).toBe(18500000);

		// 2. Multipart PATCH with invalid boolean -> must return 422, NEVER 500
		const badFd = new FormData();
		badFd.append("title", `Apartment Bad Bool ${suffix}`);
		badFd.append("removeVideo", "undefined");
		const badRes = await patchApp.handle(
			new Request(`http://localhost/properties/${aptAvailableId}`, {
				method: "PATCH",
				body: badFd,
			}),
		);
		expect(badRes.status).toBe(422);

		// 3. Multipart PATCH without video and with removeVideo="false"
		const goodFd = new FormData();
		goodFd.append("title", `Apartment Multipart Updated ${suffix}`);
		goodFd.append("removeVideo", "false");
		const goodRes = await patchApp.handle(
			new Request(`http://localhost/properties/${aptAvailableId}`, {
				method: "PATCH",
				body: goodFd,
			}),
		);
		expect(goodRes.status).toBe(200);
		const goodBody = (await goodRes.json()) as { title: string };
		expect(goodBody.title).toBe(`Apartment Multipart Updated ${suffix}`);
	});
});
