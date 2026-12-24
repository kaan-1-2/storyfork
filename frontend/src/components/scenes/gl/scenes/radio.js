// A dead receiver, wired together again. The needle creeps along the dial with the story,
// and the green trace shows what comes out of the hiss: breathing, a tune, and then a knock.
export default `
float knob(vec2 p, float r, float a, out float shade) { float d = length(p) - r - 0.0022 * cos(atan(p.y, p.x) * 24.0); vec2 q = rot(a) * p; shade = 0.35 + 0.9 * sat(0.5 + 0.7 * dot(normalize(p + 1e-4), vec2(-0.5, 0.8))) * smoothstep(r * 0.5, r, length(p)) + 2.4 * smoothstep(0.003, 0.0, abs(q.x)) * step(r * 0.3, q.y); return d; }
float signal(float x) {
  float hiss = (noise(vec2(x * 160.0, uTime * 24.0)) - 0.5) * mix(1.0, 0.16, smoothstep(0.1, 0.45, uStory)), breath = pow(0.5 + 0.5 * sin(uTime * 1.5), 2.0);
  float air = (noise(vec2(x * 70.0 - uTime * 6.0, 4.0)) - 0.5) * 1.5 * breath * smoothstep(0.08, 0.25, uStory) * (1.0 - smoothstep(0.45, 0.6, uStory));
  float note = 16.0 + 7.0 * floor(4.0 * noise(vec2(floor(uTime * 1.3), 7.0))), hum = 0.55 * sin(x * note + uTime * 9.0) * sin(x * 7.0 + uTime) * smoothstep(0.45, 0.6, uStory) * (1.0 - smoothstep(0.82, 0.88, uStory));
  float k = rap() * smoothstep(0.80, 0.9, uStory); return (hiss * 0.5 + air + hum + k * 1.5 * sin(x * 120.0) * exp(-abs(x) * 7.0)) * exp(-x * x * 9.0);
}
vec3 scene(vec2 uv) {
  uv *= fit(0.33); vec2 p = uv - vec2(0.0, 0.055) + 0.008 * vec2(sin(uTime * 0.16), cos(uTime * 0.13)) + 0.010 * uPointer; p += 0.0022 * rap() * smoothstep(0.8, 0.9, uStory) * sin(uTime * vec2(80.0, 91.0));
  float loud = sat(abs(signal(0.02)) * 1.2 + 0.3), hum = 0.80 + 0.2 * sin(uTime * 1.5) + 0.1 * noise(vec2(uTime * 13.0, 1.0));
  vec3 amber = vec3(1.0, 0.56, 0.18), green = vec3(0.25, 1.0, 0.55);
  // The bench, and light from the dial on it.
  vec3 col = vec3(0.045, 0.034, 0.026) * (0.5 + 0.8 * fbm(p * vec2(3.0, 24.0))); col += amber * 0.018 / (0.05 + dot(p - vec2(0.0, 0.10), p - vec2(0.0, 0.10)));
  float box = sdBox(p, vec2(0.335, 0.235)) - 0.02; col *= 1.0 - 0.75 * smoothstep(0.07, 0.0, sdBox(p + vec2(-0.01, 0.03), vec2(0.335, 0.235)) - 0.02);
  if (box < 0.0) {
    float brushed = noise(vec2(p.x * 14.0, p.y * 420.0)); col = vec3(0.085, 0.092, 0.088) * (0.75 + 0.3 * brushed + 0.35 * fbm(p * 8.0)) * (0.55 + 0.9 * smoothstep(-0.30, 0.35, p.y - 0.25 * p.x));
    col += vec3(0.25) * smoothstep(0.005, 0.0, abs(box + 0.003)) * step(0.0, p.y); col = mix(col, vec3(0.15, 0.06, 0.03), 0.6 * smoothstep(0.62, 0.8, fbm(p * 11.0 + 5.0)));
    vec2 s = abs(p) - vec2(0.322, 0.222); col = mix(col, vec3(0.16) * (0.5 + step(0.0015, abs(s.x + s.y))), smoothstep(0.010, 0.008, length(s)));
    // Dial.
    vec2 d = p - vec2(-0.06, 0.045); float win = sdBox(d - vec2(0.0, 0.075), vec2(0.215, 0.082)) - 0.012; col *= 1.0 - 0.5 * smoothstep(0.012, 0.0, win) * step(0.0, win);
    if (win < 0.0) {
      float r = length(d - vec2(0.0, -0.10)), a = atan(d.x, d.y + 0.10); vec3 face = amber * (0.20 + 0.16 * hum + 0.10 * loud) * (1.0 - 1.6 * abs(d.x)) * (0.8 + 0.3 * fbm(d * 30.0));
      float ticks = smoothstep(0.0016, 0.0004, abs(mod(a + 0.02, 0.04) - 0.02) * r) * step(0.215, r) * step(r, 0.230) + smoothstep(0.002, 0.0008, abs(mod(a + 0.1, 0.2) - 0.1) * r) * step(0.205, r) * step(r, 0.238) + smoothstep(0.0018, 0.0006, abs(r - 0.200));
      float numbers = step(0.246, r) * step(r, 0.258) * step(abs(mod(a + 0.1, 0.2) - 0.1), 0.028) * step(0.42, noise(vec2(a * 150.0, r * 260.0)));
      face *= 1.0 - 0.9 * sat((ticks + numbers) * step(abs(a), 0.95));
      float at = mix(-0.72, 0.24, smoothstep(0.0, 0.5, uStory)) + 0.012 * (noise(vec2(uTime * 5.0, 9.0)) - 0.5) + 0.02 * sin(uTime * 0.6) * (1.0 - smoothstep(0.3, 0.5, uStory)); vec2 nd = vec2(sin(at), cos(at));
      face = mix(face, vec3(0.75, 0.03, 0.01), smoothstep(0.0028, 0.0012, sdSegment(d - vec2(0.0, -0.10), nd * 0.05, nd * 0.262))); col = face * smoothstep(0.0, -0.012, win) + vec3(0.06) * smoothstep(0.05, 0.0, abs(d.x + d.y * 0.5 - 0.1));
    }
    // The trace.
    vec2 g = p - vec2(-0.06, -0.122); float scr = sdBox(g, vec2(0.215, 0.062)) - 0.012;
    if (scr < 0.0) {
      col = vec3(0.004, 0.016, 0.010); vec2 grid = abs(fract(g * 40.0) - 0.5); col += green * 0.018 * smoothstep(0.46, 0.5, max(grid.x, grid.y));
      float y = signal(g.x * 2.2) * 0.055, slope = abs(signal((g.x + 0.0015) * 2.2) * 0.055 - y) / 0.0015, dist = abs(g.y - y) / sqrt(1.0 + slope * slope); col += green * (1.3 * smoothstep(0.0026, 0.0, dist) + 0.0012 / (dist + 0.006)); col *= smoothstep(0.0, -0.01, scr);
    } else col += green * 0.0012 / (0.012 + scr) * step(scr, 0.08);
    // Knobs; the large one turns the needle.
    float sh, k = knob(p - vec2(0.255, 0.125), 0.052, -smoothstep(0.0, 0.5, uStory) * 5.0, sh); col = mix(col * (1.0 - 0.5 * smoothstep(0.03, 0.0, k)), vec3(0.055, 0.05, 0.048) * sh, smoothstep(0.002, -0.001, k));
    k = knob(p - vec2(0.225, 0.020), 0.024, 0.6, sh); col = mix(col, vec3(0.055, 0.05, 0.048) * sh, smoothstep(0.002, -0.001, k)); k = knob(p - vec2(0.290, 0.020), 0.024, -0.9, sh); col = mix(col, vec3(0.055, 0.05, 0.048) * sh, smoothstep(0.002, -0.001, k));
    // Two valves behind a grille.
    vec2 v = vec2(abs(p.x - 0.257) - 0.032, p.y + 0.120); float glass = length(vec2(v.x, max(abs(v.y) - 0.035, 0.0))) - 0.023; col = mix(col, vec3(0.015, 0.012, 0.012), smoothstep(0.006, 0.0, sdBox(p - vec2(0.257, -0.120), vec2(0.068, 0.068))));
    col += amber * step(glass, 0.0) * (0.05 + 1.6 * (0.6 + 0.6 * loud) * smoothstep(0.0075, 0.0, abs(v.x) + 0.002 * sin(v.y * 600.0)) * step(abs(v.y), 0.028)) + vec3(0.5) * 0.25 * smoothstep(0.003, 0.0, abs(glass + 0.004)) + amber * 0.0012 * hum / (0.004 + dot(v, v)) * step(sdBox(p - vec2(0.257, -0.120), vec2(0.068, 0.068)), 0.0);
  }
  // The mended wires: two copper lines that spark now and then.
  for (int i = 0; i < 2; i++) { float j = float(i), x = p.x, y = 0.262 + 0.055 * sin(x * 7.0 + j * 1.3) + 0.018 * j; float w = abs(p.y - y) / 1.1; col = mix(col, mix(vec3(0.30, 0.05, 0.03), vec3(0.05, 0.10, 0.25), j) * (0.5 + 0.9 * smoothstep(0.006, 0.0, abs(p.y - y - 0.002))), smoothstep(0.0062, 0.0048, w)); vec2 joint = vec2(-0.12, 0.262 + 0.055 * sin(-0.84 + j * 1.3) + 0.018 * j); col = mix(col, vec3(0.55, 0.28, 0.12), smoothstep(0.0055, 0.004, w) * step(abs(x - joint.x), 0.02)); float sp = step(0.93, noise(vec2(uTime * 6.0, j + 2.0))); col += vec3(0.6, 0.8, 1.0) * sp * 0.0004 / (dot(p - joint, p - joint) + 0.0002); }
  return col * 1.35;
}
`;
