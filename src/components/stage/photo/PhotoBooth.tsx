import Image from "next/image";
import { useEffect, useEffectEvent, useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";

import { useSession } from "../../account/use-session.ts";
import { Switch } from "../../Switch.tsx";
import { takeFocus } from "../../take-focus.ts";
import { MODE_IN_USE } from "../../use-focus-heir.ts";
import { useFocusReturn } from "../../use-focus-return.ts";
import type { PhotoProgress } from "./develop-photo.ts";
import { PhotoAlbum } from "./PhotoAlbum.tsx";
import type { Photo } from "./use-photo.ts";

export function PhotoBooth({ photo }: { photo: Photo }): ReactNode {
  useFocusReturn(photo.isOpen, MODE_IN_USE);
  return photo.isOpen && <OpenBooth photo={photo} />;
}

function OpenBooth({ photo }: { photo: Photo }): ReactNode {
  const leave = useEffectEvent(photo.onClose);
  useEffect(() => {
    const listeners = new AbortController();
    const leaveOnEscape = ({ key }: KeyboardEvent): void => {
      if (key === "Escape" && !document.querySelector("dialog[open]")) {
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
  const { userId, isSignedIn } = useSession();
  if (!isSignedIn && state.step !== "failed") {
    return <Hidden onClose={onClose} />;
  }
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
      <Ready url={state.url} fileName={state.fileName} isSaved={state.isSaved} onClose={onClose}>
        {blurChoice}
      </Ready>
    );
  }
  if (state.step === "album") {
    return <PhotoAlbum ownerId={userId} onClose={onClose} />;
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
      <div className="panel photo-card">
        <p role="status">{isVisible ? "The photo is getting sharper" : "Getting the photo ready"}</p>
        <progress aria-label="Photo progress" value={isVisible ? share : undefined} />
        {children}
        <div className="photo-actions">
          <button type="button" className="quiet photo-main" disabled={!isVisible} onClick={onFinish}>
            Finish now
          </button>
          <button ref={takeFocus} type="button" className="quiet" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </>
  );
}

type ReadyProps = { url: string; fileName: string; isSaved: boolean; onClose: () => void; children: ReactNode };

function Ready({ url, fileName, isSaved, onClose, children }: ReadyProps): ReactNode {
  return (
    <>
      <div className="photo-picture">
        <Image src={url} alt="This view, finished" fill unoptimized />
      </div>
      <div className="panel photo-card">
        <p role="status">
          {isSaved
            ? "Your photo is ready and saved in this browser"
            : "Your photo is ready, but this browser couldn't save it. Download it to keep it."}
        </p>
        {children}
        <div className="photo-actions">
          <a ref={takeFocus} className="quiet photo-main" href={url} download={fileName}>
            Download
          </a>
          <button type="button" className="quiet" onClick={onClose}>
            Back to the 3D view
          </button>
        </div>
      </div>
    </>
  );
}

function Hidden({ onClose }: { onClose: () => void }): ReactNode {
  return (
    <Message onClose={onClose}>
      <p role="status">You were signed out, so your photos are hidden. Sign in again to see them.</p>
    </Message>
  );
}

function Failed({ reason, onClose }: { reason: string; onClose: () => void }): ReactNode {
  return (
    <Message onClose={onClose}>
      <p role="alert">{reason}</p>
    </Message>
  );
}

function Message({ onClose, children }: { onClose: () => void; children: ReactNode }): ReactNode {
  return (
    <div className="panel photo-card">
      {children}
      <div className="photo-actions">
        <button ref={takeFocus} type="button" className="quiet" onClick={onClose}>
          Back to the 3D view
        </button>
      </div>
    </div>
  );
}
