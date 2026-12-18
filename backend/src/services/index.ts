export * from "./shared";
export * from "./auth.service";
export * from "./users.service";
export * from "./properties.service";
export * from "./media.service";
export * from "./wishlists.service";
export * from "./appointments.service";
export * from "./escrow.service";
export * from "./mortgage.service";
export * from "./blog.service";
export * from "./admin.service";
export * from "./dashboards.service";

import { createAdminService } from "./admin.service";
import { createAppointmentsService } from "./appointments.service";
import { createAuthService } from "./auth.service";
import { createBlogService } from "./blog.service";
import { createDashboardsService } from "./dashboards.service";
import { createEscrowService } from "./escrow.service";
import { createPropertyMediaService } from "./media.service";
import { createMortgageService } from "./mortgage.service";
import { createPropertiesService } from "./properties.service";
import type { ServiceContext } from "./shared";
import { createUsersService } from "./users.service";
import { createWishlistsService } from "./wishlists.service";

export function createServices(ctx?: ServiceContext) {
  return {
    auth: createAuthService(ctx),
    users: createUsersService(ctx),
    properties: createPropertiesService(ctx),
    media: createPropertyMediaService(ctx),
    wishlists: createWishlistsService(ctx),
    appointments: createAppointmentsService(ctx),
    escrow: createEscrowService(ctx),
    mortgage: createMortgageService(ctx),
    blog: createBlogService(ctx),
    admin: createAdminService(ctx),
    dashboards: createDashboardsService(ctx),
  };
}

export type BaseraaServices = ReturnType<typeof createServices>;
