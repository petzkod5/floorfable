import { acesFilmicToneMapping, wgslFn } from "three/tsl";
import type { Node } from "three/webgpu";

const colorLikeFilm = wgslFn(`
fn colorLikeFilm( light: vec3f ) -> vec3f {
  var seen = pow( clamp( light, vec3f( 0.0 ), vec3f( 1.0 ) ), vec3f( 1.0 / 2.2 ) );
  seen = mix( seen, seen * seen * ( 3.0 - 2.0 * seen ), 0.1 );
  let dark = ( 1.0 - seen ) * ( 1.0 - seen );
  seen += 0.03 * dark * dark;
  let brightness = dot( seen, vec3f( 0.2126, 0.7152, 0.0722 ) );
  let tint = mix( vec3f( -0.004, 0.0, 0.006 ), vec3f( 0.008, 0.003, -0.008 ), brightness );
  seen = mix( vec3f( brightness ), seen, 1.03 ) + tint;
  return pow( clamp( seen, vec3f( 0.0 ), vec3f( 1.0 ) ), vec3f( 2.2 ) );
}
`);

export function filmLook(light: Node, exposure: Node): Node {
  return colorLikeFilm(acesFilmicToneMapping(light, exposure));
}
