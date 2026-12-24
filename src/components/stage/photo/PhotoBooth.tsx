import Image from "next/image";
import { useEffect, useEffectEvent, useImperativeHandle, useLayoutEffect, useRef } from "react";
import type { ReactNode, Ref } from "react";

import { AlbumIcon, CameraIcon } from "../../Icons.tsx";
import type { PhotoProgress } from "./develop-photo.ts";
import { PhotoAlbum } from "./PhotoAlbum.tsx";
import { takeFocus } from "./take-focus.ts";
import type { Photo } from "./use-photo.ts";

export type Booth = { takePhoto: () => void; openAlbum: () => void };

export function PhotoBooth({ photo, booth }: { photo: Photo; booth: Ref<Booth> | undefined }): ReactNode {
  const { state, onTake, onOpenAlbum } = photo;
  useImperativeHandle(booth, () => ({ takePhoto: onTake, openAlbum: onOpenAlbum }));
  if (state.step === "waiting" && booth) {
    return null;
  }
  if (state.step === "waiting") {
    return (
      <div className="photo-buttons">
        <button type="button" aria-label="Take a photo" title="Take a photo" onClick={onTake}>
          <CameraIcon />
        </button>
        <button type="button" aria-label="Saved photos" title="Saved photos" onClick={onOpenAlbum}>
          <AlbumIcon />
        </button>
      </div>
    );
  }
  return <OpenBooth photo={photo} />;
}

function OpenBooth({ photo }: { photo: Photo }): ReactNode {
  const leave = useEffectEvent(photo.onClose);
  useEffect(() => {
    const listeners = new AbortController();
    const leaveOnEscape = ({ key }: KeyboardEvent): void => {
      if (key === "Escape") {
        leave();
      }
    };
    globalThis.addEventListener("keydown", leaveOnEscape, { signal: listeners.signal });
    return () => listeners.abort();
  }, []);

  return (
    <div className="photo-booth" role="group" aria-label="Photo">
      <BoothContent photo={photo} />
    </div>
  );
}

function BoothContent({ photo: { state, onFinish, onClose } }: { photo: Photo }): ReactNode {
  if (state.step === "developing") {
    return <Developing canvas={state.canvas} progress={state.progress} onFinish={onFinish} onCancel={onClose} />;
  }
  if (state.step === "ready") {
    return <Ready url={state.url} isSaved={state.isSaved} onClose={onClose} />;
  }
  if (state.step === "album") {
    return <PhotoAlbum onClose={onClose} />;
  }
  return state.step === "failed" && <Failed reason={state.reason} onClose={onClose} />;
}

type DevelopingProps = {
  canvas: HTMLCanvasElement;
  progress: PhotoProgress;
  onFinish: () => void;
  onCancel: () => void;
};

function Developing({ canvas, progress, onFinish, onCancel }: DevelopingProps): ReactNode {
  const { isVisible, share } = progress;
  const frame = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => frame.current?.replaceChildren(canvas), [canvas]);
  return (
    <>
      <div ref={frame} className="photo-picture" hidden={!isVisible} />
      <div className="photo-card">
        <p role="status">{isVisible ? "The photo is getting sharper" : "Getting the photo ready"}</p>
        <progress aria-label="Photo progress" value={isVisible ? share : undefined} />
        <div className="photo-actions">
          <button type="button" className="photo-main" disabled={!isVisible} onClick={onFinish}>
            Finish now
          </button>
          <button ref={takeFocus} type="button" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </>
  );
}

type ReadyProps = { url: string; isSaved: boolean; onClose: () => void };

function Ready({ url, isSaved, onClose }: ReadyProps): ReactNode {
  return (
    <>
      <div className="photo-picture">
        <Image src={url} alt="This view, finished" fill unoptimized />
      </div>
      <div className="photo-card">
        <p role="status">
          {isSaved
            ? "Your photo is ready and saved in this browser"
            : "Your photo is ready, but this browser couldn't save it. Download it to keep it."}
        </p>
        <div className="photo-actions">
          <a ref={takeFocus} className="photo-main" href={url} download="floorfable-photo.png">
            Download
          </a>
          <button type="button" onClick={onClose}>
            Back to the 3D view
          </button>
        </div>
      </div>
    </>
  );
}

function Failed({ reason, onClose }: { reason: string; onClose: () => void }): ReactNode {
  return (
    <div className="photo-card">
      <p role="alert">{reason}</p>
      <div className="photo-actions">
        <button ref={takeFocus} type="button" onClick={onClose}>
          Back to the 3D view
        </button>
      </div>
    </div>
  );
}
