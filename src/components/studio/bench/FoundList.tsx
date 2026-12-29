import type { ReactNode } from "react";

import type { Finding } from "./use-finding.ts";

export function FoundList({ finding: { found, at, point, run } }: { finding: Finding }): ReactNode {
  if (found.length === 0) {
    return <p className="draw-hint">Nothing is called that. Try another word, or ask the assistant.</p>;
  }
  return (
    <ul className="found-list">
      {found.map((item, index) => (
        <li key={item.id}>
          <button
            type="button"
            data-marked={index === at ? "" : undefined}
            aria-disabled={item.isOff}
            onPointerMove={() => point(index)}
            onClick={() => run(item)}
          >
            <item.Icon />
            <span>
              {item.label}
              <small>{item.detail}</small>
            </span>
            <em>{item.where}</em>
          </button>
        </li>
      ))}
    </ul>
  );
}
