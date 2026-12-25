import { BoxGeometry, Color, DataTexture, HalfFloatType, LinearFilter, Mesh, PlaneGeometry } from "three";

import { sunStrength } from "../../../lib/daylight.ts";
import { SKY_COLUMNS, SKY_ROWS } from "../../../lib/sky-data.ts";
import type { SkyData } from "../../../lib/sky-data.ts";
import { sunDirection } from "../../../lib/sun.ts";
import type { SunPosition } from "../../../lib/sun.ts";
import { THEN_THE_SKY } from "../draw-order.ts";
import { sunColumn } from "./air.ts";
import { skyFrame } from "./sky-frame.ts";
import { LOWEST_DRAWN, skyLight } from "./sky-light.ts";
import type { SkyLight } from "./sky-light.ts";
import { createDome, createHaze, createSkyInputs } from "./sky-material.ts";
import type { SkyMaterial } from "./sky-material.ts";

export type Fade = [near: number, far: number];

const SUN_DISC = 24;
const FULL_DISC_ALTITUDE = 2;

export class Sky {
  readonly dome: Mesh<BoxGeometry, SkyMaterial>;
  readonly haze: Mesh<PlaneGeometry, SkyMaterial>;
  private readonly data: SkyData;
  private readonly inputs = createSkyInputs();
  private readonly scattering: DataTexture;

  constructor(data: SkyData) {
    this.data = data;
    this.scattering = smoothly(new DataTexture(data.scattering, SKY_COLUMNS, SKY_ROWS));
    const source = { inputs: this.inputs, scattering: this.scattering };
    this.dome = alwaysDrawn(new Mesh(new BoxGeometry(2, 2, 2), createDome(source)));
    this.haze = alwaysDrawn(new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), createHaze(source)));
    this.haze.renderOrder = THEN_THE_SKY;
  }

  lightAt(altitude: number): SkyLight {
    return skyLight(this.data, altitude);
  }

  setSun({ altitude, azimuth }: SunPosition, facing: number, { light, exposure, night }: SkyLight): void {
    const { inputs } = this;
    const drawn = Math.max(altitude, LOWEST_DRAWN);
    const frame = inputs.frame.value.copy(skyFrame(facing));
    inputs.sun.value.set(...sunDirection({ altitude: drawn, azimuth }, facing)).transformDirection(frame);
    inputs.sunColumn.value = sunColumn(drawn);
    inputs.exposure.value.copy(exposure);
    inputs.night.value = night;
    const strength = Math.min(1, sunStrength(altitude) / sunStrength(FULL_DISC_ALTITUDE));
    inputs.disc.value.setFromColor(new Color(light.sun.color)).multiplyScalar(SUN_DISC * strength);
  }

  setFlat(color: Color): void {
    this.inputs.flatSky.value.setFromColor(color);
  }

  setFade(fade: Fade): void {
    this.inputs.fade.value.set(...fade);
  }

  setShown(shown: number): void {
    this.inputs.shown.value = shown;
  }

  dispose(): void {
    this.scattering.dispose();
    for (const mesh of [this.dome, this.haze]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
}

function smoothly(texture: DataTexture): DataTexture {
  texture.type = HalfFloatType;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function alwaysDrawn<Kind extends Mesh>(mesh: Kind): Kind {
  mesh.frustumCulled = false;
  return mesh;
}
