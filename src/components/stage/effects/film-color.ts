import { acesFilmicToneMapping, clamp, dot, float, Fn as shader, mix, pow, step, vec3 } from "three/tsl";
import type { Node } from "three/webgpu";

const EYE = vec3(0.2126, 0.7152, 0.0722);
const DARK = 0.0728;
const DARK_CURVE = 7.64;

const colorLikeFilm = shader(([light, exposure]: [Node, Node]) => {
  const developed = vec3(0).toVar();
  developed.assign(acesFilmicToneMapping(light, exposure));
  const plain = pow(clamp(developed, 0, 1), vec3(1 / 2.2)).toVar();
  const steep = plain.mul(plain).mul(float(3).sub(plain.mul(2)));
  const contrasted = mix(plain, steep, 0.1).toVar();
  const dark = contrasted.oneMinus().mul(contrasted.oneMinus()).toVar();
  const seen = contrasted.add(dark.mul(dark).mul(0.03)).toVar();
  const brightness = dot(seen, EYE).toVar();
  const tint = mix(vec3(-0.004, 0, 0.006), vec3(0.008, 0.003, -0.008), brightness);
  return clamp(mix(vec3(brightness), seen, 1.03).add(tint), 0, 1);
});

export const filmLook = shader(([light, exposure]: [Node, Node]) => pow(colorLikeFilm(light, exposure), vec3(2.2)));

export const filmOnScreen = shader(([light]: [Node<"vec3">]) => {
  const seen = colorLikeFilm(light, float(1)).toVar();
  const bright = pow(seen, vec3(2.2 / 2.4))
    .mul(1.055)
    .sub(0.055);
  const dark = seen.mul(seen).mul(DARK_CURVE);
  return mix(bright, dark, step(seen, vec3(DARK)));
});
