// Small drawing tools shared by the scenes that show one object or one moment.
export const KIT = `
float told(float a, float b) { return smoothstep(a, b, uStory); }
// Fits a subject 2w wide on narrow screens, and comes closer to it on wide ones.
float frame(float w, float near) { return max(near, w * 2.26 * uRes.y / uRes.x); }
bool is(float n) { return abs(uVariant - n) < 0.5; }
void put(inout vec3 c, vec3 ink, float d) { c = mix(c, ink, smoothstep(0.0022, -0.0008, d)); }
float seg(vec2 p, vec2 a, vec2 b, float r) { return sdSegment(p, a, b) - r; }
float box(vec2 p, vec2 b, float r) { return sdBox(p, b - r) - r; }
float glow(vec2 p, float r) { return r * r / (dot(p, p) + r * r); }
vec2 drift(float a) { return a * vec2(sin(uTime * 0.17), cos(uTime * 0.13)) + 1.2 * a * uPointer; }
vec3 timber(vec2 p) { return mix(vec3(0.070, 0.038, 0.020), vec3(0.150, 0.085, 0.045), noise(vec2(p.x * 3.0 + noise(p * 4.0), p.y * 46.0))); }
// Somebody standing: feet at the origin, one unit tall. "bow" leans the head forward.
float person(vec2 p, float bow) {
  float d = length((p - vec2(0.05 * bow, 0.91 - 0.03 * bow)) * vec2(1.12, 0.95)) - 0.078;
  d = min(d, seg(p, vec2(0.02 * bow, 0.80), vec2(0.0, 0.86), 0.030));
  d = smin(d, box(p - vec2(0.0, 0.58), vec2(0.125 + 0.05 * (0.6 - p.y), 0.215), 0.07), 0.03);
  d = min(d, seg(vec2(abs(p.x), p.y), vec2(0.125, 0.72), vec2(0.155, 0.42), 0.034));
  return min(d, seg(vec2(abs(p.x), p.y), vec2(0.058, 0.40), vec2(0.062, 0.02), 0.048));
}
float rainfall(vec2 uv) {
  float r = 0.0; for (int i = 0; i < 3; i++) { float k = float(i), s = 26.0 + 22.0 * k; vec2 q = vec2(uv.x * s + uv.y * 2.2, uv.y * (2.4 + k) + uTime * (3.4 - 0.5 * k)); vec2 id = floor(vec2(q.x, q.y + 9.0 * hash11(floor(q.x) + k * 31.0))); q.y += 9.0 * hash11(floor(q.x) + k * 31.0); r += step(0.72, hash21(id + k * 7.0)) * smoothstep(0.10, 0.0, abs(fract(q.x) - 0.5)) * smoothstep(0.0, 0.5, fract(q.y)) * (0.5 - 0.12 * k); }
  return r;
}
// On, off, on, off, on, off: 1 while the lamp burns. "slow" is the length of one step.
float threeTimes(float t, float slow) { float k = floor(t / slow); return k >= 0.0 && k < 6.0 && mod(k, 2.0) < 0.5 ? 1.0 : 0.0; }
`;
