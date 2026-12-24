// The outer door from the inside. Variant 0: it stays shut, and the ship says why. 1: the
// captain's own voice comes out of the wall as a trace of light. 2: the red crank turns, and
// a line of black opens at the edge of the door, with a frayed yellow rope in it.
export default `
const vec2 DOOR = vec2(0.205, 0.285); const vec2 WHEEL = vec2(0.0, 0.03);
float gapNow() { return step(1.5, uVariant) * 0.115 * smoothstep(0.05, 1.0, uStory); }
float turned() { return step(1.5, uVariant) * uStory * 38.0 + 0.10 * rap() * step(uVariant, 1.5); }
float rim(float d, float w) { return smoothstep(w, 0.0, abs(d)); }
float height(vec2 p) {
  float g = gapNow(), h = 0.14 * fbm(p * 17.0) + 0.05 * noise(p * vec2(12.0, 300.0)); float f = sdBox(p, DOOR) - 0.035;
  h += 1.6 * smoothstep(0.052, 0.044, f) * smoothstep(0.004, 0.010, f);
  if (f > 0.05) { vec2 q = vec2(abs(p.x) - 0.40, mod(p.y, 0.26) - 0.13); h -= 1.2 * rim(q.x, 0.004) + 0.9 * rim(abs(q.y) - 0.13, 0.004); vec2 b = vec2(abs(q.x) - 0.018, mod(p.y, 0.065) - 0.0325); h += 1.1 * sqrt(max(0.0, 1.0 - dot(b, b) / 0.00004)); float pipe = abs(abs(p.x) - 0.52) - 0.0; h += 5.0 * sqrt(max(0.0, 1.0 - pipe * pipe / 0.0006)); return h; }
  vec2 d = p - vec2(g, 0.0); float s = sdBox(d, DOOR) - 0.030; if (s > 0.0) return h;
  h += 0.9; h -= 1.0 * rim(sdBox(vec2(d.x, abs(d.y) - 0.165), vec2(0.155, 0.075)) - 0.012, 0.007); h += 0.5 * smoothstep(0.006, -0.002, sdBox(vec2(d.x, abs(d.y) - 0.165), vec2(0.140, 0.060)) - 0.012);
  vec2 b = vec2(abs(d.x) - 0.208, mod(d.y + 0.03, 0.06) - 0.03); h += 1.2 * sqrt(max(0.0, 1.0 - dot(b, b) / 0.00006));
  vec2 w = rot(turned() * 0.35) * (d - WHEEL); float r = length(w), ring = abs(r - 0.082); h += 4.2 * sqrt(max(0.0, 1.0 - ring * ring / 0.00012)); float a = mod(atan(w.y, w.x), TAU / 5.0) - PI / 5.0; vec2 sp = r * vec2(cos(a), sin(a)); h += 2.8 * sqrt(max(0.0, 1.0 - sp.y * sp.y / 0.00005)) * step(r, 0.082); h += 3.4 * smoothstep(0.022, 0.017, r);
  return h;
}
vec3 scene(vec2 uv) {
  uv *= fit(0.27 + 0.13 * step(1.5, uVariant)); float by = step(1.5, uVariant), voice = step(0.5, uVariant) * step(uVariant, 1.5), k = rap(); vec2 p = uv - vec2(0.0, 0.035) + 0.007 * vec2(sin(uTime * 0.15), cos(uTime * 0.12)) + 0.012 * uPointer + 0.0014 * k * sin(uTime * vec2(78.0, 91.0)); p *= mix(1.10, 0.98, uStory);
  vec2 e = vec2(0.0016, 0.0); float h = height(p); vec3 n = normalize(vec3(-(height(p + e.xy) - h) * 0.6, -(height(p + e.yx) - h) * 0.6, 1.0)); float g = gapNow(), f = sdBox(p, DOOR) - 0.035, s = sdBox(p - vec2(g, 0.0), DOOR) - 0.030, rust = fbm(p * 6.0 + 2.0);
  vec3 alb = mix(vec3(0.11, 0.125, 0.135), vec3(0.065, 0.072, 0.078), rust); bool leaf = f < 0.004 && s < 0.0, hole = f < 0.004 && s >= 0.0;
  if (leaf) alb = mix(vec3(0.17, 0.165, 0.15), vec3(0.10, 0.098, 0.09), rust); if (f > 0.004 && f < 0.048) alb = mix(vec3(0.38, 0.26, 0.03), vec3(0.03), step(0.5, fract((p.x + p.y) * 13.0))) * (0.5 + 0.6 * noise(p * 60.0));
  alb = mix(alb, vec3(0.17, 0.065, 0.025), smoothstep(0.60, 0.78, rust) * 0.55); vec2 w = p - vec2(g, 0.0) - WHEEL; if (leaf && (abs(length(w) - 0.082) < 0.012 || length(w) < 0.021)) alb = vec3(0.34, 0.045, 0.03);
  // One lamp overhead, and the light over the door: red while it is shut.
  float talk = 0.35 + 0.65 * smoothstep(0.35, 0.7, noise(vec2(uTime * 5.0, 3.0))) * smoothstep(0.32, 0.5, noise(vec2(uTime * 0.7, 8.0)));
  vec3 lamp = vec3(-0.20, 0.42, 0.30), l = lamp - vec3(p, 0.0); float r2 = dot(l, l); l /= sqrt(r2); vec3 col = alb * vec3(0.05, 0.065, 0.085); col += vec3(0.75, 0.90, 1.0) * 0.17 / (0.07 + r2) * (alb * sat(dot(n, l)) + 0.09 * pow(sat(dot(n, normalize(l + vec3(0, 0, 1)))), 30.0));
  vec3 sign_ = mix(vec3(1.0, 0.10, 0.05), vec3(1.0, 0.62, 0.12), by * smoothstep(0.2, 0.8, uStory)); float glow = by > 0.5 ? 0.5 + 0.5 * step(0.5, fract(uTime * 1.1)) : 0.55 + 0.35 * sin(uTime * 2.2); vec2 o = p - vec2(0.0, 0.365); l = vec3(-o, 0.09); r2 = dot(l, l); col += alb * sign_ * glow * 0.055 / (0.012 + r2) * sat(dot(n, l / sqrt(r2))); float bulb = sdBox(o, vec2(0.036, 0.0)) - 0.011; col = mix(col, sign_ * (0.5 + 2.6 * glow), smoothstep(0.003, -0.001, bulb)); col += sign_ * glow * 0.0016 / (0.006 + max(bulb, 0.0));
  // The knocking is felt on the steel, thirty centimetres away.
  if (leaf) { vec2 c = p - vec2(g - 0.05, -0.07); float r = length(c), t = uKnockAge >= 0.0 ? uKnockAge : mod(uTime, 9.0) - 1.0; col += vec3(0.7, 0.85, 1.0) * alb * k * 0.9 * exp(-r * r * 90.0) + vec3(0.6, 0.8, 1.0) * 0.05 * k * smoothstep(0.012, 0.0, abs(r - 0.10 * (1.2 - k))); }
  if (voice > 0.5) { // "First order." A trace of light across the door.
    float x = p.x / 0.34, env = exp(-x * x * 2.6), y = 0.0; for (int i = 0; i < 4; i++) { float j = float(i); y += sin(x * (9.0 + 8.0 * j) + uTime * (5.0 + 2.3 * j)) * (noise(vec2(uTime * 3.0 + j * 7.0, j)) - 0.15); } y *= env * talk * 0.050 * (1.0 - smoothstep(0.72, 0.80, uStory)); vec2 v = p - vec2(0.0, -0.135); vec3 warm = vec3(1.0, 0.58, 0.22);
    for (int i = 0; i < 3; i++) { float j = float(i), d = abs(v.y - y * (1.0 - 0.38 * j) * (j == 1.0 ? -1.0 : 1.0)); col += warm * env * (0.9 - 0.25 * j) * (1.3 * smoothstep(0.0035, 0.0, d) + 0.0012 / (d + 0.007)) * (1.0 - smoothstep(0.76, 0.90, uStory)); }
    // A hand, flat upon the steel, once the recording ends.
    vec2 c = rot(-0.12) * (p - vec2(0.115, -0.085 + 0.0)); float hand = length(c * vec2(1.0, 0.92)) - 0.030; for (int i = 0; i < 4; i++) { float j = float(i) - 1.5; hand = smin(hand, sdSegment(c, vec2(j * 0.0155, 0.018), vec2(j * 0.022, 0.072 - 0.006 * j * j)) - 0.0075, 0.006); } hand = smin(hand, sdSegment(c, vec2(-0.022, -0.012), vec2(-0.052, 0.022)) - 0.0085, 0.010); float mist = smoothstep(0.76, 0.92, uStory); col = mix(col, vec3(0.20, 0.25, 0.28) * (0.75 + 0.35 * noise(p * 60.0)), mist * (0.62 * smoothstep(0.003, -0.004, hand) + 0.16 * smoothstep(0.030, 0.0, hand)));
  }
  if (by > 0.5) {
    if (hole) { // Night, thirty centimetres thick.
      col = vec3(0.002, 0.003, 0.006) + vec3(0.8, 0.9, 1.0) * (1.6 * stars(p * 1.2 + 4.0, 30.0) + stars(p * 1.2, 70.0)); float lip = -DOOR.x - 0.03; col += vec3(0.20, 0.28, 0.36) * 0.35 * smoothstep(0.012, 0.0, abs(p.x - lip)); col += vec3(1.0, 0.8, 0.45) * 0.06 * exp(-pow((p.y + 0.04) * 6.0, 2.0)); }
    // The air that is left in the lock streams out through the crack.
    float edge = -DOOR.x - 0.03 + g; float wind = smoothstep(0.16, 0.0, abs(p.x - edge)) * smoothstep(0.02, 0.12, uStory); col += vec3(0.5, 0.65, 0.8) * 0.13 * wind * step(p.x, edge + 0.004) * smoothstep(0.60, 0.85, noise(vec2(p.x * 14.0 + uTime * 5.0, p.y * 70.0))) * smoothstep(0.30, 0.1, abs(p.y));
    float in_ = smoothstep(0.62, 0.95, uStory); vec2 a = vec2(edge - 0.02, -0.055), b = a + vec2(-0.16 * in_, -0.17 * in_ + 0.012 * sin(uTime * 1.4)); float x = sat((p.x - b.x) / (a.x - b.x + 1e-4)), yy = mix(b.y, a.y, 1.0 - pow(1.0 - x, 2.2)), d = abs(p.y - yy) * mix(0.55, 0.9, x); float on = step(b.x, p.x) * step(p.x, a.x + g * 0.6) * step(0.01, in_); float fray = 0.0052 + 0.0025 * noise(p * vec2(300.0, 40.0)) * (1.0 - x); col *= 1.0 - 0.5 * on * smoothstep(0.022, 0.0, abs(p.y - yy + 0.012)); col = mix(col, vec3(0.80, 0.55, 0.06) * (0.45 + 0.6 * step(0.5, fract((p.x * 1.6 + p.y) * 90.0))), on * smoothstep(fray + 0.0012, fray - 0.0012, d));
    // The crank itself, painted red.
    vec2 c = p - vec2(0.335, -0.055); float plate = sdBox(c, vec2(0.045, 0.062)) - 0.008; col = mix(col, vec3(0.045, 0.05, 0.055) * (1.0 + 2.0 * smoothstep(0.004, 0.0, abs(plate))), smoothstep(0.002, -0.001, plate)); float an = -turned(); vec2 arm = 0.072 * vec2(cos(an), sin(an)); float bar = sdSegment(c, vec2(0.0), arm) - 0.0095, grip = length(c - arm) - 0.019, hub = length(c) - 0.018; float cr = min(bar, min(grip, hub)); col *= 1.0 - 0.55 * smoothstep(0.03, 0.0, min(sdSegment(c + vec2(0.0, 0.016), vec2(0.0), arm) - 0.012, length(c - arm + vec2(0.0, 0.016)) - 0.018)) * step(0.0, cr); vec3 paint = vec3(0.62, 0.055, 0.03) * (0.55 + 22.0 * sat(-cr) + 0.35 * noise(c * 60.0)); if (grip < 0.0) paint = vec3(0.10, 0.06, 0.04) * (0.6 + 70.0 * sat(-grip) * sat(0.5 + (c - arm).y * 40.0)); col = mix(col, paint, smoothstep(0.0025, -0.001, cr));
  }
  return col * 1.55;
}
`;
