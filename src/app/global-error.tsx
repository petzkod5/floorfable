"use client";

import "@fontsource-variable/geist";
import type { ReactNode } from "react";

import { CrashPage } from "../components/crash/CrashPage.tsx";

import "./globals.css";
import "./plain-page.css";

export default function GlobalErrorPage({ error }: { error: unknown }): ReactNode {
  return (
    <html lang="en">
      <body>
        <CrashPage error={error} />
      </body>
    </html>
  );
}
