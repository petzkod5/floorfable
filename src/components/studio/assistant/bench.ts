import type { Change } from "../../../lib/actions/action.ts";
import type { OpenHome } from "../../../lib/home/home.ts";
import type { Picture } from "../../../lib/picture.ts";
import type { Destination } from "../../stage/destination.ts";
import type { ViewMode } from "../../stage/view-mode.ts";

export type OfferedDeed =
  | { kind: "read-again"; picture: Picture; name: string; isRedrawn: boolean }
  | { kind: "open" | "delete"; fable: string; name: string };
export type Offer = { id: string; message: string; deed: OfferedDeed };

export type Hands = {
  has3d: boolean;
  opened: () => OpenHome;
  take: (message: string, after: OpenHome, change: Change) => void;
  showView: (mode: ViewMode) => void;
  goToRoom: (destination: Destination) => void;
  undo: () => string | null;
  redo: () => string | null;
};

export type Workplace = {
  hands: Hands;
  fableId: () => string | null;
  save: () => Promise<string | null>;
  describe: () => string;
  onSignedOut: () => void;
};

export type Bench = Hands & {
  message: string;
  ownerId: string;
  signal: AbortSignal;
  offer: (deed: OfferedDeed) => void;
};
