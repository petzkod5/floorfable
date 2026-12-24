import type { ReactNode } from "react";

import { describeHome } from "../shared/describe-home.ts";
import { Glyph } from "../shared/Glyph.tsx";
import type { Prototype } from "../shared/use-prototype.ts";

import styles from "./rooms.module.css";

export function HomeCard({ prototype }: { prototype: Prototype }): ReactNode {
  const { title, plan, units, walkIn } = prototype;
  return (
    <section className={styles["card"]}>
      <h2>{title}</h2>
      <p>{describeHome(plan, units)}</p>
      <button type="button" className={styles["enter"]} onClick={walkIn}>
        <Glyph name="walk" /> Walk in the front door
      </button>
    </section>
  );
}
