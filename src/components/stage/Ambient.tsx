import { useThree } from "@react-three/fiber";
import { useContext, useLayoutEffect } from "react";
import type { ReactNode } from "react";

import type { Daylight } from "../../lib/daylight.ts";
import { splitAmbient } from "./room-light.ts";
import { HasRoomPicture } from "./room-picture.ts";

export function Ambient({ light, corners }: { light: Daylight["sky"]; corners: number }): ReactNode {
  const scene = useThree((state) => state.scene);
  const { room, sky } = splitAmbient(light, useContext(HasRoomPicture));
  useLayoutEffect(() => {
    scene.environmentIntensity = room;
  }, [scene, room]);
  return (
    <>
      <hemisphereLight args={[light.color, light.bounce, sky]} />
      <directionalLight position={[1, 1.6, 0.4]} color={light.color} intensity={corners} />
      <directionalLight position={[-0.3, 0.6, -1]} color={light.color} intensity={corners / 2} />
    </>
  );
}
