import { Light } from "three";
import { attribute, float, luminance, max, min, mix, normalWorld, varying, vec4 } from "three/tsl";
import { AnalyticLightNode, PhysicalLightingModel } from "three/webgpu";
import type { Node, NodeBuilder } from "three/webgpu";

import { evenLamps } from "../lamps.ts";
import { evenShare, lampAtlas, lampColor, lightAtlas, measuredShare, readsAtlas } from "./light-atlas.ts";
import { LIGHT_SPOT } from "./patches.ts";

type DirectInput = Parameters<PhysicalLightingModel["direct"]>[0];
type IndirectLight = { irradiance: Node<"vec3">; iblIrradiance: Node<"vec3">; radiance: Node<"vec3"> };
type LightHere = { measured: Node<"vec4">; even: Node<"float"> };

const BRIGHTEST_SHEEN = 1.5;
const DARKEST = 1e-4;
const FROM_OVERHEAD = 0.12;
const OUTSHONE = 0.55;

export class MeasuredLighting extends PhysicalLightingModel {
  protected readonly lightOn: (builder: NodeBuilder) => Node<"vec4"> = lightOnSpots;
  private light: LightHere | null = null;

  override start(builder: NodeBuilder): void {
    this.light = readsAtlas() ? shareOut(this.lightOn(builder)) : null;
    super.start(builder);
  }

  override direct(input: DirectInput, builder: NodeBuilder): void {
    const { light } = this;
    const { lightColor, lightNode } = input;
    const isEven = light !== null && isColor(lightColor) && !castsShadow(lightNode);
    super.direct(isEven ? { ...input, lightColor: lightColor.mul(light.even) } : input, builder);
  }

  override indirect(builder: NodeBuilder): void {
    const { context } = builder;
    if (isIndirectLight(context)) {
      const usual = max(luminance(context.irradiance.add(context.iblIrradiance)), DARKEST).toVar();
      addEvenLamps(context);
      if (this.light) {
        swapLight(context, this.light, usual);
      }
    }
    super.indirect(builder);
  }
}

function lightOnSpots({ geometry }: NodeBuilder): Node<"vec4"> {
  return geometry.hasAttribute(LIGHT_SPOT) ? lightAt(varying(attribute<"vec2">(LIGHT_SPOT, "vec2"))) : vec4(0);
}

export function lightAt(spot: Node<"vec2">): Node<"vec4"> {
  const lamps = lampColor.mul(lampAtlas.node.sample(spot).r).toVar();
  return lightAtlas.node.sample(spot).add(vec4(lamps, 0)).mul(measuredShare).toVar();
}

function shareOut(measured: Node<"vec4">): LightHere {
  return { measured, even: float(1).sub(measured.a).mul(evenShare).toVar() };
}

function addEvenLamps({ irradiance, iblIrradiance }: IndirectLight): void {
  const fromSky = evenLamps.r.mul(OUTSHONE).oneMinus();
  irradiance.assign(irradiance.mul(fromSky).add(evenLamps.mul(normalWorld.y.mul(FROM_OVERHEAD).add(1))));
  iblIrradiance.mulAssign(fromSky);
}

function swapLight(
  { irradiance, iblIrradiance, radiance }: IndirectLight,
  { measured, even }: LightHere,
  usual: Node<"float">,
): void {
  const sheen = min(luminance(measured.rgb).div(usual), BRIGHTEST_SHEEN).toVar();
  irradiance.assign(irradiance.mul(even).add(measured.rgb));
  iblIrradiance.mulAssign(even);
  const roomTint = measured.rgb.div(max(luminance(measured.rgb), DARKEST));
  const fromRoom = roomTint.mul(luminance(radiance));
  radiance.assign(mix(radiance, fromRoom, min(lampColor.r, 1).mul(measured.a)).mul(even.add(sheen)));
}

function castsShadow(node: Node): boolean {
  return node instanceof AnalyticLightNode && node.light instanceof Light && node.light.castShadow;
}

function isColor(node: Node): node is Node<"vec3"> {
  return "mul" in node;
}

function isIndirectLight(context: unknown): context is IndirectLight {
  return typeof context === "object" && context !== null && "irradiance" in context && "iblIrradiance" in context;
}
