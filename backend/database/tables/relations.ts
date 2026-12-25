import { relations } from "drizzle-orm";

import { account, session, user } from "./auth";
import { blogPosts, postLikes } from "./blog";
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
