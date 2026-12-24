import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

import { Glyph } from "../shared/Glyph.tsx";
import type { Command } from "./commands.ts";

import styles from "./one-line.module.css";

type CommandListProps = {
  id: string;
  commands: Command[];
  chosen: number;
  onChoose: (index: number) => void;
  onRun: (command: Command) => void;
};

export function CommandList({ id, commands, chosen, onChoose, onRun }: CommandListProps): ReactNode {
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    list.current?.children[chosen]?.scrollIntoView({ block: "nearest" });
  }, [chosen]);
  return (
    <div ref={list} id={id} role="listbox" aria-label="Commands" className={styles["list"]}>
      {commands.map((command, index) => (
        <button
          key={command.label}
          id={`${id}-${index}`}
          type="button"
          role="option"
          tabIndex={-1}
          aria-selected={index === chosen}
          onPointerMove={() => {
            if (index !== chosen) {
              onChoose(index);
            }
          }}
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => onRun(command)}
        >
          {command.swatch === undefined ? (
            <Glyph name={command.glyph} />
          ) : (
            <i style={{ backgroundColor: command.swatch }} />
          )}
          {command.label}
          <small>{command.aside}</small>
        </button>
      ))}
      {commands.length === 0 && <p>Nothing matches. Try a room, a color or a time.</p>}
    </div>
  );
}
