const PLACES = `
uniform vec2 view;
uniform vec2 range;

float aheadOf( float depth ) {
  return range.x * range.y / ( range.y - depth * ( range.y - range.x ) );
}

vec3 placeAt( vec2 uv, float ahead ) {
  return vec3( ( uv * 2.0 - 1.0 ) * view, - 1.0 ) * ahead;
}
`;

const HALF_PLACES = `
${PLACES}
uniform highp sampler2D halfDepth;
uniform sampler2D facing;

vec3 placeOf( ivec2 pixel, float ahead ) {
  return placeAt( ( vec2( pixel * 2 ) + 0.5 ) / vec2( textureSize( depthBuffer, 0 ) ), ahead );
}

vec3 facingAt( ivec2 pixel ) {
  return texelFetch( facing, pixel, 0 ).xyz * 2.0 - 1.0;
}
`;

export const HALVE_DEPTH = `
${PLACES}
vec3 placeOf( ivec2 pixel ) {
  vec2 uv = ( vec2( pixel ) + 0.5 ) / vec2( textureSize( depthBuffer, 0 ) );
  return placeAt( uv, aheadOf( texelFetch( depthBuffer, pixel, 0 ).r ) );
}

vec3 slopeAlong( ivec2 pixel, ivec2 way, vec3 place ) {
  ivec2 last = textureSize( depthBuffer, 0 ) - 1;
  if ( any( lessThan( pixel, way ) ) ) {
    return placeOf( pixel + way ) - place;
  }
  vec3 before = place - placeOf( pixel - way );
  if ( any( greaterThan( pixel + way, last ) ) ) {
    return before;
  }
  vec3 after = placeOf( pixel + way ) - place;
  return abs( before.z ) < abs( after.z ) ? before : after;
}

void main() {
  ivec2 pixel = min( ivec2( gl_FragCoord.xy ) * 2, textureSize( depthBuffer, 0 ) - 1 );
  vec3 place = placeOf( pixel );
  vec3 facing = normalize( cross( slopeAlong( pixel, ivec2( 1, 0 ), place ), slopeAlong( pixel, ivec2( 0, 1 ), place ) ) );
  gl_FragDepth = texelFetch( depthBuffer, pixel, 0 ).r;
  gl_FragColor = vec4( facing * 0.5 + 0.5, 1.0 );
}
`;

export const FIND_OCCLUSION = `
${HALF_PLACES}
#define SAME_SURFACE 0.002
uniform float radius;
uniform float falloff;

const vec3 EVENLY = vec3( 0.819173, 0.671044, 0.549700 );

vec3 scatterAt( vec2 pixel ) {
  float swirl = fract( 52.982919 * fract( 0.067111 * pixel.x + 0.005837 * pixel.y ) );
  return vec3( swirl, fract( mat2( 0.754878, 0.569840, 0.569840, - 0.754878 ) * pixel ) );
}

void main() {
  ivec2 here = ivec2( gl_FragCoord.xy );
  float depth = texelFetch( halfDepth, here, 0 ).r;
  float ahead = aheadOf( depth );
  if ( depth == 1.0 ) {
    gl_FragColor = vec4( 1.0, ahead, 0.0, 1.0 );
    return;
  }
  ivec2 size = textureSize( halfDepth, 0 );
  vec3 place = placeOf( here, ahead );
  vec3 up = facingAt( here );
  vec3 side = normalize( cross( abs( up.y ) > 0.9 ? vec3( 1.0, 0.0, 0.0 ) : vec3( 0.0, 1.0, 0.0 ), up ) );
  vec3 front = cross( up, side );
  vec3 scatter = scatterAt( vec2( here ) );
  float hidden = 0.0;
  float seen = 0.0;
  for ( int i = 0; i < SAMPLES; i ++ ) {
    vec3 pick = fract( scatter + float( i ) * EVENLY );
    float angle = pick.x * 6.283185;
    vec3 way = ( side * cos( angle ) + front * sin( angle ) ) * sqrt( pick.y ) + up * sqrt( 1.0 - pick.y );
    vec3 at = place + way * radius * pick.z;
    vec2 uv = at.xy / ( - at.z * view ) * 0.5 + 0.5;
    if ( at.z < - range.x && all( equal( uv, clamp( uv, 0.0, 1.0 ) ) ) ) {
      ivec2 there = min( ivec2( uv * vec2( textureSize( depthBuffer, 0 ) ) * 0.5 + 0.25 ), size - 1 );
      float gap = - at.z - aheadOf( texelFetch( halfDepth, there, 0 ).r );
      hidden += there != here && gap > SAME_SURFACE * ahead ? smoothstep( 0.0, 1.0, falloff / gap ) : 0.0;
      seen += 1.0;
    }
  }
  gl_FragColor = vec4( 1.0 - hidden / max( seen, 1.0 ), ahead, 0.0, 1.0 );
}
`;

export const SMOOTH_OCCLUSION = `
#define REACH 4
${HALF_PLACES}
uniform float falloff;
uniform ivec2 along;

void main() {
  ivec2 here = ivec2( gl_FragCoord.xy );
  vec2 middle = texelFetch( inputBuffer, here, 0 ).rg;
  vec3 place = placeOf( here, middle.g );
  vec3 up = facingAt( here );
  ivec2 last = textureSize( inputBuffer, 0 ) - 1;
  float sum = middle.r;
  float total = 1.0;
  for ( int i = - REACH; i <= REACH; i ++ ) {
    ivec2 there = clamp( here + along * i, ivec2( 0 ), last );
    vec2 tap = texelFetch( inputBuffer, there, 0 ).rg;
    float share = i == 0 ? 0.0 : abs( i ) == REACH ? 0.5 : 1.0;
    share *= exp( - abs( dot( placeOf( there, tap.g ) - place, up ) ) / falloff );
    sum += tap.r * share;
    total += share;
  }
  gl_FragColor = vec4( sum / total, middle.g, 0.0, 1.0 );
}
`;

export const DARKEN_CORNERS = `
uniform mediump sampler2D occlusion;
uniform float strength;

void mainImage( const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor ) {
  ivec2 pixel = ivec2( uv * resolution );
  ivec2 last = textureSize( occlusion, 0 ) - 1;
  vec2 between = vec2( pixel & 1 ) * 0.5;
  float ahead = - getViewZ( depth );
  float sum = 0.0;
  float total = 0.0;
  for ( int x = 0; x <= 1; x ++ ) {
    for ( int y = 0; y <= 1; y ++ ) {
      vec2 tap = texelFetch( occlusion, min( ( pixel >> 1 ) + ivec2( x, y ), last ), 0 ).rg;
      vec2 near = mix( 1.0 - between, between, vec2( x, y ) );
      float share = near.x * near.y / ( 0.005 + abs( tap.g / ahead - 1.0 ) );
      sum += tap.r * share;
      total += share;
    }
  }
  float light = depth == 1.0 ? 1.0 : pow( sum / total, strength );
  outputColor = vec4( inputColor.rgb * light, inputColor.a );
}
`;
