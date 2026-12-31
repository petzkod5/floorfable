import type { ReactNode } from "react";

import type { AccessSettings } from "../../lib/access-rules.ts";
import type { User } from "../../lib/user.ts";
import { AuditLog } from "./AuditLog.tsx";
import { Invites } from "./Invites.tsx";
import { LazyModels } from "./models/LazyModels.tsx";
import { People } from "./People.tsx";
import { Usage } from "./usage/Usage.tsx";
import type { PersonChange } from "./use-person-change.ts";

export type PageProps = { me: User; settings: AccessSettings | null; change: PersonChange };
export type SectionKey = "people" | "invites" | "usage" | "models" | "log";
export type Section = { key: SectionKey; label: string; Page: (props: PageProps) => ReactNode };

export const SECTIONS: [Section, ...Section[]] = [
  { key: "people", label: "People", Page: People },
  { key: "invites", label: "Invites", Page: Invites },
  { key: "usage", label: "Usage", Page: Usage },
  { key: "models", label: "3D models", Page: LazyModels },
  { key: "log", label: "Audit log", Page: AuditLog },
];

export function findSection(key: string | null): Section {
  return SECTIONS.find((section) => section.key === key) ?? SECTIONS[0];
}
