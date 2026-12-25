import { relations } from "drizzle-orm";

import { account, session, user } from "./auth";
import { blogPosts } from "./blog";
import { properties, propertyMedia, wishlists } from "./properties";
import { appointments, bookingReservations, savedMortgageAnalyses } from "./transactions";

export const userRelations = relations(user, ({ many }) => ({
	sessions: many(session),
	accounts: many(account),
	listedProperties: many(properties, { relationName: "property_seller" }),
	moderatedProperties: many(properties, {
		relationName: "property_moderator",
	}),
	wishlists: many(wishlists),
	appointments: many(appointments),
	bookingReservations: many(bookingReservations, {
		relationName: "booking_buyer",
	}),
	verifiedBookings: many(bookingReservations, {
		relationName: "booking_verifier",
	}),
	verifiedFullPaymentBookings: many(bookingReservations, {
		relationName: "booking_full_payment_verifier",
	}),
	releasedPayoutBookings: many(bookingReservations, {
		relationName: "booking_payout_releaser",
	}),
	savedMortgageAnalyses: many(savedMortgageAnalyses),
	blogPosts: many(blogPosts),
}));

export const sessionRelations = relations(session, ({ one }) => ({
	user: one(user, {
		fields: [session.userId],
		references: [user.id],
	}),
}));

export const accountRelations = relations(account, ({ one }) => ({
	user: one(user, {
		fields: [account.userId],
		references: [user.id],
	}),
}));

export const propertiesRelations = relations(properties, ({ one, many }) => ({
	seller: one(user, {
		fields: [properties.sellerId],
		references: [user.id],
		relationName: "property_seller",
	}),
	moderator: one(user, {
		fields: [properties.moderatedBy],
		references: [user.id],
		relationName: "property_moderator",
	}),
	media: many(propertyMedia),
	wishlists: many(wishlists),
	appointments: many(appointments),
	bookingReservations: many(bookingReservations),
	savedMortgageAnalyses: many(savedMortgageAnalyses),
}));

export const propertyMediaRelations = relations(propertyMedia, ({ one }) => ({
	property: one(properties, {
		fields: [propertyMedia.propertyId],
		references: [properties.id],
	}),
}));

export const wishlistsRelations = relations(wishlists, ({ one }) => ({
	buyer: one(user, {
		fields: [wishlists.buyerId],
		references: [user.id],
	}),
	property: one(properties, {
		fields: [wishlists.propertyId],
		references: [properties.id],
	}),
}));

export const appointmentsRelations = relations(appointments, ({ one }) => ({
	property: one(properties, {
		fields: [appointments.propertyId],
		references: [properties.id],
	}),
	buyer: one(user, {
		fields: [appointments.buyerId],
		references: [user.id],
	}),
}));

export const bookingReservationsRelations = relations(bookingReservations, ({ one }) => ({
	property: one(properties, {
		fields: [bookingReservations.propertyId],
		references: [properties.id],
	}),
	buyer: one(user, {
		fields: [bookingReservations.buyerId],
		references: [user.id],
		relationName: "booking_buyer",
	}),
	verifier: one(user, {
		fields: [bookingReservations.verifiedBy],
		references: [user.id],
		relationName: "booking_verifier",
	}),
	fullPaymentVerifier: one(user, {
		fields: [bookingReservations.fullPaymentVerifiedBy],
		references: [user.id],
		relationName: "booking_full_payment_verifier",
	}),
	payoutReleaser: one(user, {
		fields: [bookingReservations.payoutReleasedBy],
		references: [user.id],
		relationName: "booking_payout_releaser",
	}),
}));

export const savedMortgageAnalysesRelations = relations(savedMortgageAnalyses, ({ one }) => ({
	buyer: one(user, {
		fields: [savedMortgageAnalyses.buyerId],
		references: [user.id],
	}),
	property: one(properties, {
		fields: [savedMortgageAnalyses.propertyId],
		references: [properties.id],
	}),
}));

export const blogPostsRelations = relations(blogPosts, ({ one }) => ({
	author: one(user, {
		fields: [blogPosts.authorId],
		references: [user.id],
	}),
}));
