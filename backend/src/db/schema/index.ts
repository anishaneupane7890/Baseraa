export * from "./enums";
export * from "./users";
export * from "./properties";
export * from "./transactions";
export * from "./blog";
export * from "./relations";

import type { blogPosts } from "./blog";
import type { properties, propertyMedia, wishlists } from "./properties";
import type {
  appointments,
  bookingReservations,
  savedMortgageAnalyses,
} from "./transactions";
import type { passwordResetTokens, sessions, users } from "./users";

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;

export type PasswordResetToken = typeof passwordResetTokens.$inferSelect;
export type NewPasswordResetToken = typeof passwordResetTokens.$inferInsert;

export type Property = typeof properties.$inferSelect;
export type NewProperty = typeof properties.$inferInsert;

export type PropertyMedia = typeof propertyMedia.$inferSelect;
export type NewPropertyMedia = typeof propertyMedia.$inferInsert;

export type Wishlist = typeof wishlists.$inferSelect;
export type NewWishlist = typeof wishlists.$inferInsert;

export type Appointment = typeof appointments.$inferSelect;
export type NewAppointment = typeof appointments.$inferInsert;

export type BookingReservation = typeof bookingReservations.$inferSelect;
export type NewBookingReservation = typeof bookingReservations.$inferInsert;

export type SavedMortgageAnalysis = typeof savedMortgageAnalyses.$inferSelect;
export type NewSavedMortgageAnalysis =
  typeof savedMortgageAnalyses.$inferInsert;

export type BlogPost = typeof blogPosts.$inferSelect;
export type NewBlogPost = typeof blogPosts.$inferInsert;
