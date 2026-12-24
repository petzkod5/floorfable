"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { FablesIcon, ModelIcon } from "../Icons.tsx";

export function MainNav(): ReactNode {
  const here = usePathname();
  return (
    <nav className="main-nav" aria-label="Main">
      <ul>
        <li>
          <Link href="/" aria-current={here === "/" ? "page" : undefined}>
            <ModelIcon />
            Studio
          </Link>
        </li>
        <li>
          <Link href="/#fables">
            <FablesIcon />
            Your Fables
          </Link>
        </li>
      </ul>
    </nav>
  );
}
