import type { ReactNode } from "react";

import { ChevronIcon } from "../../Icons.tsx";
import { takeFocus } from "../../take-focus.ts";
import type { HomeMenuControl, MenuPage } from "./use-home-menu.ts";

type MenuRowProps = {
  opens: MenuPage;
  menu: HomeMenuControl;
  Icon: () => ReactNode;
  label: string;
  detail: string;
};

export function MenuRow({ opens, menu, Icon, label, detail }: MenuRowProps): ReactNode {
  return (
    <button
      ref={menu.cameFrom === opens ? takeFocus : undefined}
      type="button"
      className="menu-row"
      onClick={() => menu.goTo(opens)}
    >
      <Icon />
      <span>
        {label}
        <small>{detail}</small>
      </span>
      <ChevronIcon />
    </button>
  );
}
