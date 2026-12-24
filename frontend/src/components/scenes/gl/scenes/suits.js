// The locker of the spacesuits. Five hang stiff with age. The eye travels along them to the
// sixth, whose knees are bent, and then a small screen lights up inside its helmet.
export default `
const float GAP = 0.66;
float limb(vec3 p, vec3 a, vec3 b, float r) { return sdCapsule(p, a, b, r) - 0.0017 * sin(p.y * 120.0); }
float suit(vec3 p, float worn) {
  p.x = abs(p.x); vec3 knee = vec3(0.105, -0.62, -0.02 - 0.13 * worn);
  float d = length((p - vec3(0.0, 0.0, 0.0)) * vec3(1.0, 0.80, 1.25)) - 0.215;                       // chest
  d = smin(d, length((p - vec3(0.0, -0.25, 0.0)) * vec3(1.0, 1.1, 1.15)) - 0.165, 0.07);
  d = smin(d, limb(p, vec3(0.215, 0.09, 0.0), vec3(0.275, -0.17, -0.02), 0.068), 0.03);
  d = smin(d, limb(p, vec3(0.275, -0.17, -0.02), vec3(0.262, -0.40, -0.05), 0.058), 0.02);
  d = min(d, length((p - vec3(0.262, -0.475, -0.06)) * vec3(1.15, 0.85, 1.0)) - 0.056);              // gloves
  d = smin(d, limb(p, vec3(0.095, -0.34, 0.0), knee, 0.082), 0.04);
  d = smin(d, limb(p, knee, vec3(0.105, -0.90, 0.03), 0.072), 0.03);
  d = min(d, sdBox(p - vec3(0.105, -0.985, -0.03), vec3(0.052, 0.04, 0.095)) - 0.022);               // boots
  d = min(d, sdBox(p - vec3(0.0, 0.0, -0.185), vec3(0.085, 0.055, 0.03)) - 0.012);                   // chest box
  d = min(d, max(abs(length(p.xz) - 0.135) - 0.02, abs(p.y - 0.205) - 0.018));                       // collar
  return min(d, length(p - vec3(0.0, 0.345, 0.0)) - 0.165);
}
float cellOf(float x) { return clamp(floor(x / GAP + 0.5), 0.0, 5.0); }
float map(vec3 p) {
  float i = cellOf(p.x), worn = step(4.5, i); vec3 q = p - vec3(i * GAP, 0.0, 0.0);
  q.xy = rot((0.018 + 0.03 * worn) * sin(uTime * 0.7 + i * 1.7) * step(0.01, 1.0)) * (q.xy - vec2(0.0, 0.6)) + vec2(0.0, 0.6);
  float d = suit(q, worn) * 0.85;
  d = min(d, 0.34 - p.z);
  d = min(d, sdBox(vec3(mod(p.x + GAP * 0.5, GAP) - GAP * 0.5, p.y, p.z) - vec3(GAP * 0.5 * sign(mod(p.x + GAP * 0.5, GAP) - GAP * 0.5), 0.0, 0.2), vec3(0.012, 1.4, 0.16)));
  d = min(d, length(vec2(p.y - 0.68, p.z - 0.05)) - 0.016);
  return min(d, p.y + 1.03);
}
vec3 normalAt(vec3 p) { vec2 e = vec2(0.0018, 0); float d = map(p); return normalize(vec3(map(p + e.xyy), map(p + e.yxy), map(p + e.yyx)) - d); }
vec3 scene(vec2 uv) {
  uv.x = -uv.x; float go = smoothstep(0.0, 0.75, uStory), last = 5.0 * GAP;
  vec3 ro = vec3(mix(0.7, last - 0.10, go) + 0.05 * uPointer.x, 0.16 + 0.03 * sin(uTime * 0.4), mix(-2.0, -1.28, go)), ta = vec3(mix(1.5, last, go), mix(-0.12, 0.10, go), 0.0);
  vec3 rd = cameraRay(uv, ro, ta, 1.15);
  float t = 0.3; for (int i = 0; i < 84; i++) { float d = map(ro + rd * t); if (d < 0.001 || t > 7.0) break; t += d * 0.9; }
  vec3 p = ro + rd * t, n = normalAt(p); float id = cellOf(p.x), worn = step(4.5, id); vec3 q = p - vec3(id * GAP, 0.0, 0.0);
  float on = smoothstep(0.62, 0.72, uStory) * (0.85 + 0.15 * step(0.2, noise(vec2(uTime * 14.0, 2.0)))) + 0.7 * step(0.60, uStory) * step(uStory, 0.66) * step(0.5, fract(uTime * 6.0));
  bool back = p.z > 0.30 || abs(q.x) > 0.32 || p.y < -1.02;
  vec3 alb = back ? vec3(0.055, 0.065, 0.075) * (0.6 + 0.8 * fbm(p.xy * 6.0)) : vec3(0.40, 0.39, 0.36) * (0.72 + 0.4 * fbm(q.xy * 9.0 + id));
  if (!back) {
    alb *= mix(vec3(0.75, 0.74, 0.70), vec3(1.0), worn);
    if (abs(q.y - 0.09) < 0.012 && abs(q.x) > 0.19) alb = vec3(0.55, 0.12, 0.05);
    if (worn > 0.5 && q.y < -0.72) alb = mix(alb, vec3(0.50, 0.52, 0.55), 0.7 * smoothstep(-0.72, -0.95, q.y + 0.1 * noise(q.xy * 40.0)));  // silver dust
  }
  vec3 lp = vec3(p.x + 0.35, 1.15, -0.95), l = normalize(lp - p); float ao = sat(map(p + n * 0.09) / 0.09) * sat(map(p + n * 0.03) / 0.03);
  float key = sat(dot(n, l)) * (0.35 + 0.65 * smoothstep(1.6, 0.2, abs(p.x - ro.x - 0.35)));
  vec3 col = alb * (vec3(0.70, 0.86, 1.0) * 1.05 * key + vec3(0.05, 0.075, 0.11) * (0.6 + 0.4 * n.y)) * ao;
  vec3 screen = vec3(0.35, 0.95, 1.0), v = vec3(last, 0.33, -0.23) - p; col += alb * screen * on * 0.10 * sat(dot(n, normalize(v)) + 0.2) / (0.04 + dot(v, v)) * ao;
  // Visors: black glass that mirrors the lamp. The last one wakes.
  vec3 h = q - vec3(0.0, 0.345, 0.0);
  if (!back && length(h) < 0.175) {
    vec2 g = h.xy * vec2(1.0, 1.18); float glass = smoothstep(0.122, 0.116, length(g)) * step(h.z, 0.0);
    vec3 rr = reflect(rd, n); vec3 dark = vec3(0.008, 0.012, 0.018) + vec3(0.7, 0.88, 1.0) * (0.55 * smoothstep(0.90, 0.99, dot(rr, l)) + 0.12 * smoothstep(0.25, 0.0, abs(rr.y - 0.35)));
    vec2 s = (h.xy - vec2(0.0, -0.012)) / vec2(0.074, 0.050); float bx = max(abs(s.x), abs(s.y)), lines = step(0.35, fract(s.y * 3.5)) * step(abs(s.x), 0.4 + 0.5 * hash11(floor(s.y * 3.5) + 3.0)) * step(0.32, noise(vec2(s.x * 11.0, floor(s.y * 3.5) * 3.0)));
    if (worn > 0.5) { dark += screen * on * (0.30 * smoothstep(1.7, 0.6, bx) + step(bx, 1.0) * (0.16 + 1.1 * lines)); vec2 play = s - vec2(0.0, 0.0); }
    col = mix(col * (1.0 + 0.6 * smoothstep(0.012, 0.0, abs(length(g) - 0.128))), dark, glass);
  }
  if (!back && worn > 0.5 && q.z < -0.19 && abs(q.x) < 0.09 && abs(q.y) < 0.06) col += vec3(1.0, 0.25, 0.08) * 1.3 * smoothstep(0.011, 0.007, length(q.xy - vec2(0.05, 0.02))) * step(0.5, fract(uTime * 0.7));
  return col * 1.75 * exp(-0.10 * max(t - 1.2, 0.0));
}
`;
