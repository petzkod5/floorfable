import { useId, useRef, useState } from "react";
import type { ReactNode } from "react";

import { Glyph } from "../shared/Glyph.tsx";
import type { Prototype } from "../shared/use-prototype.ts";
import { useShortcuts } from "../shared/use-shortcuts.ts";
import { CommandList } from "./CommandList.tsx";
import { commandsFor, findCommands } from "./commands.ts";
import type { Command } from "./commands.ts";
import type { Look } from "./look.ts";
import { pressKey } from "./press-key.ts";

import styles from "./one-line.module.css";

type CommandBarProps = {
  prototype: Prototype;
  now: string;
  isOpen: boolean;
  onOpen: (isOpen: boolean) => void;
  onTry: (look: Look) => void;
  onRun: (command: Command) => void;
};

const EXAMPLES = "Try “kitchen”, “6:30 pm” or “paint bedroom 1 navy”";

export function CommandBar({ prototype, now, isOpen, onOpen, onTry, onRun }: CommandBarProps): ReactNode {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState(-1);
  const found = findCommands(prototype, commandsFor(prototype), query);

  useShortcuts({
    "/": () => {
      requestAnimationFrame(() => input.current?.focus());
    },
  });

  function choose(index: number): void {
    setChosen(index);
    onTry(found[index]?.look ?? {});
  }

  function close(): void {
    onOpen(false);
    setQuery("");
    choose(-1);
    input.current?.blur();
  }

  function run(command: Command): void {
    close();
    onRun(command);
  }

  return (
    <div className={styles["bar"]}>
      {isOpen && <CommandList id={id} commands={found} chosen={chosen} onChoose={choose} onRun={run} />}
      <div className={styles["field"]}>
        <Glyph name="search" />
        <input
          ref={input}
          type="text"
          role="combobox"
          aria-label="What do you want to do?"
          aria-expanded={isOpen}
          aria-controls={id}
          aria-activedescendant={chosen >= 0 ? `${id}-${chosen}` : undefined}
          autoComplete="off"
          placeholder={EXAMPLES}
          value={query}
          onFocus={() => onOpen(true)}
          onBlur={close}
          onKeyDown={(event) => pressKey(event, { found, chosen, onChoose: choose, onRun: run, onClose: close })}
          onChange={(event) => {
            setQuery(event.target.value);
            choose(-1);
          }}
        />
        {!isOpen && <span>{now}</span>}
        <kbd>{isOpen ? "esc" : "/"}</kbd>
      </div>
    </div>
  );
}
