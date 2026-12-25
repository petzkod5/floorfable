import { Light } from "three";
import { attribute, float, luminance, max, min, mix, varying, vec3, vec4 } from "three/tsl";
import { AnalyticLightNode, PhysicalLightingModel } from "three/webgpu";
import type { Node, NodeBuilder } from "three/webgpu";

import { evenShare, lampAtlas, lampColor, lightAtlas, measuredShare, readsAtlas } from "./light-atlas.ts";
import { LIGHT_SPOT } from "./patches.ts";

type DirectInput = Parameters<PhysicalLightingModel["direct"]>[0];
type IndirectLight = { irradiance: Node<"vec3">; iblIrradiance: Node<"vec3">; radiance: Node<"vec3"> };
type LightHere = { measured: Node<"vec4">; even: Node<"float"> };

const BRIGHTEST_SHEEN = 1.5;
const DARKEST = 1e-4;

export class MeasuredLighting extends PhysicalLightingModel {
  private light: LightHere | null = null;

  override start(builder: NodeBuilder): void {
    this.light = readsAtlas() ? lightHere(builder) : null;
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
    if (this.light && isIndirectLight(context)) {
      swapLight(context, this.light);
    }
    super.indirect(builder);
  }
}

function lightHere({ geometry }: NodeBuilder): LightHere {
  const spot = varying(attribute<"vec2">(LIGHT_SPOT, "vec2"));
  const hasSpot = geometry.hasAttribute(LIGHT_SPOT);
  const lamps = hasSpot ? lampColor.mul(lampAtlas.node.sample(spot).r).toVar() : vec3(0);
  const measured = hasSpot ? lightAtlas.node.sample(spot).add(vec4(lamps, 0)).mul(measuredShare).toVar() : vec4(0);
  return { measured, even: float(1).sub(measured.a).mul(evenShare).toVar() };
}

function swapLight({ irradiance, iblIrradiance, radiance }: IndirectLight, { measured, even }: LightHere): void {
  const usual = max(luminance(irradiance.add(iblIrradiance)), DARKEST);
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
