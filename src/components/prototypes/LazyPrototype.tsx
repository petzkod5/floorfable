"use client";

import dynamic from "next/dynamic";
import type { ComponentType, ReactNode } from "react";

import type { PrototypeName } from "./shared/prototype-list.ts";

const SCREENS: Record<PrototypeName, ComponentType> = {
  viewfinder: dynamic(
    async () => {
      const { Viewfinder } = await import("./viewfinder/Viewfinder.tsx");
      return Viewfinder;
    },
    { ssr: false },
  ),
  paper: dynamic(
    async () => {
      const { Paper } = await import("./paper/Paper.tsx");
      return Paper;
    },
    { ssr: false },
  ),
  "one-line": dynamic(
    async () => {
      const { OneLine } = await import("./one-line/OneLine.tsx");
      return OneLine;
    },
    { ssr: false },
  ),
  inside: dynamic(
    async () => {
      const { Inside } = await import("./inside/Inside.tsx");
      return Inside;
    },
    { ssr: false },
  ),
  rooms: dynamic(
    async () => {
      const { Rooms } = await import("./rooms/Rooms.tsx");
      return Rooms;
    },
    { ssr: false },
  ),
  "live-plan": dynamic(
    async () => {
      const { LivePlan } = await import("./live-plan/LivePlan.tsx");
      return LivePlan;
    },
    { ssr: false },
  ),
};

export function LazyPrototype({ name }: { name: PrototypeName }): ReactNode {
  const Screen = SCREENS[name];
  return <Screen />;
}
