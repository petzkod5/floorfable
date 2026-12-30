import type { Destination } from "../stage/destination.ts";
import type { Graphics } from "../stage/graphics.ts";
import type { FurnitureWindowControl } from "../stage/hand/carrying.ts";
import type { Photo } from "../stage/photo/use-photo.ts";
import type { ViewTurns } from "../stage/view-turns.ts";
import { useAssistant } from "./assistant/use-assistant.ts";
import type { Assistant } from "./assistant/use-assistant.ts";
import { useNotice } from "./dock/use-notice.ts";
import type { Notice } from "./dock/use-notice.ts";
import type { OpenPanel } from "./dock/use-open-panel.ts";
import { useStudioTools } from "./dock/use-studio-tools.ts";
import { useDrawing } from "./draw/use-drawing.ts";
import { useFlooring } from "./flooring/use-flooring.ts";
import type { HomeParts } from "./home-parts.ts";
import { useAdding } from "./plan/use-adding.ts";
import type { StudioParts } from "./studio-parts.ts";
import { useHomePhoto } from "./use-home-photo.ts";
import { useLook } from "./use-look.ts";
import { usePainting } from "./use-painting.ts";
import type { ViewSettings } from "./view-settings.ts";

export type StageParts = {
  graphics: Graphics;
  photo: Photo;
  furnitureWindow: FurnitureWindowControl;
  turns: ViewTurns;
};
type StudioOptions = { parts: HomeParts; panel: OpenPanel; settings: ViewSettings };
type StudioInUse = {
  studio: StudioParts;
  stage: StageParts;
  notice: Notice | null;
  assistant: Assistant;
  isAdding: boolean;
};

export function useStudioParts({ parts, panel, settings }: StudioOptions): StudioInUse {
  const { menu, saving, opener } = parts;
  const { homes, graphics, has3d, stay } = useLook(parts.homes, panel);
  const painting = usePainting(homes, panel);
  const photo = useHomePhoto(homes, stay);
  const { notice, say } = useNotice();
  const { arranging, adding, isAdding, furnitureWindow } = useAdding({ homes, panel, painting, settings, photo, say });
  const desk = useDrawing({ homes, panel, isPaused: photo.isOpen, units: settings.units, say });
  const layingFloors = useFlooring({ homes, panel, isPaused: photo.isOpen, units: settings.units, say });
  const shared = { homes, settings, panel, desk, layingFloors, adding, arranging, say };
  const { toolbox, floors, turns, moves } = useStudioTools({ ...shared, painting, photo, graphics }, has3d);
  const assistant = useAssistant({ homes, painting, has3d, settings, panel, say, saving, opener });

  function goToRoom(next: Destination): void {
    panel.close();
    painting.stopChoosing();
    homes.goToRoom(next, has3d ? "walk" : "plan");
  }

  const { decorating } = painting;
  return {
    studio: { ...shared, menu, toolbox, floors, moves, decorating, has3d, goToRoom },
    stage: { graphics, photo, furnitureWindow, turns },
    notice,
    assistant,
    isAdding,
  };
}
