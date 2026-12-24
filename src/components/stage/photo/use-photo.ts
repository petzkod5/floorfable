import type { RootState } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";

import type { Slab } from "../../../lib/plan/roof.ts";
import { freeMouse } from "../../held-mouse.ts";
import { asWebGpu } from "../create-renderer.ts";
import type { PhotoProgress } from "./develop-photo.ts";
import { savePhoto } from "./photo-store.ts";
import { requestGpu } from "./request-gpu.ts";

export type PhotoState =
  | { step: "waiting" }
  | { step: "album" }
  | { step: "developing"; canvas: HTMLCanvasElement; progress: PhotoProgress }
  | { step: "ready"; url: string; isSaved: boolean }
  | { step: "failed"; reason: string };
export type Photo = {
  live: RefObject<RootState | null>;
  state: PhotoState;
  isOpen: boolean;
  onTake: () => void;
  onOpenAlbum: () => void;
  onFinish: () => void;
  onClose: () => void;
};
type FindRoof = () => Slab[];
type Session = { cancel: AbortController; finish: AbortController };

const WAITING: PhotoState = { step: "waiting" };
const NOT_STARTED: PhotoProgress = { isVisible: false, share: 0 };
const UNSUPPORTED =
  "This device can't take photos. They're drawn with WebGPU, which needs an up-to-date browser, such as Chrome, Edge or Safari, and a graphics card it can use. Everything else still works.";
const FAILED = "The photo couldn't be finished. Check your connection and try again, or make the window smaller.";

export function usePhoto(findRoof: FindRoof): Photo {
  const live = useRef<RootState | null>(null);
  const [state, setState] = useState<PhotoState>(WAITING);
  const session = useRef<Session | null>(null);

  useEffect(() => () => session.current?.cancel.abort(), []);
  const url = state.step === "ready" ? state.url : "";
  useEffect(() => () => URL.revokeObjectURL(url), [url]);

  async function take(): Promise<void> {
    const view = live.current?.get();
    if (!view || session.current) {
      return;
    }
    const mine = { cancel: new AbortController(), finish: new AbortController() };
    session.current = mine;
    const show = (next: PhotoState): void => {
      if (session.current === mine && !mine.cancel.signal.aborted) {
        setState(next);
      }
    };
    const canvas = document.createElement("canvas");
    show({ step: "developing", canvas, progress: NOT_STARTED });
    show(
      await develop({
        view,
        roof: findRoof(),
        canvas,
        session: mine,
        onProgress: (progress) => show({ step: "developing", canvas, progress }),
      }),
    );
  }

  function onTake(): void {
    freeMouse();
    void take();
  }

  function close(): void {
    session.current?.cancel.abort();
    session.current = null;
    setState(WAITING);
  }

  return {
    live,
    state,
    isOpen: state.step !== "waiting",
    onTake,
    onOpenAlbum: () => setState({ step: "album" }),
    onFinish: () => session.current?.finish.abort(),
    onClose: close,
  };
}

function timesItFits({ gl, size }: RootState): number {
  const stage = gl.domElement.closest(".stage");
  return stage ? Math.min(stage.clientWidth / size.width, stage.clientHeight / size.height) : 1;
}

type Order = {
  view: RootState;
  roof: Slab[];
  canvas: HTMLCanvasElement;
  session: Session;
  onProgress: (progress: PhotoProgress) => void;
};

async function develop({ view, roof, canvas, session, onProgress }: Order): Promise<PhotoState> {
  const device = await requestGpu();
  if (!device) {
    return { step: "failed", reason: UNSUPPORTED };
  }
  try {
    const { takePhoto } = await import("./take-photo.ts");
    const picture = await takePhoto({ ...view, gl: asWebGpu(view.gl) }, roof, {
      device,
      canvas,
      view: { ...view.size, ratio: view.viewport.dpr * timesItFits(view) },
      cancelled: session.cancel.signal,
      enough: session.finish.signal,
      onProgress,
    });
    session.cancel.signal.throwIfAborted();
    const isSaved = await savePhoto(picture);
    return { step: "ready", url: URL.createObjectURL(picture), isSaved };
  } catch (error) {
    if (!session.cancel.signal.aborted) {
      console.error(error);
    }
    return { step: "failed", reason: FAILED };
  } finally {
    device.destroy();
  }
}
