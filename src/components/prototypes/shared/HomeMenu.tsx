import Link from "next/link";
import { useState } from "react";
import type { ReactNode } from "react";

import { useDismiss } from "../../use-dismiss.ts";
import { describeHome } from "./describe-home.ts";
import { Glyph, Mark } from "./Glyph.tsx";
import type { Prototype } from "./use-prototype.ts";

import styles from "./home-menu.module.css";

export function HomeMenu({ prototype }: { prototype: Prototype }): ReactNode {
  const [isOpen, setIsOpen] = useState(false);
  const { box, toggle } = useDismiss(isOpen, () => setIsOpen(false));
  const { title, plan, units, setUnits } = prototype;
  return (
    <div ref={box} className={styles["menu"]}>
      <button ref={toggle} type="button" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
        <Mark />
        <h1>{title}</h1>
        <Glyph name="down" size={14} />
      </button>
      {isOpen && (
        <div className={styles["sheet"]}>
          <p>{describeHome(plan, units)}</p>
          <Link href="/login">
            <Glyph name="upload" /> Upload a floor plan
          </Link>
          <Link href="/login">
            <Glyph name="homes" /> Your Fables
          </Link>
          <button type="button" onClick={() => setUnits(units === "ft" ? "m" : "ft")}>
            <Glyph name="ruler" /> Measure in {units === "ft" ? "meters" : "feet"}
          </button>
          <Link href="/login">
            <Glyph name="person" /> Sign in
          </Link>
        </div>
      )}
    </div>
  );
}
