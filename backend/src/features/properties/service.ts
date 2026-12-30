import { properties, propertyComments, wishlists, type PropertyDbInsert } from "@database/tables";
import { db } from "@orm/client";
import { ilike } from "@orm/core";
import { geometrySql } from "@orm/geometry-types";
import {
	propertySearchFilterSchema,
	type Property,
	type PropertyDetails,
	type PropertyInsertBody,
	type PropertySearchFilter,
	type PropertySearchFilterTSchema,
	type PropertySearchResult,
	type PropertyUpdateBody,
} from "@schemas/property_models";
import type { InferOrderByMap, InferSearchFieldMap } from "@schemas/search_filters";
import { and, eq, gte, isNull, lte, sql, type AnyColumn } from "drizzle-orm";
import type { ContentType } from "elysia/types";

import type { AppUser, AuthUser } from "@/auth/user_class";
import { BadRequestError, ForbiddenError } from "@/error_handler";

import {
	BaseService,
	qualifiedCol,
	type BaseTable,
	type InsertPrepare,
	type SqlQuery,
} from "../base_service";
import { getPropertyCommentExtraFields } from "../property_comments/service";

export function getPropertyExtraFields(user: AppUser, propertyIdCol: AnyColumn = properties.id) {
	return {
		commentsCount:
			sql<number>`(select count(*) from ${propertyComments} where ${qualifiedCol(propertyComments.propertyId)} = ${qualifiedCol(propertyIdCol)})`
				.mapWith(Number)
				.as("commentsCount"),
		isWishlisted: user.id
			? sql<boolean>`exists(select 1 from ${wishlists} where ${qualifiedCol(wishlists.propertyId)} = ${qualifiedCol(propertyIdCol)} and ${qualifiedCol(wishlists.buyerId)} = ${user.id})`
					.mapWith(Boolean)
					.as("isWishlisted")
			: sql<boolean>`false`.mapWith(Boolean).as("isWishlisted"),
	};
}

type NumericPropertyFields = {
	price: string;
	bookingFeeAmount: string;
	builtAreaSqft: string | null;
	plotAreaValue: string | null;
	plotAreaSqft: string | null;
};

export function mapPropertyRow<T extends NumericPropertyFields>(
	row: T,
): Omit<T, keyof NumericPropertyFields> & {
	price: number;
	bookingFeeAmount: number;
	builtAreaSqft: number | null;
	plotAreaValue: number | null;
	plotAreaSqft: number | null;
} {
	return {
		...row,
		price: Number(row.price),
		bookingFeeAmount: Number(row.bookingFeeAmount),
		builtAreaSqft: row.builtAreaSqft != null ? Number(row.builtAreaSqft) : null,
		plotAreaValue: row.plotAreaValue != null ? Number(row.plotAreaValue) : null,
		plotAreaSqft: row.plotAreaSqft != null ? Number(row.plotAreaSqft) : null,
	};
}

class _PropertyService extends BaseService<
	PropertyInsertBody,
	PropertyUpdateBody,
	Property,
	PropertyDetails,
	PropertySearchResult,
	PropertySearchFilterTSchema,
	PropertySearchFilter
> {
	constructor() {
		super("properties", propertySearchFilterSchema);
	}

	override get table(): BaseTable {
		return properties;
	}

	override get bodyParseMethod(): ContentType {
		return "multipart/form-data";
	}

	override getSearchMap(query: string): InferSearchFieldMap<PropertySearchFilterTSchema> {
		return {
			title: ilike(properties.title, query),
			description: ilike(properties.description, query),
			addressLine: ilike(properties.addressLine, query),
			locality: ilike(properties.locality, query),
			city: ilike(properties.city, query),
		};
	}

	override get orderFieldMap(): InferOrderByMap<PropertySearchFilterTSchema> {
		return {
			created_at: properties.createdAt,
			price: properties.price,
			title: properties.title,
		};
	}

	override async insertImpl(
		data: InsertPrepare<PropertyInsertBody>,
		user: AuthUser,
	): Promise<void> {
		const photos = await this.saveAllFiles(data.photos, user);
		const video = data.video ? await this.saveVideoFile(data.video, user) : null;

		const insertData: PropertyDbInsert = {
			id: data.id,
			createdAt: data.createdAt,
			updatedAt: data.updatedAt,
			sellerId: user.id,
			title: data.title,
			description: data.description,
			category: data.category,
			currencyCode: data.currencyCode ?? "NPR",
			price: String(data.price),
			bookingFeeAmount: String(data.bookingFeeAmount),
			bedrooms: data.bedrooms ?? null,
			bathrooms: data.bathrooms ?? null,
			parkingSpaces: data.parkingSpaces ?? null,
			builtAreaSqft: data.builtAreaSqft != null ? String(data.builtAreaSqft) : null,
			plotAreaValue: data.plotAreaValue != null ? String(data.plotAreaValue) : null,
			plotAreaUnit: data.plotAreaUnit ?? null,
			plotAreaSqft: data.plotAreaSqft != null ? String(data.plotAreaSqft) : null,
			addressLine: data.addressLine,
			locality: data.locality,
			city: data.city,
			region: data.region ?? null,
			postalCode: data.postalCode ?? null,
			location: data.location,
			photos,
			video,
		};

		await db.insert(properties).values(insertData);
	}

	override async updateImpl(id: string, data: PropertyUpdateBody, user: AuthUser): Promise<void> {
		const existing = await this.selectById(id, user);
		if (existing.sellerId !== user.id && !user.isAdmin()) {
			throw ForbiddenError("You can only edit your own properties", {
				user: user.errorContext,
				operation: "update properties",
			});
		}

		if (existing.status !== "available" && !user.isAdmin()) {
			throw ForbiddenError("Cannot edit a property that is already booked or sold", {
				user: user.errorContext,
				operation: "update properties",
			});
		}

		const existingPhotos = existing.photos ?? [];
		const removedList = Array.isArray(data.removedPhotos)
			? data.removedPhotos
			: data.removedPhotos
				? [data.removedPhotos]
				: [];
		const removedSet = new Set(removedList);
		const keysToDelete = existingPhotos.filter((key) => removedSet.has(key));
		const retainedPhotos = existingPhotos.filter((key) => !removedSet.has(key));
		const addedFiles = Array.isArray(data.photos)
			? data.photos
			: data.photos
				? [data.photos]
				: [];
		const isUpdatingPhotos = addedFiles.length > 0 || removedList.length > 0;

		if (isUpdatingPhotos) {
			const totalPhotos = retainedPhotos.length + addedFiles.length;
			if (totalPhotos < 5 || totalPhotos > 10) {
				throw BadRequestError("A property must have between 5 and 10 photos", {
					user: user.errorContext,
					operation: "update properties",
				});
			}
		}

		const newPhotos = addedFiles.length > 0 ? await this.saveAllFiles(addedFiles, user) : [];
		const finalPhotos = isUpdatingPhotos ? [...retainedPhotos, ...newPhotos] : undefined;

		let videoUpdate: { video: string | null } | undefined;
		let oldVideoToDelete: string | null = null;
		if (data.video) {
			const uploadedVideo = await this.saveVideoFile(data.video, user);
			videoUpdate = { video: uploadedVideo };
			oldVideoToDelete = existing.video ?? null;
		} else if (data.removeVideo === true) {
			videoUpdate = { video: null };
			oldVideoToDelete = existing.video ?? null;
		}

		await db
			.update(properties)
			.set({
				...(data.title !== undefined ? { title: data.title } : {}),
				...(data.description !== undefined ? { description: data.description } : {}),
				...(data.category !== undefined ? { category: data.category } : {}),
				...(data.currencyCode != null ? { currencyCode: data.currencyCode } : {}),
				...(data.price !== undefined ? { price: String(data.price) } : {}),
				...(data.bookingFeeAmount !== undefined
					? { bookingFeeAmount: String(data.bookingFeeAmount) }
					: {}),
				...(data.bedrooms !== undefined ? { bedrooms: data.bedrooms } : {}),
				...(data.bathrooms !== undefined ? { bathrooms: data.bathrooms } : {}),
				...(data.parkingSpaces !== undefined ? { parkingSpaces: data.parkingSpaces } : {}),
				...(data.builtAreaSqft !== undefined
					? {
							builtAreaSqft:
								data.builtAreaSqft != null ? String(data.builtAreaSqft) : null,
						}
					: {}),
				...(data.plotAreaValue !== undefined
					? {
							plotAreaValue:
								data.plotAreaValue != null ? String(data.plotAreaValue) : null,
						}
					: {}),
				...(data.plotAreaUnit !== undefined ? { plotAreaUnit: data.plotAreaUnit } : {}),
				...(data.plotAreaSqft !== undefined
					? {
							plotAreaSqft:
								data.plotAreaSqft != null ? String(data.plotAreaSqft) : null,
						}
					: {}),
				...(data.addressLine !== undefined ? { addressLine: data.addressLine } : {}),
				...(data.locality !== undefined ? { locality: data.locality } : {}),
				...(data.city !== undefined ? { city: data.city } : {}),
				...(data.region !== undefined ? { region: data.region } : {}),
				...(data.postalCode !== undefined ? { postalCode: data.postalCode } : {}),
				...(data.location !== undefined ? { location: data.location } : {}),
				...(finalPhotos !== undefined ? { photos: finalPhotos } : {}),
				...videoUpdate,
			})
			.where(eq(properties.id, id));

		if (keysToDelete.length > 0) {
			await this.deleteAllFiles(keysToDelete, user);
		}
		if (oldVideoToDelete) {
			await this.deleteFile(oldVideoToDelete, user);
		}
	}

	override async deleteImpl(id: string, user: AuthUser): Promise<void> {
		const existing = await this.selectById(id, user);
		if (existing.sellerId !== user.id && !user.isAdmin()) {
			throw ForbiddenError("You can only delete your own properties", {
				user: user.errorContext,
				operation: "delete properties",
			});
		}

		if (existing.status !== "available" && !user.isAdmin()) {
			throw ForbiddenError("Cannot delete a property that is already booked or sold", {
				user: user.errorContext,
				operation: "delete properties",
			});
		}

		await db.delete(properties).where(eq(properties.id, id));

		if (existing.photos && existing.photos.length > 0) {
			await this.deleteAllFiles(existing.photos, user);
		}
		if (existing.video) {
			await this.deleteFile(existing.video, user);
		}
	}

	override async selectByIdImpl(
		id: string,
		user: AppUser,
		baseConditions: SqlQuery[] = [],
	): Promise<PropertyDetails | undefined> {
		const row = await db.query.properties.findFirst({
			where: and(eq(properties.id, id), isNull(properties.deletedAt), ...baseConditions),
			extras: (fields) => getPropertyExtraFields(user, fields.id),
			with: {
				seller: true,
				comments: {
					where: isNull(propertyComments.parentId),
					orderBy: (comments, { desc }) => [desc(comments.createdAt)],
					extras: (fields) => getPropertyCommentExtraFields(user, fields.id),
					with: {
						author: true,
						replies: {
							orderBy: (replies, { asc }) => [asc(replies.createdAt)],
							extras: (fields) => getPropertyCommentExtraFields(user, fields.id),
							with: {
								author: true,
							},
						},
					},
				},
			},
		});

		return row ? mapPropertyRow(row) : undefined;
	}

	override async search(
		filters: PropertySearchFilter,
		user: AppUser,
		baseConditions: SqlQuery[] = [],
	): Promise<PropertySearchResult> {
		const conditions: SqlQuery[] = [
			...baseConditions,
			isNull(properties.deletedAt),
			this.buildTimeRangeCondition(properties.createdAt, filters.timeRange),
			filters.category ? eq(properties.category, filters.category) : undefined,
			filters.status ? eq(properties.status, filters.status) : undefined,
			filters.minPrice != null ? gte(properties.price, String(filters.minPrice)) : undefined,
			filters.maxPrice != null ? lte(properties.price, String(filters.maxPrice)) : undefined,
			filters.city ? ilike(properties.city, `%${filters.city.trim()}%`) : undefined,
			filters.bedrooms != null ? gte(properties.bedrooms, filters.bedrooms) : undefined,
			filters.bathrooms != null ? gte(properties.bathrooms, filters.bathrooms) : undefined,
		];

		if (filters.location && filters.location.length >= 2) {
			const lats = filters.location.map(([lat]) => lat);
			const lngs = filters.location.map(([, lng]) => lng);
			conditions.push(
				geometrySql.containsWithin(
					properties.location,
					[Math.min(...lats), Math.min(...lngs)],
					[Math.max(...lats), Math.max(...lngs)],
				),
			);
		}

		const dbFilters = this.buildDbFilters(filters, conditions);

		const [rows, count] = await Promise.all([
			db.query.properties.findMany({
				...dbFilters,
				extras: (fields) => getPropertyExtraFields(user, fields.id),
				with: {
					seller: true,
				},
			}),
			db.$count(properties, dbFilters.where),
		]);

		const data = rows.map(mapPropertyRow);
		const meta = this.getMeta(filters, count);
		return { data, meta };
	}
}

export const PropertyService = new _PropertyService();
