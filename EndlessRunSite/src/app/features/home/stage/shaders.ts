const NOISE = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; }
    return v;
  }
`;

export const WORLD_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorld;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

/** Céu com nuvens, estrelas e a lua que vai sendo encoberta pela Noite Eterna. */
export const SKY_FRAGMENT = /* glsl */ `
  uniform float uTime, uNight, uDawn;
  uniform vec3 uMoon, uTop, uHorizon, uNightTop, uNightHorizon, uDawnColor, uMoonColor;
  varying vec3 vWorld;
  ${NOISE}
  void main() {
    vec2 p = vWorld.xy;
    float h = smoothstep(-6.0, 34.0, p.y);
    vec3 col = mix(mix(uHorizon, uNightHorizon, uNight), mix(uTop, uNightTop, uNight), h);
    col = mix(col, uDawnColor, uDawn * (1.0 - smoothstep(-4.0, 24.0, p.y)));

    vec2 cell = floor(p * 1.1);
    float star = step(0.985, hash(cell)) * smoothstep(0.35, 0.0, length(fract(p * 1.1) - 0.5));
    col += star * h * (0.35 + 0.65 * uNight) * (0.6 + 0.4 * sin(uTime * 2.0 + hash(cell + 4.0) * 40.0));

    float d = length(p - uMoon.xy) / uMoon.z;
    float edge = 0.018;
    float disc = 1.0 - smoothstep(1.0 - edge, 1.0 + edge, d);
    float crater = fbm(p * 0.42 + 3.0);
    vec3 surface = uMoonColor * (0.72 + 0.4 * crater);
    vec2 shade = uMoon.xy + vec2(1.0, 0.55) * uMoon.z * 2.1 * (1.0 - uNight);
    float eclipse = 1.0 - smoothstep(1.0 - edge, 1.0 + edge, length(p - shade) / (uMoon.z * 0.985));
    vec3 halo = mix(uMoonColor * 0.3, vec3(1.0, 0.24, 0.02), uNight);
    col += halo * exp(-max(d - 1.0, 0.0) * mix(2.1, 4.5, uNight)) * (1.0 - disc);
    col = mix(col, mix(surface, uNightTop * 0.5, eclipse), disc);

    float clouds = fbm(vec2(p.x * 0.05 - uTime * 0.02, p.y * 0.13));
    clouds = smoothstep(0.42, 0.8, clouds) * (1.0 - smoothstep(16.0, 30.0, p.y));
    col = mix(col, col * 0.6 + uHorizon * 0.12, clouds * 0.75);

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

/** Névoa entre as fileiras de casas. */
export const MIST_FRAGMENT = /* glsl */ `
  uniform float uTime, uOffset, uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;
  varying vec3 vWorld;
  ${NOISE}
  void main() {
    vec2 p = vec2((vWorld.x + uOffset) * 0.16, vWorld.y * 0.42 - uTime * 0.05);
    float density = fbm(p + fbm(p * 1.7 + uTime * 0.04));
    float fade = smoothstep(0.0, 0.18, vUv.y) * (1.0 - smoothstep(0.2, 1.0, vUv.y));
    gl_FragColor = vec4(uColor, smoothstep(0.25, 0.85, density) * fade * uOpacity);
    #include <colorspace_fragment>
  }
`;

/** Brasas que sobem soltas e, no feitiço, giram em volta de Pumpkin. */
export const EMBER_VERTEX = /* glsl */ `
  attribute vec4 aSeed;
  uniform float uTime, uSpell, uScale;
  uniform vec3 uHero;
  varying float vAlpha;
  varying float vSpell;
  void main() {
    float life = fract(uTime * (0.05 + aSeed.w * 0.07) + aSeed.x);
    vec3 free = vec3((aSeed.y - 0.5) * 16.0 - life * 3.0 + sin(uTime + aSeed.z * 20.0) * 0.3,
                     life * 6.0, (aSeed.z - 0.6) * 9.0);
    float turn = aSeed.x * 6.283 + uTime * (1.4 + aSeed.w) + life * 5.0;
    float radius = 0.65 + aSeed.y * 0.6 + sin(life * 3.14) * 0.3;
    vec3 swirl = uHero + vec3(cos(turn) * radius, life * 2.3, sin(turn) * radius);
    vec4 view = modelViewMatrix * vec4(mix(free, swirl, uSpell), 1.0);
    vAlpha = sin(life * 3.14159) * (0.45 + 0.55 * aSeed.w);
    vSpell = uSpell;
    gl_PointSize = uScale * (0.03 + aSeed.w * 0.05) / -view.z;
    gl_Position = projectionMatrix * view;
  }
`;

export const EMBER_FRAGMENT = /* glsl */ `
  varying float vAlpha;
  varying float vSpell;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float core = smoothstep(0.5, 0.0, d);
    vec3 color = mix(vec3(1.0, 0.36, 0.03), vec3(0.12, 0.9, 0.25), vSpell);
    gl_FragColor = vec4(color * (0.6 + core), core * core * vAlpha);
    #include <colorspace_fragment>
  }
`;

export const BAT_VERTEX = /* glsl */ `
  attribute vec4 aSeed;
  uniform float uTime;
  void main() {
    vec3 p = position;
    p.y += abs(p.x) * sin(uTime * (9.0 + aSeed.w * 5.0) + aSeed.x * 20.0) * 0.9;
    p *= 0.35 + aSeed.w * 0.4;
    float path = fract(aSeed.x + uTime * (0.018 + aSeed.y * 0.02));
    p += vec3(24.0 - path * 48.0, 7.0 + aSeed.y * 8.0 + sin(uTime * 0.8 + aSeed.z * 30.0) * 0.9, -18.0 - aSeed.z * 14.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

export const BAT_FRAGMENT = /* glsl */ `
  void main() { gl_FragColor = vec4(0.03, 0.02, 0.06, 1.0); }
`;
