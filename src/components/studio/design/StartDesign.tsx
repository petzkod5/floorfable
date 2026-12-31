import { useState } from "react";
import type { ReactNode } from "react";

import type { RoomPlace } from "../../../lib/design/design.ts";
import { isSameTaste, NO_ANSWERS } from "../../../lib/design/taste.ts";
import { Toggle } from "../../settings/Toggle.tsx";
import type { Home } from "../home.ts";
import { summarize } from "./describe-taste.ts";
import { useDesigner } from "./designer-context.ts";
import { RoomPicker } from "./RoomPicker.tsx";
import { StartFrom } from "./StartFrom.tsx";

export function StartDesign({ onAnswer }: { onAnswer: () => void }): ReactNode {
  const { homes, taste, problem, done } = useDesigner();
  const { answers, designedWith } = taste.profile;
  const isBlank = isSameTaste(answers, NO_ANSWERS);
  const isOld = designedWith !== null && !isSameTaste(designedWith, answers) && hasDesign(homes.home);
  return (
    <>
      {problem !== null && (
        <p className="design-problem" role="alert">
          {problem}
        </p>
      )}
      {done !== null && <p className="setting-note">{done}</p>}
      {isOld && (
        <p className="design-news">Your design is based on older answers. Make a new one to use your latest.</p>
      )}
      <p>{isBlank ? "Tell Claude what you like. Skip any question you want." : summarize(answers)}</p>
      <button type="button" className="quiet" onClick={onAnswer}>
        {isBlank ? "Answer questions" : "Change answers"}
      </button>
      {isBlank && <StartFrom />}
      <Scope label={isOld ? "Make a new design" : "Make a design"} />
    </>
  );
}

function Scope({ label }: { label: string }): ReactNode {
  const { homes, start } = useDesigner();
  const [room, setRoom] = useState<RoomPlace | null>(null);
  const [startOver, setStartOver] = useState(false);
  return (
    <div className="settings-section design-start">
      <RoomPicker home={homes.home} room={room} onChange={setRoom} />
      <Toggle label="Start over" isOn={startOver} onToggle={() => setStartOver(!startOver)} />
      <p className="setting-note">
        {startOver
          ? "Pieces you placed yourself are replaced too. Kitchen and bath fittings stay."
          : "Pieces you placed yourself stay where they are."}
      </p>
      <button type="button" className="primary" onClick={() => start({ room, startOver })}>
        {label}
      </button>
      <p className="setting-note">You see a preview first. Nothing changes until you keep it.</p>
    </div>
  );
}

function hasDesign({ floors }: Home): boolean {
  return floors.some(({ arrangement }) => arrangement?.pieces.some(({ placedBy }) => placedBy === "designer") ?? false);
}
