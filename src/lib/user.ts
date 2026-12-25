import type { Role } from "./access-rules.ts";

export type User = { id: string; email: string; role: Role };
