import type { ReactNode } from "react";

export type KeyHint = { keys: string[]; does: string; onUse?: () => void };

export function KeyHints({ hints }: { hints: KeyHint[] }): ReactNode {
  return (
    <ul className="key-hints">
      {hints.map(({ keys, does, onUse }) => (
        <li key={does}>
          {onUse ? (
            <button type="button" onClick={onUse}>
              <HintWords keys={keys} does={does} />
            </button>
          ) : (
            <HintWords keys={keys} does={does} />
          )}
        </li>
      ))}
    </ul>
  );
}

function HintWords({ keys, does }: Pick<KeyHint, "keys" | "does">): ReactNode {
  return (
    <>
      {keys.map((key) => (
        <kbd key={key}>{key}</kbd>
      ))}
      {does}
    </>
  );
}
