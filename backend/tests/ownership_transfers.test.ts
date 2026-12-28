import { afterAll, beforeAll, describe, expect, it } from "bun:test";

import { db } from "@orm/client";
import { user } from "@tables/auth";
import { ownershipTransfers, propertyBookings } from "@tables/buyer_seller";
import { properties } from "@tables/properties";
import { eq, inArray } from "drizzle-orm";

import type { AuthSession } from "@/auth/typebox-types";
import { AuthUser, SuperUser } from "@/auth/user_class";
import { OwnershipTransferService } from "@/features/ownership_transfers/service";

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

describe("OwnershipTransfer Admin Review Flow", () => {
	const suffix = crypto.randomUUID().slice(0, 8);
	const sellerId = crypto.randomUUID();
	const buyerId = crypto.randomUUID();
	const adminId = crypto.randomUUID();

	const propertyApproveId = crypto.randomUUID();
	const bookingApproveId = crypto.randomUUID();

	const propertyRejectId = crypto.randomUUID();
	const bookingRejectId = crypto.randomUUID();

	const sellerUser = new AuthUser(
		makeSession(sellerId, `seller-${suffix}@test.local`, "Test Seller", "user"),
	);
	const buyerUser = new AuthUser(
		makeSession(buyerId, `buyer-${suffix}@test.local`, "Test Buyer", "user"),
	);
	const adminUser = new SuperUser(
		makeSession(adminId, `admin-${suffix}@test.local`, "Test Admin", "admin"),
	);

	const createdTransferIds: string[] = [];

	beforeAll(async () => {
		await db.insert(user).values([
			{
				id: sellerId,
				name: "Test Seller",
				email: `seller-${suffix}@test.local`,
				role: "user",
				emailVerified: true,
			},
			{
				id: buyerId,
				name: "Test Buyer",
				email: `buyer-${suffix}@test.local`,
				role: "user",
				emailVerified: true,
			},
			{
				id: adminId,
				name: "Test Admin",
				email: `admin-${suffix}@test.local`,
				role: "admin",
				emailVerified: true,
			},
		]);

		await db.insert(properties).values([
			{
				id: propertyApproveId,
				sellerId,
				title: `Approve Flow Property ${suffix}`,
				description: "Property for ownership transfer approval flow test",
				category: "home",
				price: "5000000.00",
				bookingFeeAmount: "50000.00",
				builtAreaSqft: "1200.00",
				addressLine: "123 Durbar Marg",
				locality: "Durbar Marg",
				city: "Kathmandu",
				location: [27.7172, 85.324],
				status: "booked",
			},
			{
				id: propertyRejectId,
				sellerId,
				title: `Reject Flow Property ${suffix}`,
				description: "Property for ownership transfer rejection flow test",
				category: "home",
				price: "4500000.00",
				bookingFeeAmount: "45000.00",
				builtAreaSqft: "1100.00",
				addressLine: "456 Jawalakhel Rd",
				locality: "Jawalakhel",
				city: "Lalitpur",
				location: [27.6644, 85.3188],
				status: "booked",
			},
		]);

		await db.insert(propertyBookings).values([
			{
				id: bookingApproveId,
				buyerId,
				propertyId: propertyApproveId,
				amountPaid: "5000000.00",
				paymentReference: `PAY-APP-${suffix}`,
			},
			{
				id: bookingRejectId,
				buyerId,
				propertyId: propertyRejectId,
				amountPaid: "4500000.00",
				paymentReference: `PAY-REJ-${suffix}`,
			},
		]);
	});

	afterAll(async () => {
		if (createdTransferIds.length > 0) {
			await db
				.delete(ownershipTransfers)
				.where(inArray(ownershipTransfers.id, createdTransferIds));
		}
		await db
			.delete(propertyBookings)
			.where(inArray(propertyBookings.id, [bookingApproveId, bookingRejectId]));
		await db
			.delete(properties)
			.where(inArray(properties.id, [propertyApproveId, propertyRejectId]));
		await db.delete(user).where(inArray(user.id, [sellerId, buyerId, adminId]));
	});

	it("follows Seller submits -> Admin approves -> Buyer approves -> Admin releases payout", async () => {
		const created = await OwnershipTransferService.insert(
			{
				bookingId: bookingApproveId,
				sellerNote: "Signed deed uploaded",
			},
			sellerUser,
		);
		createdTransferIds.push(created.id);

		expect(created.sellerVerified).toBe(true);
		expect(created.adminStatus).toBe("pending");
		expect(created.buyerVerified).toBe(false);
		expect(created.payoutReleased).toBe(false);

		// Buyer cannot approve before admin reviews
		await expect(
			OwnershipTransferService.approveByBuyer(
				created.id,
				{ note: "Premature buyer approval" },
				buyerUser,
			),
		).rejects.toThrow("Admin must approve ownership transfer proof before buyer can approve");

		// Admin approves
		const adminApproved = await OwnershipTransferService.reviewByAdmin(
			created.id,
			{ status: "approved", note: "Deed verified" },
			adminUser,
		);
		expect(adminApproved.adminStatus).toBe("approved");
		expect(adminApproved.adminReviewedBy).toBe(adminId);
		expect(adminApproved.adminReviewedAt).toBeTruthy();
		expect(adminApproved.adminNote).toBe("Deed verified");

		// Buyer approves
		const buyerApproved = await OwnershipTransferService.approveByBuyer(
			created.id,
			{ note: "Received ownership documents" },
			buyerUser,
		);
		expect(buyerApproved.buyerVerified).toBe(true);
		expect(buyerApproved.buyerNote).toBe("Received ownership documents");

		// Admin releases payout
		const released = await OwnershipTransferService.releasePayout(
			created.id,
			{ payoutReference: `PAYOUT-${suffix}` },
			adminUser,
		);
		expect(released.payoutReleased).toBe(true);
		expect(released.payoutReleasedBy).toBe(adminId);
		expect(released.payoutReference).toBe(`PAYOUT-${suffix}`);

		const updatedProperty = await db.query.properties.findFirst({
			where: eq(properties.id, propertyApproveId),
		});
		expect(updatedProperty?.status).toBe("sold");
	});

	it("blocks Buyer approval when Admin rejects ownership transfer proof", async () => {
		const created = await OwnershipTransferService.insert(
			{
				bookingId: bookingRejectId,
				sellerNote: "Blurry deed photo",
			},
			sellerUser,
		);
		createdTransferIds.push(created.id);

		const adminRejected = await OwnershipTransferService.reviewByAdmin(
			created.id,
			{ status: "rejected", note: "Proof document is unreadable" },
			adminUser,
		);
		expect(adminRejected.adminStatus).toBe("rejected");
		expect(adminRejected.adminReviewedBy).toBe(adminId);
		expect(adminRejected.adminNote).toBe("Proof document is unreadable");

		await expect(
			OwnershipTransferService.approveByBuyer(
				created.id,
				{ note: "Trying to approve after rejection" },
				buyerUser,
			),
		).rejects.toThrow("Admin must approve ownership transfer proof before buyer can approve");
	});
});
