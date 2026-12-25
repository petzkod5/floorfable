import type { ReactNode } from "react";

import type { AccessSettings } from "../../lib/access-rules.ts";
import { AuditLog } from "./AuditLog.tsx";
import { Invites } from "./Invites.tsx";

export type Section = { key: string; label: string; Page: (props: { settings: AccessSettings }) => ReactNode };

export const SECTIONS: [Section, ...Section[]] = [
  { key: "invites", label: "Invites", Page: Invites },
  { key: "log", label: "Audit log", Page: AuditLog },
];
