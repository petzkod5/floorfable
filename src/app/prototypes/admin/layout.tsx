import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { AdminWorld } from "../../../components/prototypes/admin/AdminWorld.tsx";
import { isDevelopment } from "../../../server/env.ts";

export const metadata: Metadata = { title: "Admin prototypes · Floorfable" };

export default function PrototypeLayout({ children }: { children: ReactNode }): ReactNode {
  if (!isDevelopment()) {
    notFound();
  }
  return <AdminWorld>{children}</AdminWorld>;
}
