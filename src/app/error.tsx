"use client";

import type { ReactNode } from "react";

import { CrashPage } from "../components/crash/CrashPage.tsx";

export default function ErrorPage({ error }: { error: unknown }): ReactNode {
  return <CrashPage error={error} />;
}
