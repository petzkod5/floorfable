import type { ReactNode, Ref } from "react";

import { ChevronIcon, LogoMark } from "../../Icons.tsx";
import { panelId } from "../dock/use-open-panel.ts";
import type { Autosave } from "../saving/autosave.ts";
import { isFailing } from "../saving/describe-status.ts";
import { useSaveState } from "../saving/use-save-state.ts";
import type { Work } from "../saving/work.ts";
import type { HomeMenuControl } from "./use-home-menu.ts";

type HomeButtonProps = {
  ref: Ref<HTMLButtonElement>;
  name: string;
  menu: HomeMenuControl;
  autosave: Autosave<Work>;
};

export function HomeButton({ ref, name, menu, autosave }: HomeButtonProps): ReactNode {
  const { isOpen, toggle } = menu;
  const isNotSaved = useSaveState(autosave, ({ status }) => isFailing(status));
  return (
    <button
      ref={ref}
      type="button"
      className="home-button"
      aria-label={`${name}, home menu${isNotSaved ? ", not saved" : ""}`}
      aria-expanded={isOpen}
      aria-controls={panelId("home")}
      onClick={toggle}
    >
      <LogoMark size={28} />
      <span>{name}</span>
      <ChevronIcon />
      {isNotSaved && <i className="not-saved" title="Not saved" />}
    </button>
  );
}
