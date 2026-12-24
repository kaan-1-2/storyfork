// Scratches in the wall beside the bed. The lamp finds them one after another as the reader
// counts. Variant 1: many years later, and the captain cuts a fifteenth.
// Two more variants carry the same warning in Turkish.
export default `
float groove(vec2 p, vec2 a, vec2 b) {
  return smoothstep(0.0052, 0.0, sdSegment(p, a, b));
}
vec2 top(float i, float n) { return vec2((i - 0.5 * (n - 1.0)) * 0.036 + 0.004 * (hash11(i + 2.0) - 0.5), 0.045 + 0.012 * hash11(i + 5.0)); }
vec2 foot(float i, float n) { return vec2((i - 0.5 * (n - 1.0)) * 0.036 + 0.007 * (hash11(i + 8.0) - 0.5), -0.075 - 0.012 * hash11(i + 11.0)); }
// Capital letters scratched with a few straight strokes on a grid of three by three points:
// 9 8 7 / 6 5 4 / 3 2 1. Each stroke is two digits.
const int DD = 0, OO = 1, NN = 2, TT = 3, PP = 4, EE = 5, HH = 6, UU = 7, RR = 8, II = 9, SS = 10, KK = 11, AA = 12, YY = 13, CC = 14, MM = 15, GAP = 16;
const int STROKES[68] = int[68](939884, 4223, 0, 0, 979371, 31, 0, 0, 939171, 0, 0, 0, 9782, 0, 0, 0, 939774, 46, 0, 0, 939764, 31, 0, 0, 936471, 0, 0, 0, 933171, 0, 0, 0, 939774, 4651, 0, 0, 82, 0, 0, 0, 799664, 4131, 0, 0, 937661, 0, 0, 0, 388164, 0, 0, 0, 957552, 0, 0, 0, 799331, 0, 0, 0, 399557, 71, 0, 0, 0, 0, 0, 0);
const int ENGLISH[24] = int[24](DD, OO, GAP, NN, OO, TT, GAP, OO, PP, EE, NN, GAP, TT, HH, EE, GAP, OO, UU, TT, EE, RR, GAP, GAP, GAP);
const int DOOR_[4] = int[4](DD, OO, OO, RR);
const int TURKISH[15] = int[15](DD, II, SS, GAP, KK, AA, PP, II, YY, II, GAP, AA, CC, MM, AA);
vec2 point(int n) { return vec2(float(2 - (n - 1) % 3) - 1.0, float((n - 1) / 3) - 1.0) * vec2(0.42, 1.0); }
float letter(vec2 p, int code, float seed) {
  float s = 0.0; vec2 q = p / 0.0275; q += 0.14 * (vec2(noise(p * 70.0 + seed), noise(p * 70.0 + seed + 5.0)) - 0.5); q.x -= 0.10 * (hash11(seed) - 0.5) * q.y;
  for (int k = 0; k < 2; k++) { int left = STROKES[code * 4 + k]; for (int i = 0; i < 3; i++) { int two = left % 100; left /= 100; if (two < 10) continue; if (two / 10 == two % 10) continue; vec2 a = point(two / 10), b = point(two % 10); s = max(s, smoothstep(0.17, 0.03, sdSegment(q, a, b))); } }
  if (code == DD) s = max(s, smoothstep(0.17, 0.03, sdSegment(q, vec2(-0.42, -1.0), vec2(-0.86, -1.24)))); // the hook her teacher never cured
  if (code == SS || code == CC) s = max(s, smoothstep(0.17, 0.03, sdSegment(q, vec2(0.02, -1.0), vec2(-0.10, -1.42))));
  return s;
}
float warning(vec2 p) {
  bool turkish = uVariant > 1.5; int n = turkish ? 15 : 22; vec2 q = p - vec2(0.0, 0.180); float step_ = 0.033, s = 0.0;
  if (!turkish) { // two lines
    if (q.y > -0.004) { q.y -= 0.036; n = 11; } else { q.y += 0.040; n = 14; }
  }
  if (abs(q.y) > 0.045) return 0.0; float x = q.x / step_ + 0.5 * float(n); int i = int(floor(x)); if (i < 0 || i >= n) return 0.0;
  int code = turkish ? TURKISH[i] : n == 11 ? ENGLISH[i] : i < 10 ? ENGLISH[i + 12] : DOOR_[i - 10]; if (!turkish && n == 14 && i == 9) code = GAP;
  if (code == GAP) return 0.0; return letter(vec2((fract(x) - 0.5) * step_, q.y + 0.004 * (hash11(float(i) + 3.0) - 0.5)), code, float(i));
}
float height(vec2 p) {
  float n = 14.0 + mod(uVariant, 2.0), h = 0.0;
  // One tremble of the hand for all the lines; the wall away from them stays cheap.
  vec2 g = p + 0.0022 * (vec2(noise(p * 90.0), noise(p * 90.0 + 9.0)) - 0.5);
  if (abs(p.y + 0.015) < 0.085) {
  float i0 = clamp(floor(p.x / 0.036 + 0.5 * n), 0.0, n - 1.0);
  for (float k = -1.0; k < 1.5; k++) {
    float i = i0 + k; if (i < 0.0 || i > n - 1.0) continue;
    vec2 a = top(i, n), b = foot(i, n);
    if (i > 13.5) b = mix(a, b, smoothstep(0.35, 0.85, uStory));
    h -= groove(g, a, b) * (i > 13.5 ? step(0.34, uStory) : 1.0);
  }
  }
  h -= warning(p);
  h = max(h, -1.0);
  // Old paint, rivets and a seam.
  h += 0.10 * noise(p * vec2(9.0, 260.0)) + 0.10 * noise(p * 26.0) + 0.05 * noise(p.yx * 55.0);
  vec2 r = vec2(mod(p.x + 0.05, 0.22) - 0.11, abs(p.y - 0.02) - 0.29);
  h += 2.0 * sqrt(max(0.0, 1.0 - dot(r, r) / 0.00016)) * step(dot(r, r), 0.00016);
  h -= 1.5 * smoothstep(0.006, 0.002, abs(abs(p.y - 0.02) - 0.335));
  return h;
}
vec3 scene(vec2 uv) {
  float later = step(0.5, mod(uVariant, 2.0));
  uv *= fit(0.36); vec2 p = (uv - vec2(0.0, 0.05)) * 0.86 + 0.012 * vec2(sin(uTime * 0.17), cos(uTime * 0.13));
  vec2 e = vec2(0.0012, 0.0);
  float h = height(p); vec3 n = normalize(vec3(-(height(p + e.xy) - h) * 0.75, -(height(p + e.yx) - h) * 0.75, 1.0));
  float n14 = 14.0 + mod(uVariant, 2.0), at = later > 0.5 ? mix(0.05, 0.26, smoothstep(0.1, 0.5, uStory)) : mix(-0.30, 0.27, uStory);
  vec3 lamp = vec3(at + 0.012 * sin(uTime * 1.3) + 0.03 * uPointer.x, 0.13 + 0.01 * sin(uTime * 1.7) + 0.03 * uPointer.y, 0.15);
  vec3 l = lamp - vec3(p, 0.0); float r2 = dot(l, l); l /= sqrt(r2);
  float rust = fbm(p * 5.0 + 3.0), cut = smoothstep(-0.35, -0.9, h);
  vec3 alb = mix(vec3(0.115, 0.145, 0.155), vec3(0.085, 0.10, 0.11), rust);
  alb = mix(alb, vec3(0.16, 0.07, 0.03), smoothstep(0.58, 0.75, rust) * 0.6);
  alb = mix(alb, vec3(0.52, 0.54, 0.55), cut);
  vec3 warm = mix(vec3(1.0, 0.70, 0.40), vec3(0.95, 0.90, 0.80), later);
  float fall = 0.045 / (0.012 + r2) * smoothstep(0.55, 0.0, length(p - lamp.xy));
  vec3 v = vec3(0, 0, 1), hv = normalize(l + v);
  vec3 col = alb * vec3(0.09, 0.13, 0.19) * (0.6 + 0.4 * n.y);
  col += warm * fall * (alb * sat(dot(n, l)) + (0.06 + 0.8 * cut) * pow(sat(dot(n, hv)), 40.0) * 0.6);
  // The mark that the finger has just reached lights up.
  if (later < 0.5) {
    float i = floor(uStory * 14.0 - 0.01); vec2 a = top(i, 14.0), b = foot(i, 14.0);
    col += warm * 0.40 * smoothstep(0.0055, 0.0, sdSegment(p, a, b)) * (0.6 + 0.4 * sin(uTime * 3.0));
  } else {
    vec2 a = top(14.0, n14), b = mix(a, foot(14.0, n14), smoothstep(0.35, 0.85, uStory)); float busy = smoothstep(0.33, 0.38, uStory) * (1.0 - smoothstep(0.82, 0.88, uStory));
    for (int i = 0; i < 12; i++) { // filings
      float k = float(i), life = fract(uTime * 0.9 + hash11(k)); vec2 c = b + vec2((hash11(k + 3.0) - 0.5) * 0.10 * life, 0.02 * life - 0.16 * life * life);
      col += vec3(1.0, 0.75, 0.4) * busy * (1.0 - life) * 2.2 * smoothstep(0.0024, 0.0, length(p - c));
    }
    // A laurel as tall as a door throws its shadow over the wall.
    float leaves = 0.0; if (p.x < -0.12) for (int i = 0; i < 13; i++) { float k = float(i); vec2 c = p - vec2(-0.34 + 0.12 * hash11(k + 1.0) + 0.016 * sin(uTime * 0.5 + k), -0.38 + 0.062 * k); c = rot(0.9 * (hash11(k + 4.0) - 0.5) + (mod(k, 2.0) - 0.5) * 1.5) * c; leaves = max(leaves, smoothstep(0.012, -0.008, length(c * vec2(1.0, 2.7)) - 0.062)); }
    col *= 1.0 - 0.72 * leaves;
  }
  // Dust drifts through the lamplight.
  for (int i = 0; i < 18; i++) { float k = float(i); vec2 c = vec2((hash11(k) - 0.5) * 1.4 + 0.03 * sin(uTime * 0.3 + k), fract(hash11(k + 7.0) + uTime * 0.012 * (0.5 + hash11(k + 2.0))) - 0.5); col += warm * 0.5 * exp(-dot(c - lamp.xy, c - lamp.xy) * 22.0) * smoothstep(0.0032, 0.0, length(uv - c)); }
  return col * 1.5;
}
`;
