// The darkroom: passes that turn the raw light of a scene into a picture. They steady the
// edges over several frames, carry the reader from one scene into the next, let bright
// things glow, and develop the result like film.

export const PRELUDE = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
vec3 decode(vec3 c) { c *= c; return c / max(1.0 - max(c.r, max(c.g, c.b)), 0.016); }
vec3 encode(vec3 c) { return sqrt(c / (1.0 + max(c.r, max(c.g, c.b)))); }
float sat(float x) { return clamp(x, 0.0, 1.0); }
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
`;

export const VERTEX = `#version 300 es
out vec2 vUv;
void main() {
  vUv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(vUv * 2.0 - 1.0, 0.0, 1.0);
}`;

// Blends the new frame into the previous ones. Old colour that no longer fits its
// surroundings is pulled back, so moving things do not leave ghosts.
export const RESOLVE = `${PRELUDE}
uniform sampler2D uFrameTex, uHistory;
uniform vec2 uTexel;
uniform float uBlend, uClamp;
void main() {
  vec3 now = texture(uFrameTex, vUv).rgb;
  vec3 mean = now, square = now * now;
  for (int i = 0; i < 9; i++) {
    if (i == 4) continue;
    vec3 c = texture(uFrameTex, vUv + uTexel * vec2(i % 3 - 1, i / 3 - 1)).rgb;
    mean += c; square += c * c;
  }
  mean /= 9.0;
  vec3 spread = sqrt(max(square / 9.0 - mean * mean, 0.0)) * 1.25 + 0.004;
  vec3 old = texture(uHistory, vUv).rgb;
  old = mix(old, clamp(old, mean - spread, mean + spread), uClamp);
  outColor = vec4(mix(old, now, uBlend), 1.0);
}`;

// The way from one scene to the next: the old view rushes past while the new one opens
// up inside it, first where the picture is dark.
export const PASSAGE = `${PRELUDE}
uniform sampler2D uOld, uNew;
uniform vec4 uOldView, uNewView; // shift x, shift y, zoom, blur
uniform float uMix, uAspect;
vec3 look(sampler2D tex, vec4 view) {
  vec2 uv = (vUv - 0.5) * view.z + 0.5 + view.xy;
  vec2 pull = (0.5 + view.xy * 1.6 - uv) * view.w;
  float start = hash(gl_FragCoord.xy);
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 10; i++) sum += texture(tex, clamp(uv + pull * (float(i) + start) / 10.0, 0.001, 0.999)).rgb;
  return sum / 10.0;
}
void main() {
  if (uMix <= 0.0) { outColor = vec4(look(uOld, uOldView), 1.0); return; }
  vec3 next = look(uNew, uNewView);
  if (uMix >= 1.0) { outColor = vec4(next, 1.0); return; }
  vec3 last = look(uOld, uOldView);
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
  float order = 0.45 * noise(p * 3.0) + 0.2 * noise(p * 9.0) + 0.35 * dot(last, vec3(0.33));
  float m = smoothstep(order - 0.02, order + 0.45, uMix * 1.45);
  // Blended as light, so that the middle of the passage does not turn grey.
  outColor = vec4(encode(mix(decode(last), decode(next), m)), 1.0);
}`;

export const BLOOM_DOWN = `${PRELUDE}
uniform sampler2D uSource;
uniform vec2 uTexel;
uniform float uFirst;
vec3 tap(vec2 o) {
  vec3 c = texture(uSource, vUv + o * uTexel).rgb;
  if (uFirst < 0.5) return c;
  c = decode(c);
  float peak = max(c.r, max(c.g, c.b));
  return min(c * smoothstep(0.35, 1.4, peak), 12.0) / (1.0 + peak * 0.25);
}
void main() {
  vec3 c = tap(vec2(0)) * 4.0 + tap(vec2(1)) + tap(vec2(-1)) + tap(vec2(1, -1)) + tap(vec2(-1, 1));
  outColor = vec4(c / 8.0, 1.0);
}`;

export const BLOOM_UP = `${PRELUDE}
uniform sampler2D uSource;
uniform vec2 uTexel;
void main() {
  vec3 c = vec3(0.0);
  c += texture(uSource, vUv + uTexel * vec2(-1, 0) * 2.0).rgb + texture(uSource, vUv + uTexel * vec2(1, 0) * 2.0).rgb;
  c += texture(uSource, vUv + uTexel * vec2(0, -1) * 2.0).rgb + texture(uSource, vUv + uTexel * vec2(0, 1) * 2.0).rgb;
  c += 2.0 * (texture(uSource, vUv + uTexel * vec2(-1, -1)).rgb + texture(uSource, vUv + uTexel * vec2(1, 1)).rgb);
  c += 2.0 * (texture(uSource, vUv + uTexel * vec2(1, -1)).rgb + texture(uSource, vUv + uTexel * vec2(-1, 1)).rgb);
  outColor = vec4(c / 12.0 * 0.85, 1.0);
}`;

export const DEVELOP = `${PRELUDE}
uniform sampler2D uSource, uBloom;
uniform vec2 uTexel;
uniform float uTime, uTension, uExposure;
vec3 filmic(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main() {
  vec2 d = vUv - 0.5;
  // A lens bends the colours apart toward its edges, more so when the reader is afraid.
  vec2 split = d * dot(d, d) * (0.002 + 0.005 * uTension);
  vec3 c = vec3(texture(uSource, vUv + split).r, texture(uSource, vUv).g, texture(uSource, vUv - split).b);
  // Restores the detail that blending and scaling have softened.
  vec3 around = texture(uSource, vUv + vec2(uTexel.x, 0)).rgb + texture(uSource, vUv - vec2(uTexel.x, 0)).rgb
              + texture(uSource, vUv + vec2(0, uTexel.y)).rgb + texture(uSource, vUv - vec2(0, uTexel.y)).rgb;
  c = clamp(c + clamp((c - around * 0.25) * 0.55, -0.05, 0.05), 0.0, 0.992);
  vec3 light = decode(c) + texture(uBloom, vUv).rgb * 0.16;
  vec3 col = pow(filmic(light * uExposure), vec3(1.0 / 2.2));
  float grey = dot(col, vec3(0.3, 0.59, 0.11));
  // Shadows lean toward blue and highlights toward candlelight.
  col += mix(vec3(-0.008, 0.0, 0.012), vec3(0.014, 0.004, -0.012), smoothstep(0.0, 0.7, grey)) * smoothstep(0.0, 0.08, grey);
  vec2 q = vUv * (1.0 - vUv);
  col *= 0.55 + 0.45 * pow(16.0 * q.x * q.y, 0.22);
  float grain = hash(gl_FragCoord.xy + fract(uTime) * 311.0) + hash(gl_FragCoord.yx + fract(uTime * 1.7) * 173.0) - 1.0;
  col += grain * 0.022 * (1.0 - 0.6 * grey);
  outColor = vec4(col, 1.0);
}`;
