"use client";

import type { ReactNode } from "react";

import { Desk } from "./desk/Desk.tsx";
import { GuestList } from "./guest-list/GuestList.tsx";
import { PrototypeBar } from "./PrototypeBar.tsx";
import { StudioMenu } from "./studio-menu/StudioMenu.tsx";
import type { VariantKey } from "./variants.ts";

export function AdminPrototype({ variant }: { variant: VariantKey }): ReactNode {
  return (
    <>
      {variant === "A" && <GuestList />}
      {variant === "B" && <Desk />}
      {variant === "C" && <StudioMenu />}
      <PrototypeBar current={variant} />
    </>
  );
}
