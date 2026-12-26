import type { Generated } from "kysely";

type MigrationsTable = { version: number; name: string; applied_at: Generated<Date> };

export type Tables = { schema_migrations: MigrationsTable };
