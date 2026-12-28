import { relations } from "drizzle-orm";

import { appointments } from "./appointments";
import { account, session, user } from "./auth";
import { blogPosts, postLikes } from "./blog";
import { bookingReservations, ownershipTransfers, propertyBookings } from "./buyer_seller";
import { properties, propertyCommentLikes, propertyComments, wishlists } from "./properties";

export const userRelations = relations(user, ({ many }) => ({
	sessions: many(session),
	accounts: many(account),
	listedProperties: many(properties),
	propertyComments: many(propertyComments),
	propertyCommentLikes: many(propertyCommentLikes),
	wishlists: many(wishlists),
	blogPosts: many(blogPosts),
	postLikes: many(postLikes),
	bookingReservations: many(bookingReservations),
	propertyBookings: many(propertyBookings),
	appointments: many(appointments),
	reviewedTransfers: many(ownershipTransfers, {
		relationName: "ownership_transfer_admin_reviewer",
	}),
	releasedPayouts: many(ownershipTransfers, {
		relationName: "ownership_transfer_payout_releaser",
	}),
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
	}),
	comments: many(propertyComments),
	wishlists: many(wishlists),
	bookingReservations: many(bookingReservations),
	bookings: many(propertyBookings),
	appointments: many(appointments),
}));

export const propertyCommentsRelations = relations(propertyComments, ({ one, many }) => ({
	property: one(properties, {
		fields: [propertyComments.propertyId],
		references: [properties.id],
	}),
	author: one(user, {
		fields: [propertyComments.userId],
		references: [user.id],
	}),
	parent: one(propertyComments, {
		fields: [propertyComments.parentId],
		references: [propertyComments.id],
		relationName: "property_comment_replies",
	}),
	replies: many(propertyComments, {
		relationName: "property_comment_replies",
	}),
	likes: many(propertyCommentLikes),
}));

export const propertyCommentLikesRelations = relations(propertyCommentLikes, ({ one }) => ({
	comment: one(propertyComments, {
		fields: [propertyCommentLikes.commentId],
		references: [propertyComments.id],
	}),
	user: one(user, {
		fields: [propertyCommentLikes.userId],
		references: [user.id],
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

export const blogPostsRelations = relations(blogPosts, ({ one, many }) => ({
	author: one(user, {
		fields: [blogPosts.authorId],
		references: [user.id],
	}),
	likes: many(postLikes),
}));

export const postLikesRelations = relations(postLikes, ({ one }) => ({
	post: one(blogPosts, {
		fields: [postLikes.postId],
		references: [blogPosts.id],
	}),
	user: one(user, {
		fields: [postLikes.userId],
		references: [user.id],
	}),
}));

export const bookingReservationsRelations = relations(bookingReservations, ({ one }) => ({
	buyer: one(user, {
		fields: [bookingReservations.buyerId],
		references: [user.id],
	}),
	property: one(properties, {
		fields: [bookingReservations.propertyId],
		references: [properties.id],
	}),
	booking: one(propertyBookings),
}));

export const propertyBookingsRelations = relations(propertyBookings, ({ one }) => ({
	buyer: one(user, {
		fields: [propertyBookings.buyerId],
		references: [user.id],
	}),
	property: one(properties, {
		fields: [propertyBookings.propertyId],
		references: [properties.id],
	}),
	reservation: one(bookingReservations, {
		fields: [propertyBookings.reservationId],
		references: [bookingReservations.id],
	}),
	ownershipTransfer: one(ownershipTransfers),
}));

export const ownershipTransfersRelations = relations(ownershipTransfers, ({ one }) => ({
	booking: one(propertyBookings, {
		fields: [ownershipTransfers.bookingId],
		references: [propertyBookings.id],
	}),
	adminReviewer: one(user, {
		fields: [ownershipTransfers.adminReviewedBy],
		references: [user.id],
		relationName: "ownership_transfer_admin_reviewer",
	}),
	payoutReleaser: one(user, {
		fields: [ownershipTransfers.payoutReleasedBy],
		references: [user.id],
		relationName: "ownership_transfer_payout_releaser",
	}),
}));

export const appointmentsRelations = relations(appointments, ({ one }) => ({
	buyer: one(user, {
		fields: [appointments.buyerId],
		references: [user.id],
	}),
	property: one(properties, {
		fields: [appointments.propertyId],
		references: [properties.id],
	}),
}));
