import type { Tables } from "../tables.ts";
import type { ColumnsOf } from "./columns-of.ts";

export const USAGE_COLUMNS: ColumnsOf<Pick<Tables, "usage_events" | "usage_days">> = {
  usage_events: {
    id: true,
    at: true,
    user_id: true,
    fable_id: true,
    name: true,
    details: true,
  },
  usage_days: {
    day: true,
    name: true,
    times: true,
    times_without_admins: true,
  },
};
