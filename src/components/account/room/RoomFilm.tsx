import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { publicUrl } from "../../../lib/public-url.ts";
import { PauseButton } from "./PauseButton.tsx";

const FILMS = {
  wide: { name: "room", av1: "av01.0.08M.10" },
  tall: { name: "room-phone", av1: "av01.0.04M.10" },
};

type RoomFilmProps = { shape: keyof typeof FILMS; isPaused: boolean; onTogglePause: () => void };

export function RoomFilm({ shape, isPaused, onTogglePause }: RoomFilmProps): ReactNode {
  const video = useRef<HTMLVideoElement>(null);
  const [isShowing, setIsShowing] = useState(false);
  const { name, av1 } = FILMS[shape];

  useEffect(() => {
    const film = video.current;
    if (!film) {
      return;
    }
    const follow = (): void => {
      if (isPaused || document.hidden) {
        film.pause();
      } else {
        void playQuietly(film);
      }
    };
    follow();
    document.addEventListener("visibilitychange", follow);
    return () => document.removeEventListener("visibilitychange", follow);
  }, [isPaused]);

  return (
    <>
      <video
        ref={video}
        className="room"
        data-showing={isShowing}
        aria-hidden="true"
        tabIndex={-1}
        muted
        playsInline
        loop
        preload="auto"
        onPlaying={() => setIsShowing(true)}
        onError={() => setIsShowing(false)}
      >
        <source src={publicUrl(`/sign-in/${name}.webm`)} type={`video/webm; codecs=${av1}`} />
        <source src={publicUrl(`/sign-in/${name}.mp4`)} type="video/mp4" />
      </video>
      {isShowing && <PauseButton isPaused={isPaused} onToggle={onTogglePause} />}
    </>
  );
}

async function playQuietly(film: HTMLVideoElement): Promise<void> {
  try {
    await film.play();
  } catch {
    film.pause();
  }
}
