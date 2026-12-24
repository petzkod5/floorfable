import type { ReactNode } from "react";

import { MenuView } from "../../../studio/menu/MenuView.tsx";
import { useAdmin } from "../AdminWorld.tsx";
import { describeTime } from "../words.ts";
import type { GoTo } from "./StudioMenu.tsx";
import styles from "./studio-menu.module.css";

export function LogPage({ goTo }: { goTo: GoTo }): ReactNode {
  const { world } = useAdmin();
  return (
    <MenuView title="Audit log" onBack={() => goTo("admin")}>
      <ul className={styles["items"]}>
        {world.log.map(({ id, at, by, did }) => (
          <li key={id}>
            {by} {did}
            <small>{describeTime(at)}</small>
          </li>
        ))}
      </ul>
    </MenuView>
  );
}
