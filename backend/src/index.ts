import cors from "@elysia/cors";
import openapi from "@elysia/openapi";
import { Elysia } from "elysia";

import { auth, trustedOrigins } from "./auth/better-auth-config";
import { authModule } from "./auth/routes";
import { adminRoutes } from "./features/admin/routes";
import { appointmentRoutes } from "./features/appointments/routes";
import { blogPostRoutes } from "./features/blog_posts/routes";
import { bookingReservationRoutes } from "./features/booking_reservations/routes";
import { buyerRoutes } from "./features/buyer/routes";
import { ownershipTransferRoutes } from "./features/ownership_transfers/routes";
import { propertyRoutes } from "./features/properties/routes";
import { propertyBookingRoutes } from "./features/property_bookings/routes";
import { propertyCommentsRoutes } from "./features/property_comments/routes";
import { sellerRoutes } from "./features/seller/routes";
import { wishlistRoutes } from "./features/wishlists/routes";
import { validateS3Connection } from "./storage";
import { mediaRoutes } from "./storage/routes";

if (process.env.SKIP_S3_CHECK !== "true") {
	await validateS3Connection();
}

// Use TypeBox's Value.Clean instead of exact-mirror (exact-mirror@0.2.9 miscompiles
// Array(Ref(...)) nested optional cleanup into invalid property access on the array).
export const app = new Elysia({
	normalize: "typebox",
})
	.use(
		cors({
			origin: trustedOrigins,
			credentials: true,
			allowedHeaders: ["Content-Type", "Authorization", "Cookie"],
			methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
		}),
	)
	.use(
		openapi({
			openapiVersion: "3.0.3",
			documentation: {
				info: {
					title: "basera API",
					description: "Api spec for basera backend",
					version: "1.0.0",
				},
			},
			path: "/openapi",
		}),
	)
	.use(mediaRoutes)
	.use(authModule)
	.use(propertyRoutes)
	.use(propertyCommentsRoutes)
	.use(blogPostRoutes)
	.use(wishlistRoutes)
	.use(bookingReservationRoutes)
	.use(propertyBookingRoutes)
	.use(ownershipTransferRoutes)
	.use(appointmentRoutes)
	.use(adminRoutes)
	.use(buyerRoutes)
	.use(sellerRoutes)
	.mount(auth.handler);

if (import.meta.main) {
	const port = process.env.PORT ?? 6969;
	app.listen(port);
	console.log(`Server running on http://localhost:${port}`);
}

export type App = typeof app;
