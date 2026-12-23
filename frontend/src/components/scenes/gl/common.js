// GLSL shared by every cinematic scene. A scene file exports one string that defines
//   vec3 scene(vec2 uv)
// where uv is centred on the screen, y points up and spans -0.5..0.5, and x is scaled by
// the aspect ratio. It returns linear light; exposure, grading and film grain happen in post.js.

export const HEADER = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uRes;
uniform float uTime;
uniform float uTension; // 0 calm .. 1 terrified
uniform vec2 uPointer;  // -1..1, already smoothed; use it for slight parallax
uniform vec2 uJitter;   // sub-pixel offset of this frame, for smooth edges
uniform vec3 uFrame;    // framing of the shot: offset and zoom
uniform float uRoll;    // tilt of the camera, in radians
uniform float uFlashAge, uKnockAge; // seconds since the story spoke of it; negative: long ago
out vec4 outColor;

#define PI 3.14159265359
#define TAU 6.28318530718

mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float sat(float x) { return clamp(x, 0.0, 1.0); }

float hash11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash21(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
vec2 hash22(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x),
             mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
}
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash31(i), hash31(i + vec3(1, 0, 0)), f.x),
        mix(hash31(i + vec3(0, 1, 0)), hash31(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash31(i + vec3(0, 0, 1)), hash31(i + vec3(1, 0, 1)), f.x),
        mix(hash31(i + vec3(0, 1, 1)), hash31(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
const mat2 FBM_ROT = mat2(0.8, 0.6, -0.6, 0.8);
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = FBM_ROT * p * 2.03; a *= 0.5; }
  return v;
}
float fbm(vec3 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p.xz = FBM_ROT * p.xz; p *= 2.03; a *= 0.5; }
  return v;
}

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float sdBox(vec3 p, vec3 b) { vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
float sdBox(vec2 p, vec2 b) { vec2 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
float sdCapsule(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - r;
}
float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}

// Camera ray for a pinhole at ro looking at ta. Larger zoom is a longer lens.
vec3 cameraRay(vec2 uv, vec3 ro, vec3 ta, float zoom) {
  vec3 f = normalize(ta - ro), r = normalize(cross(f, vec3(0, 1, 0))), u = cross(r, f);
  return normalize(uv.x * r + uv.y * u + zoom * f);
}

// Twinkling stars for a sky direction or a flat coordinate.
float stars(vec2 p, float density) {
  vec2 g = p * density, id = floor(g);
  vec2 h = hash22(id);
  float d = length(fract(g) - 0.2 - 0.6 * h);
  float bright = pow(hash21(id + 7.3), 14.0) * 3.0;
  return bright * smoothstep(0.09, 0.0, d) * (0.7 + 0.3 * sin(uTime * (1.0 + 3.0 * h.x) + h.y * TAU));
}

// Flickering flame intensity around 1.0; give each light its own seed.
float flicker(float seed) {
  return 0.82 + 0.25 * noise(vec2(uTime * 6.0, seed)) + 0.12 * sin(uTime * 2.3 + seed * 9.0);
}
`;

// Writes linear light in a compressed form that also survives an 8-bit render target;
// post.js turns it back into light, blends the frames and develops the final picture.
export const FOOTER = `
void main() {
  vec2 uv = (gl_FragCoord.xy + uJitter - 0.5 * uRes) / uRes.y;
  // Every chapter is framed by its own shot, held by a hand that is never quite still.
  uv = rot(uRoll) * uv * uFrame.z + uFrame.xy;
  uv += 0.006 * (vec2(noise(vec2(uTime * 0.35, 1.7)), noise(vec2(uTime * 0.31, 6.1))) - 0.5);
  // The image tightens and trembles a little as the tension rises.
  uv *= 1.0 - 0.03 * uTension * (0.5 + 0.5 * sin(uTime * 0.7));
  uv += 0.0012 * uTension * vec2(noise(vec2(uTime * 9.0, 1.0)) - 0.5, noise(vec2(uTime * 9.0, 5.0)) - 0.5);
  vec3 light = scene(uv);
  light = clamp(light, 0.0, 60.0);
  outColor = vec4(sqrt(light / (1.0 + max(light.r, max(light.g, light.b)))), 1.0);
}
`;
