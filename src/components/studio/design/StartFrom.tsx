import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import type { FableSummary } from "../../../lib/fable.ts";
import { requestFables } from "../../fables/fables-api.ts";
import { useDesigner } from "./designer-context.ts";
import { requestTaste } from "./designs-api.ts";

const FAILED = "Those answers couldn't be copied. Try again.";

export function StartFrom(): ReactNode {
  const { ownerId, fableId, taste } = useDesigner();
  const fables = useOtherFables(ownerId, fableId);
  const [chosen, setChosen] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const source = fables.find(({ id }) => id === chosen) ?? fables[0];

  async function copy(id: string): Promise<void> {
    setProblem(null);
    try {
      const { answers } = await requestTaste(id, { ownerId });
      taste.change({ ...answers, rooms: [] });
    } catch {
      setProblem(FAILED);
    }
  }

  if (!source) {
    return null;
  }
  return (
    <div className="design-copy">
      <label className="design-field">
        Or start from the answers of
        <select value={source.id} onChange={({ target }) => setChosen(target.value)}>
          {fables.map(({ id, title }) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="quiet"
        onClick={() => {
          void copy(source.id);
        }}
      >
        Copy answers
      </button>
      {problem !== null && <p role="alert">{problem}</p>}
    </div>
  );
}

function useOtherFables(ownerId: string, fableId: string | null): FableSummary[] {
  const [fables, setFables] = useState<FableSummary[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    async function load(): Promise<void> {
      try {
        setFables(await requestFables(ownerId, controller.signal));
      } catch {
        setFables([]);
      }
    }
    void load();
    return () => controller.abort();
  }, [ownerId]);
  return fables.filter(({ id }) => id !== fableId);
}
