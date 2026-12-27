import type { Taste } from "../../../lib/design/taste.ts";
import type { Home } from "../home.ts";

export type PageProps = { taste: Taste; home: Home; change: (answers: Partial<Taste>) => void };
