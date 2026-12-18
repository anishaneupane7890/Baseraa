import { relations } from "drizzle-orm";
import { blogPosts } from "./blog";
import { properties, propertyMedia, wishlists } from "./properties";
import {
  appointments,
  bookingReservations,
  savedMortgageAnalyses,
} from "./transactions";
import { passwordResetTokens, sessions, users } from "./users";

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  passwordResetTokens: many(passwordResetTokens),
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

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const passwordResetTokensRelations = relations(
  passwordResetTokens,
  ({ one }) => ({
    user: one(users, {
      fields: [passwordResetTokens.userId],
      references: [users.id],
    }),
  }),
);

export const propertiesRelations = relations(properties, ({ one, many }) => ({
  seller: one(users, {
    fields: [properties.sellerId],
    references: [users.id],
    relationName: "property_seller",
  }),
  moderator: one(users, {
    fields: [properties.moderatedBy],
    references: [users.id],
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
  buyer: one(users, {
    fields: [wishlists.buyerId],
    references: [users.id],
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
  buyer: one(users, {
    fields: [appointments.buyerId],
    references: [users.id],
  }),
}));

export const bookingReservationsRelations = relations(
  bookingReservations,
  ({ one }) => ({
    property: one(properties, {
      fields: [bookingReservations.propertyId],
      references: [properties.id],
    }),
    buyer: one(users, {
      fields: [bookingReservations.buyerId],
      references: [users.id],
      relationName: "booking_buyer",
    }),
    verifier: one(users, {
      fields: [bookingReservations.verifiedBy],
      references: [users.id],
      relationName: "booking_verifier",
    }),
    fullPaymentVerifier: one(users, {
      fields: [bookingReservations.fullPaymentVerifiedBy],
      references: [users.id],
      relationName: "booking_full_payment_verifier",
    }),
    payoutReleaser: one(users, {
      fields: [bookingReservations.payoutReleasedBy],
      references: [users.id],
      relationName: "booking_payout_releaser",
    }),
  }),
);

export const savedMortgageAnalysesRelations = relations(
  savedMortgageAnalyses,
  ({ one }) => ({
    buyer: one(users, {
      fields: [savedMortgageAnalyses.buyerId],
      references: [users.id],
    }),
    property: one(properties, {
      fields: [savedMortgageAnalyses.propertyId],
      references: [properties.id],
    }),
  }),
);

export const blogPostsRelations = relations(blogPosts, ({ one }) => ({
  author: one(users, {
    fields: [blogPosts.authorId],
    references: [users.id],
  }),
}));
