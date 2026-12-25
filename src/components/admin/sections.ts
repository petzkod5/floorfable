import type { ReactNode } from "react";

import type { AccessSettings } from "../../lib/access-rules.ts";
import { WhoCanJoin } from "./WhoCanJoin.tsx";

export type Section = { key: string; label: string; Page: (props: { settings: AccessSettings }) => ReactNode };

export const SECTIONS: [Section, ...Section[]] = [{ key: "joining", label: "Who can join", Page: WhoCanJoin }];
