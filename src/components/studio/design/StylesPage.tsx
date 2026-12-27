import type { ReactNode } from "react";

import { STYLES } from "../../../lib/design/taste.ts";
import type { Style, Taste } from "../../../lib/design/taste.ts";
import { nameStyle } from "./describe-taste.ts";
import type { PageProps } from "./page-props.ts";
import { StylePicture } from "./StylePicture.tsx";

type Opinion = NonNullable<Taste["styles"][Style]>;

const OPINIONS: { value: Opinion; label: string }[] = [
  { value: "like", label: "Like" },
  { value: "dislike", label: "Dislike" },
];

export function StylesPage({ taste: { styles }, change }: PageProps): ReactNode {
  return (
    <ul className="style-list">
      {STYLES.map((style) => (
        <li key={style} data-opinion={styles[style]}>
          <StylePicture name={style} />
          <strong>{nameStyle(style)}</strong>
          <Opinions
            name={nameStyle(style)}
            chosen={styles[style] ?? null}
            onChoose={(opinion) => change({ styles: withOpinion(styles, style, opinion) })}
          />
        </li>
      ))}
    </ul>
  );
}

type OpinionsProps = { name: string; chosen: Opinion | null; onChoose: (opinion: Opinion | null) => void };

function Opinions({ name, chosen, onChoose }: OpinionsProps): ReactNode {
  return (
    <div className="switch" role="group" aria-label={name}>
      {OPINIONS.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          aria-pressed={chosen === value}
          onClick={() => onChoose(chosen === value ? null : value)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function withOpinion(styles: Taste["styles"], style: Style, opinion: Opinion | null): Taste["styles"] {
  const { [style]: _, ...others } = styles;
  return opinion ? { ...others, [style]: opinion } : others;
}
