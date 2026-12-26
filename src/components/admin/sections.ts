import type { ReactNode } from "react";

import type { AccessSettings } from "../../lib/access-rules.ts";
import type { User } from "../../lib/user.ts";
import { AuditLog } from "./AuditLog.tsx";
import { Invites } from "./Invites.tsx";
import { People } from "./People.tsx";
import type { PersonChange } from "./use-person-change.ts";

export type PageProps = { me: User; settings: AccessSettings | null; change: PersonChange };
export type Section = { key: string; label: string; Page: (props: PageProps) => ReactNode };

export const SECTIONS: [Section, ...Section[]] = [
  { key: "people", label: "People", Page: People },
  { key: "invites", label: "Invites", Page: Invites },
  { key: "log", label: "Audit log", Page: AuditLog },
];
