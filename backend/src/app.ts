import { Elysia } from "elysia";
import { createServices, type BaseraaServices } from "./services";
import {
  InMemoryStorageAdapter,
  LocalDiskStorageAdapter,
  type ServiceContext,
  type StorageAdapter,
} from "./services/shared";
import {
  DEFAULT_SESSION_COOKIE_NAME,
  createAuthPlugin,
  createCorsPlugin,
  createErrorPlugin,
  type HttpDependencies,
} from "./http/plugins";
import {
  createAdminRoutes,
  createAppointmentsRoutes,
  createAuthRoutes,
  createBlogRoutes,
  createDashboardsRoutes,
  createEscrowRoutes,
  createHealthRoutes,
  createMediaRoutes,
  createMortgageRoutes,
  createPropertiesRoutes,
  createUploadsRoutes,
  createUsersRoutes,
  createWishlistsRoutes,
} from "./http/routes";
import { httpTypeboxModels } from "./http/schemas";

export interface CreateAppOptions {
  services?: BaseraaServices;
  storage?: StorageAdapter;
  clock?: () => Date;
  serviceContext?: ServiceContext;
  corsOrigins?: string[];
  sessionCookieName?: string;
  isProduction?: boolean;
}

export function resolveDefaultStorageAdapter(): StorageAdapter {
  const uploadDir = process.env.UPLOAD_DIR?.trim();
  if (uploadDir) {
    return new LocalDiskStorageAdapter(uploadDir);
  }
  return new InMemoryStorageAdapter();
}

export function createApp(options?: CreateAppOptions) {
  const storage =
    options?.storage ??
    options?.serviceContext?.storage ??
    resolveDefaultStorageAdapter();

  const clock =
    options?.clock ?? options?.serviceContext?.clock ?? (() => new Date());

  const services =
    options?.services ??
    createServices({
      ...options?.serviceContext,
      storage,
      clock,
    });

  const sessionCookieName =
    options?.sessionCookieName ??
    process.env.SESSION_COOKIE_NAME ??
    DEFAULT_SESSION_COOKIE_NAME;

  const isProduction =
    options?.isProduction ?? process.env.NODE_ENV === "production";

  const authPlugin = createAuthPlugin(services.auth, sessionCookieName);

  const deps: HttpDependencies = {
    services,
    storage,
    clock,
    authPlugin,
    sessionCookieName,
    isProduction,
  };

  return new Elysia({ name: "baseraa.app" })
    .use(createCorsPlugin({ origins: options?.corsOrigins }))
    .use(createErrorPlugin())
    .model(httpTypeboxModels)
    .use(authPlugin)
    .use(createHealthRoutes(deps))
    .use(createUploadsRoutes(deps))
    .use(createAuthRoutes(deps))
    .use(createUsersRoutes(deps))
    .use(createPropertiesRoutes(deps))
    .use(createMediaRoutes(deps))
    .use(createWishlistsRoutes(deps))
    .use(createAppointmentsRoutes(deps))
    .use(createEscrowRoutes(deps))
    .use(createMortgageRoutes(deps))
    .use(createBlogRoutes(deps))
    .use(createDashboardsRoutes(deps))
    .use(createAdminRoutes(deps));
}

export type BaseraaApp = ReturnType<typeof createApp>;
