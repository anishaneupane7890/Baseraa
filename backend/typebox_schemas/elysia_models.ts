import Elysia from "elysia";

import { adminElysiaModels } from "./admin_models";
import { appointmentElysiaModels } from "./appointment_models";
import { blogPostElysiaModels } from "./blog_post_models";
import { bookingReservationElysiaModels } from "./booking_reservation_models";
import { enumElysiaModels } from "./enums";
import { ownershipTransferElysiaModels } from "./ownership_transfer_models";
import { propertyBookingElysiaModels } from "./property_booking_models";
import { propertyCommentElysiaModels } from "./property_comment_models";
import { propertyElysiaModels } from "./property_models";
import { elysiaUtilityModels } from "./utility_types";
import { wishlistElysiaModels } from "./wishlist_models";

export const elysiaModels = new Elysia({ name: "elysia-models" })
	.use(elysiaUtilityModels)
	.use(enumElysiaModels)
	.use(propertyCommentElysiaModels)
	.use(propertyElysiaModels)
	.use(wishlistElysiaModels)
	.use(blogPostElysiaModels)
	.use(bookingReservationElysiaModels)
	.use(propertyBookingElysiaModels)
	.use(ownershipTransferElysiaModels)
	.use(appointmentElysiaModels)
	.use(adminElysiaModels);
