import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "../../db/schema";
import { ENSURE_UUIDV7_SQL } from "../../db/sql/ensure-uuidv7";
import {
  InMemoryStorageAdapter,
  createServices,
  type BaseraaServices,
  type MailAdapter,
  type PasswordResetMailPayload,
} from "../index";

export class SpyMailAdapter implements MailAdapter {
  readonly sentPasswordResets: PasswordResetMailPayload[] = [];

  async sendPasswordReset(payload: PasswordResetMailPayload): Promise<void> {
    this.sentPasswordResets.push(payload);
  }
}

export interface TestContext {
  pg: PGlite;
  services: BaseraaServices;
  storage: InMemoryStorageAdapter;
  mailer: SpyMailAdapter;
  now: () => Date;
  setNow: (next: Date) => void;
  advanceMs: (ms: number) => void;
  close: () => Promise<void>;
}

const MIGRATIONS_FOLDER = resolve(import.meta.dir, "../../../drizzle");

export async function createTestContext(
  initialNow = new Date("2026-12-17T08:00:00.000Z"),
): Promise<TestContext> {
  let currentNow = new Date(initialNow.getTime());
  const pg = new PGlite();
  await pg.exec(ENSURE_UUIDV7_SQL);

  const db = drizzle(pg, { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });

  const storage = new InMemoryStorageAdapter();
  const mailer = new SpyMailAdapter();

  const services = createServices({
    db,
    clock: () => new Date(currentNow.getTime()),
    storage,
    mailer,
  });

  return {
    pg,
    services,
    storage,
    mailer,
    now: () => new Date(currentNow.getTime()),
    setNow: (next: Date) => {
      currentNow = new Date(next.getTime());
    },
    advanceMs: (ms: number) => {
      currentNow = new Date(currentNow.getTime() + ms);
    },
    close: async () => {
      await pg.close();
    },
  };
}
