import type { FableSummary } from "../../lib/fable.ts";
import { useSession } from "../account/use-session.ts";
import { useOpenPanel } from "./dock/use-open-panel.ts";
import type { OpenPanel } from "./dock/use-open-panel.ts";
import type { HomeParts } from "./home-parts.ts";
import { useShelf } from "./library/use-shelf.ts";
import type { Shelf } from "./library/use-shelf.ts";
import { useHomeMenu } from "./menu/use-home-menu.ts";
import { useSaving } from "./saving/use-saving.ts";
import { useAddress } from "./use-address.ts";
import { useFableOpener } from "./use-fable-opener.ts";
import { useHomes } from "./use-homes.ts";
import { usePlaces } from "./use-places.ts";
import type { Places } from "./use-places.ts";
import { useViewChoices } from "./use-view-choices.ts";
import type { ViewChoices } from "./use-view-choices.ts";

type Beginning = { ownerId: string; fables: FableSummary[]; wanted: string | null };
type StudioHome = {
  places: Places;
  parts: HomeParts;
  shelf: Shelf;
  panel: OpenPanel;
  view: ViewChoices;
  onSignedOut: () => void;
};

export function useStudioHome({ ownerId, fables, wanted }: Beginning): StudioHome {
  const { noteSignedOut: onSignedOut } = useSession();
  const panel = useOpenPanel();
  const saving = useSaving(ownerId);
  const { autosave } = saving;
  const places = usePlaces(wanted === null ? "library" : "studio", { panel, autosave });
  const menu = useHomeMenu(panel, places.enter);
  const control = useHomes({ ownerId, saving, onSignedOut, onFloorsFound: menu.offerFloors, onComeIn: places.enter });
  const { homes } = control;
  const { id, title } = homes.home;
  const view = useViewChoices(autosave, id);
  const arrival = { wanted, onRestore: view.restoreView, onMissed: places.leave, onStarted: panel.open };
  const opener = useFableOpener({ ...control, ...arrival, ownerId, saving });
  const shelf = useShelf(autosave, { ownerId, first: fables, title, isOnShow: places.place === "library" });
  useAddress({ places, fableId: opener.isArriving ? wanted : shelf.shownId, onOpen: opener.tryToOpen });
  return { places, parts: { homes, saving, opener, menu }, shelf, panel, view, onSignedOut };
}
