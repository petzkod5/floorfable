import type { RootState } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";

import { freeMouse } from "../../held-mouse.ts";
import { isMissingFile, RELOAD_FOR_FILES } from "../../missing-files.ts";
import type { PhotoProgress } from "./develop-photo.ts";
import type { PhotoBlur } from "./photo-blur.ts";
import { photoFileName } from "./photo-name.ts";
import { savePhoto } from "./photo-store.ts";
import type { PhotoSubject } from "./photo-store.ts";
import { requestGpu } from "./request-gpu.ts";
import type { PhotoOptions, RoofsOver } from "./take-photo.ts";

export type PhotoState =
  | { step: "waiting" }
  | { step: "album" }
  | { step: "developing"; canvas: HTMLCanvasElement; progress: PhotoProgress }
  | { step: "ready"; url: string; fileName: string; isSaved: boolean }
  | { step: "failed"; reason: string };
export type Photo = {
  live: RefObject<RootState | null>;
  state: PhotoState;
  blur: PhotoBlur;
  isOpen: boolean;
  onTake: () => void;
  onChangeBlur: (blur: PhotoBlur) => void;
  onOpenAlbum: () => void;
  onFinish: () => void;
  onClose: () => void;
};
type Session = { cancel: AbortController; finish: AbortController };

const WAITING: PhotoState = { step: "waiting" };
const NOT_STARTED: PhotoProgress = { isVisible: false, share: 0 };
const UNSUPPORTED =
  "This device can't take photos. They're drawn with WebGPU, which needs an up-to-date browser, such as Chrome, Edge or Safari, and a graphics card it can use. Everything else still works.";
const FAILED = "The photo couldn't be finished. Check your connection and try again, or make the window smaller.";

export function usePhoto(findRoofs: () => RoofsOver, findSubject: () => PhotoSubject): Photo {
  const live = useRef<RootState | null>(null);
  const [state, setState] = useState<PhotoState>(WAITING);
  const [blur, setBlur] = useState<PhotoBlur>("off");
  const session = useRef<Session | null>(null);

  useEffect(() => () => session.current?.cancel.abort(), []);
  useFreedUrl(state.step === "ready" ? state.url : "");

  async function take(wanted: PhotoBlur): Promise<void> {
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
        options: { roofs: findRoofs(), blur: wanted },
        subject: findSubject(),
        canvas,
        session: mine,
        onProgress: (progress) => show({ step: "developing", canvas, progress }),
      }),
    );
  }

  function stop(): void {
    session.current?.cancel.abort();
    session.current = null;
  }

  function changeBlur(next: PhotoBlur): void {
    setBlur(next);
    stop();
    void take(next);
  }

  function close(): void {
    stop();
    setState(WAITING);
  }

  return {
    live,
    state,
    blur,
    isOpen: state.step !== "waiting",
    onTake: () => {
      freeMouse();
      void take(blur);
    },
    onChangeBlur: changeBlur,
    onOpenAlbum: () => setState({ step: "album" }),
    onFinish: () => session.current?.finish.abort(),
    onClose: close,
  };
}

function useFreedUrl(url: string): void {
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
}

function timesItFits({ gl, size }: RootState): number {
  const stage = gl.domElement.closest(".stage");
  return stage ? Math.min(stage.clientWidth / size.width, stage.clientHeight / size.height) : 1;
}

type Order = {
  view: RootState;
  options: PhotoOptions;
  subject: PhotoSubject;
  canvas: HTMLCanvasElement;
  session: Session;
  onProgress: (progress: PhotoProgress) => void;
};

async function develop({ view, options, subject, canvas, session, onProgress }: Order): Promise<PhotoState> {
  const device = await requestGpu();
  if (!device) {
    return { step: "failed", reason: UNSUPPORTED };
  }
  try {
    const { takePhoto } = await import("./take-photo.ts");
    const picture = await takePhoto(view, options, {
      device,
      canvas,
      view: { ...view.size, ratio: view.viewport.dpr * timesItFits(view) },
      cancelled: session.cancel.signal,
      enough: session.finish.signal,
      onProgress,
    });
    session.cancel.signal.throwIfAborted();
    const photo = { ...subject, takenAt: Date.now(), picture };
    const isSaved = await savePhoto(photo);
    return { step: "ready", url: URL.createObjectURL(picture), fileName: photoFileName(photo), isSaved };
  } catch (error) {
    if (!session.cancel.signal.aborted) {
      console.error(error);
    }
    return { step: "failed", reason: isMissingFile(error) ? RELOAD_FOR_FILES : FAILED };
  } finally {
    device.destroy();
  }
}
