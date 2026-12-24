"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { ReactNode } from "react";

import { useAdmin } from "./AdminWorld.tsx";
import { waitHours } from "./changes.ts";
import { VARIANTS } from "./variants.ts";
import type { VariantKey } from "./variants.ts";
import styles from "./prototype-bar.module.css";
import { ROLE_NAMES } from "./words.ts";

const TYPING = "input, textarea, select, [contenteditable], dialog";

export function PrototypeBar({ current }: { current: VariantKey }): ReactNode {
  const { world, me, become, apply } = useAdmin();
  const router = useRouter();
  const place = VARIANTS.findIndex(({ key }) => key === current);
  const before = VARIANTS.at(place - 1)?.key ?? current;
  const after = VARIANTS.at((place + 1) % VARIANTS.length)?.key ?? current;

  useEffect(() => {
    function step(event: KeyboardEvent): void {
      const isTyping = event.target instanceof Element && event.target.closest(TYPING) !== null;
      if (!isTyping && ["ArrowLeft", "ArrowRight"].includes(event.key)) {
        router.replace(`?variant=${event.key === "ArrowLeft" ? before : after}`);
      }
    }
    globalThis.addEventListener("keydown", step);
    return () => globalThis.removeEventListener("keydown", step);
  }, [router, before, after]);

  return (
    <nav className={styles["bar"]} aria-label="Prototype">
      <Link href={`?variant=${before}`} replace aria-label="Previous layout">
        ←
      </Link>
      <strong>
        {current} · {VARIANTS.at(place)?.name}
      </strong>
      <Link href={`?variant=${after}`} replace aria-label="Next layout">
        →
      </Link>
      <select aria-label="Signed in as" value={me.id} onChange={(event) => become(event.target.value)}>
        {world.people
          .filter(({ role, isBlocked }) => role !== "member" && !isBlocked)
          .map(({ id, email, role }) => (
            <option key={id} value={id}>
              As {email.replace(/[@.].*$/u, "")}, {ROLE_NAMES[role].toLowerCase()}
            </option>
          ))}
      </select>
      <button type="button" onClick={() => apply(waitHours(6))}>
        +6 hours
      </button>
      <Link href={`/prototypes/admin/door?variant=${current}`}>What visitors see</Link>
    </nav>
  );
}
