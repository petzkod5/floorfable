import Image from "next/image";
import { useEffect, useEffectEvent, useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";

import { Switch } from "../../Switch.tsx";
import { takeFocus } from "../../take-focus.ts";
import type { PhotoProgress } from "./develop-photo.ts";
import { PhotoAlbum } from "./PhotoAlbum.tsx";
import type { Photo } from "./use-photo.ts";

export function PhotoBooth({ photo }: { photo: Photo }): ReactNode {
  return photo.isOpen && <OpenBooth photo={photo} />;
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

function BoothContent({ photo }: { photo: Photo }): ReactNode {
  const { state, onFinish, onClose } = photo;
  const blurChoice = <BlurChoice photo={photo} />;
  if (state.step === "developing") {
    return (
      <Developing canvas={state.canvas} progress={state.progress} onFinish={onFinish} onCancel={onClose}>
        {blurChoice}
      </Developing>
    );
  }
  if (state.step === "ready") {
    return (
      <Ready url={state.url} isSaved={state.isSaved} onClose={onClose}>
        {blurChoice}
      </Ready>
    );
  }
  if (state.step === "album") {
    return <PhotoAlbum onClose={onClose} />;
  }
  return state.step === "failed" && <Failed reason={state.reason} onClose={onClose} />;
}

function BlurChoice({ photo: { blur, onChangeBlur } }: { photo: Photo }): ReactNode {
  return (
    <div className="setting">
      <span>Background blur</span>
      <Switch
        label="Background blur"
        options={[
          { value: "off", label: "Off" },
          { value: "soft", label: "Soft" },
          { value: "strong", label: "Strong" },
        ]}
        value={blur}
        onChange={(next) => {
          if (next !== blur) {
            onChangeBlur(next);
          }
        }}
      />
    </div>
  );
}

type DevelopingProps = {
  children: ReactNode;
  canvas: HTMLCanvasElement;
  progress: PhotoProgress;
  onFinish: () => void;
  onCancel: () => void;
};

function Developing({ canvas, progress, onFinish, onCancel, children }: DevelopingProps): ReactNode {
  const { isVisible, share } = progress;
  const frame = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => frame.current?.replaceChildren(canvas), [canvas]);
  return (
    <>
      <div ref={frame} className="photo-picture" hidden={!isVisible} />
      <div className="photo-card">
        <p role="status">{isVisible ? "The photo is getting sharper" : "Getting the photo ready"}</p>
        <progress aria-label="Photo progress" value={isVisible ? share : undefined} />
        {children}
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

type ReadyProps = { url: string; isSaved: boolean; onClose: () => void; children: ReactNode };

function Ready({ url, isSaved, onClose, children }: ReadyProps): ReactNode {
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
        {children}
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
