import { zPropertyInsertBody, zPropertyUpdateBody } from "@models";
import * as z from "zod";

import { DEFAULT_LOCATION } from "@/components/inputs/location-input";
import { createImageUpdateSchema, type ImageUpdate } from "@/lib/image/config";

export const CATEGORY_SELECT_MAP = {
	Home: "home",
	Land: "land",
	Apartment: "apartment",
} as const;

export const AREA_UNIT_SELECT_MAP = {
	Kattha: "kattha",
	Meter: "meter",
	Acre: "acre",
	"Sq. Ft.": "sq_ft",
	"Sq. M.": "sq_m",
	Ropani: "ropani",
	Aana: "aana",
	Dhur: "dhur",
} as const;

const EMPTY_PHOTO_UPDATE: ImageUpdate = {
	removedKeys: [],
	newImages: [],
};

export const zCreatePropertyForm = zPropertyInsertBody.extend({
	photoUpdate: createImageUpdateSchema({ maxNewImages: 10 }).optional(),
	removeVideo: z.boolean().optional(),
});

export function buildEditPropertyFormSchema(existingPhotoCount: number) {
	return zPropertyUpdateBody
		.extend({
			photos: zPropertyUpdateBody.shape.photos.or(z.array(z.file()).max(0)),
			photoUpdate: createImageUpdateSchema({ maxNewImages: 10 }),
			removeVideo: z.boolean(),
		})
		.superRefine((values, ctx) => {
			const removedCount = values.photoUpdate.removedKeys.length;
			const addedCount = values.photoUpdate.newImages.length;
			const finalCount = Math.max(0, existingPhotoCount - removedCount) + addedCount;

			if (finalCount < 5) {
				ctx.addIssue({
					code: "custom",
					path: ["photoUpdate"],
					message: `At least 5 photos are required (currently ${finalCount}).`,
				});
			} else if (finalCount > 10) {
				ctx.addIssue({
					code: "custom",
					path: ["photoUpdate"],
					message: `You can have at most 10 photos (currently ${finalCount}).`,
				});
			}
		});
}

export type PropertyFormValues = {
	title: string;
	description: string;
	category: PropertyCategory;
	currencyCode?: string | null;
	price: number;
	bookingFeeAmount: number;
	bedrooms?: number | null;
	bathrooms?: number | null;
	parkingSpaces?: number | null;
	builtAreaSqft?: number | null;
	plotAreaValue?: number | null;
	plotAreaUnit?: AreaMeasure | null;
	plotAreaSqft?: number | null;
	addressLine: string;
	locality: string;
	city: string;
	region?: string | null;
	postalCode?: string | null;
	location: LatLong;
	photos: File[];
	photoUpdate: ImageUpdate;
	video?: File | null;
	removeVideo: boolean;
};

export function getPropertyFormDefaults(initialProperty?: PropertyDetails): PropertyFormValues {
	if (!initialProperty) {
		return {
			title: "",
			description: "",
			category: "home",
			currencyCode: "NPR",
			price: 0,
			bookingFeeAmount: 0,
			bedrooms: null,
			bathrooms: null,
			parkingSpaces: null,
			builtAreaSqft: null,
			plotAreaValue: null,
			plotAreaUnit: null,
			plotAreaSqft: null,
			addressLine: "",
			locality: "",
			city: "",
			region: null,
			postalCode: null,
			location: DEFAULT_LOCATION,
			photos: [],
			photoUpdate: EMPTY_PHOTO_UPDATE,
			video: null,
			removeVideo: false,
		};
	}

	return {
		title: initialProperty.title,
		description: initialProperty.description,
		category: initialProperty.category,
		currencyCode: initialProperty.currencyCode,
		price: initialProperty.price,
		bookingFeeAmount: initialProperty.bookingFeeAmount,
		bedrooms: initialProperty.bedrooms ?? null,
		bathrooms: initialProperty.bathrooms ?? null,
		parkingSpaces: initialProperty.parkingSpaces ?? null,
		builtAreaSqft: initialProperty.builtAreaSqft ?? null,
		plotAreaValue: initialProperty.plotAreaValue ?? null,
		plotAreaUnit: initialProperty.plotAreaUnit ?? null,
		plotAreaSqft: initialProperty.plotAreaSqft ?? null,
		addressLine: initialProperty.addressLine,
		locality: initialProperty.locality,
		city: initialProperty.city,
		region: initialProperty.region ?? null,
		postalCode: initialProperty.postalCode ?? null,
		location: initialProperty.location,
		photos: [],
		photoUpdate: EMPTY_PHOTO_UPDATE,
		video: null,
		removeVideo: false,
	};
}
