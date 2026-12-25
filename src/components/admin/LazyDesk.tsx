"use client";

import dynamic from "next/dynamic";

export const LazyDesk = dynamic(async () => {
  const { Desk } = await import("./Desk.tsx");
  return Desk;
});
