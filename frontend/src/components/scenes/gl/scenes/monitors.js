// What the machines remember. Variant 0: twelve cameras, one of them covered with tape.
// Variant 1: a recording of the captain's own face, left for the next one.
export default `
float weave(vec2 q) { vec2 f = q * 1150.0; return 0.72 + 0.16 * sin(f.x) * sin(f.y * 0.5) + 0.12 * sin(f.y) + 0.22 * (noise(q * vec2(900.0, 60.0)) + noise(q * vec2(60.0, 900.0)) - 1.0); }
vec3 outside(vec2 q, float id) {
  vec2 s = q * 1.6 + id * 7.0 + vec2(uTime * 0.004, 0.0); vec3 c = vec3(0.004, 0.008, 0.014) + vec3(0.8, 0.95, 1.0) * (1.5 * stars(s, 24.0) + stars(s + 2.0, 50.0));
  float hull = q.y + 0.045 + 0.02 * sin(id * 3.0) + (hash11(id) - 0.5) * q.x; c = mix(c, vec3(0.022, 0.030, 0.036) * (0.6 + 0.8 * step(0.5, noise(q * vec2(60.0, 90.0) + id))), smoothstep(0.003, -0.003, hull));
  return c * (0.8 + 0.2 * sin(q.y * 700.0));
}
float headShape(vec2 q) {
  float d = length((q - vec2(0.0, 0.055)) * vec2(1.22, 0.94)) - 0.115;
  d = smin(d, length((q - vec2(0.0, -0.035)) * vec2(1.35, 1.0)) - 0.075, 0.05);
  d = smin(d, sdBox(q - vec2(0.0, -0.13), vec2(0.036, 0.07)) - 0.012, 0.03);
  return smin(d, length((q - vec2(0.0, -0.36)) * vec2(0.62, 1.0)) - 0.17, 0.05);
}
vec3 recording(vec2 q) {
  float k = rap(), shake = smoothstep(0.62, 0.9, uStory);
  float slip = step(0.93, noise(vec2(floor(q.y * 26.0), uTime * 7.0))) * (0.03 + 0.05 * shake) + 0.012 * shake * sin(uTime * 31.0); q.x += slip * (noise(vec2(uTime * 9.0, 4.0)) - 0.5) * 2.0 + 0.004 * k * sin(uTime * 80.0);
  q = (floor(q * 230.0) + 0.5) / 230.0;
  float sob = 0.006 * sin(uTime * 2.3) * smoothstep(0.3, 0.6, noise(vec2(uTime * 0.5, 1.0))); vec2 f = q - vec2(0.012 * sin(uTime * 0.4), 0.01 + sob); f = rot(0.03 * sin(uTime * 0.3)) * f;
  vec3 c = vec3(0.010, 0.022, 0.026) * (1.0 + 1.5 * smoothstep(0.02, 0.0, abs(abs(q.x) - 0.24))); float d = headShape(f);
  // Hair, then a face lit from one side by a small screen.
  float hair = min(length((f - vec2(0.0, 0.075)) * vec2(1.05, 0.95)) - 0.128, sdBox(f - vec2(-0.105, -0.01), vec2(0.018, 0.09)) - 0.02); c = mix(c, vec3(0.018, 0.020, 0.020), smoothstep(0.006, -0.004, hair));
  float inside = smoothstep(0.004, -0.004, d), side = smoothstep(-0.13, 0.12, f.x + 0.25 * f.y);
  vec3 skin = vec3(0.25, 0.31, 0.30) * (0.05 + 0.9 * side * side * smoothstep(0.0, -0.06, d)) * (0.75 + 0.5 * exp(-pow((f.x - 0.055) * 16.0, 2.0) - pow((f.y - 0.0) * 14.0, 2.0))); if (f.y < -0.17) skin = vec3(0.10, 0.14, 0.16) * (0.2 + side);
  vec2 e = vec2(abs(f.x) - 0.042, f.y - 0.052); float blink = 0.25 + 0.75 * step(0.12, fract(uTime * 0.23));
  skin *= 1.0 - 0.72 * exp(-dot(e * vec2(1.0, 1.7), e * vec2(1.0, 1.7)) * 1300.0); skin = mix(skin, vec3(0.01), smoothstep(0.004, 0.001, abs(e.y + 9.0 * e.x * e.x) - 0.0012 * blink) * step(abs(e.x), 0.022));
  skin *= 1.0 - 0.55 * smoothstep(0.004, 0.0, abs(e.y - 0.030 + 0.25 * e.x) - 0.003) * step(abs(e.x), 0.026);
  skin *= 1.0 - 0.40 * smoothstep(0.012, 0.0, abs(f.x + 0.010) - 0.002) * smoothstep(0.05, 0.0, abs(f.y - 0.005) - 0.018) * step(f.x, 0.004);
  float speak = 0.003 + 0.008 * smoothstep(0.4, 0.8, noise(vec2(uTime * 5.0, 2.0))); skin = mix(skin, vec3(0.03, 0.02, 0.02), smoothstep(0.004, 0.0, abs(f.y + 0.058 - 1.5 * f.x * f.x) - speak) * smoothstep(0.034, 0.024, abs(f.x)));
  for (int i = 0; i < 2; i++) { float s = i == 0 ? -1.0 : 1.0, run = fract(uTime * 0.13 + 0.4 * float(i)); vec2 t = f - vec2(s * 0.046, 0.035); float path = smoothstep(0.0035, 0.0, abs(t.x - 0.004 * sin(t.y * 60.0))) * step(t.y, 0.0) * step(-0.075 * min(1.0, run * 2.0), t.y); skin += vec3(0.5, 0.65, 0.62) * path * 0.45; }
  c = mix(c, skin, inside);
  // Wet hair, stuck to the brow and hanging past the jaw.
  float strands = noise(vec2(f.x * 160.0 + 5.0 * noise(f * 14.0), f.y * 9.0)), brow = f.y - 0.098 + 0.9 * f.x * f.x * 6.0 + 0.035 * noise(vec2(f.x * 40.0, 2.0)) - 0.10 * f.x;
  float locks = max(smoothstep(-0.006, 0.006, brow) * smoothstep(0.004, -0.004, length((f - vec2(0.0, 0.07)) * vec2(1.05, 0.92)) - 0.128), smoothstep(0.006, -0.004, sdBox(vec2(abs(f.x) - 0.098 - 0.014 * sin(f.y * 22.0), f.y + 0.03), vec2(0.014, 0.12)) - 0.012));
  c = mix(c, vec3(0.030, 0.036, 0.036) * (0.3 + 1.5 * strands * side), locks);
  c *= 0.62 + 0.38 * sin(q.y * 1450.0); c += vec3(0.05, 0.08, 0.08) * (noise(q * 400.0 + uTime * 60.0) - 0.45) * (0.5 + 1.4 * shake);
  float bar = fract(q.y * 1.2 + uTime * 0.11); c *= 1.0 + 0.25 * smoothstep(0.06, 0.0, abs(bar - 0.5));
  c += vec3(1.0, 0.06, 0.03) * 1.4 * smoothstep(0.009, 0.006, length(q - vec2(-0.20, 0.175))) * step(0.5, fract(uTime * 0.8));
  return c * 2.6;
}
vec3 scene(vec2 uv) {
  float k = rap(), tape = step(uVariant, 0.5); uv *= fit(0.31); uv.y -= 0.05; vec2 p = uv + 0.01 * vec2(sin(uTime * 0.15), cos(uTime * 0.12)) + 0.012 * uPointer;
  vec3 wall = vec3(0.012, 0.015, 0.018) * (0.7 + 0.6 * fbm(p * 9.0));
  if (tape < 0.5) {
    float d = sdBox(p, vec2(0.27, 0.215)) - 0.025; vec2 q = p * (1.0 + 0.35 * dot(p, p));
    vec3 col = wall * 2.0 + vec3(0.10, 0.17, 0.17) * 0.05 / (0.03 + max(d, 0.0)) * step(0.0, d) * (0.8 + 0.2 * noise(vec2(uTime * 8.0, 1.0)));
    col = mix(col, vec3(0.035, 0.04, 0.042) * (1.0 + 1.6 * smoothstep(-0.01, 0.02, p.y - 0.2)), smoothstep(0.034, 0.030, d) * step(0.0, d));
    if (d < 0.0) { col = recording(q) * smoothstep(0.0, -0.02, d); col += vec3(0.05, 0.06, 0.07) * smoothstep(0.09, 0.0, abs(p.x + p.y * 0.5 - 0.18)) * 0.5; }
    return col;
  }
  // The wall of screens. The reader's eye ends at the twelfth.
  vec2 cell = vec2(0.232, 0.178), focus = vec2(1.0, -1.0) * cell; float close = smoothstep(0.15, 0.8, uStory);
  p = p * mix(1.0, 0.62, close) + focus * mix(0.25, 1.0, close);
  vec2 id = clamp(floor(p / cell + 0.5), vec2(-2.0, -1.0), vec2(1.0, 1.0)), q = p - id * cell; float d = sdBox(q, vec2(0.090, 0.064)) - 0.012, n = (id.x + 2.0) + (1.0 - id.y) * 4.0;
  bool covered = id.x > 0.5 && id.y < -0.5; float on = 0.85 + 0.15 * sin(uTime * 30.0 + n) * step(0.9, hash11(n + floor(uTime)));
  vec3 col = wall; float edge = smoothstep(0.012, 0.008, d) * step(0.0, d); col = mix(col, vec3(0.05, 0.055, 0.06) * (0.6 + 6.0 * sat(q.y)), edge);
  col += (covered ? vec3(0.16, 0.16, 0.15) : vec3(0.05, 0.10, 0.14)) * 0.006 / (0.012 + max(d, 0.0)) * smoothstep(0.022, 0.0, d) * step(0.0, d) * on;
  if (d < 0.0) {
    if (covered) {
      // Cloth tape over the lens: grey light, a weave, and corners smoothed down by a thumb.
      vec2 w = rot(0.05) * q; w += 0.0012 * k * vec2(sin(uTime * 90.0), cos(uTime * 70.0)); float cloth = weave(w), light = 0.55 + 0.45 * fbm(w * 14.0 + 3.0);
      col = vec3(0.23, 0.225, 0.205) * cloth * light * (0.85 + 0.9 * k * exp(-dot(w, w) * 160.0)); col *= 1.0 - 0.45 * smoothstep(0.0035, 0.0, abs(w.y - 0.018)) - 0.2 * smoothstep(0.02, 0.0, abs(w.x + 0.05) - 0.01);
      vec2 thumb = (w - vec2(0.055, 0.035)) * vec2(1.0, 0.75); col *= 1.0 - 0.18 * step(length(thumb), 0.018) * (0.5 + 0.5 * sin(length(thumb - vec2(0, 0.006)) * 2400.0));
    } else col = outside(q, n) * on * 1.6;
    col += vec3(0.02, 0.03, 0.035) * smoothstep(0.03, 0.0, abs(q.x + q.y * 0.6 - 0.05)); col *= smoothstep(0.0, -0.008, d);
  }
  // Under each screen a small light; the twelfth has a speaker that twitches with the knocks.
  vec2 u = q - vec2(0.0, -0.0835); col += (covered ? vec3(1.0, 0.22, 0.08) * (0.5 + 3.0 * k) : vec3(0.1, 0.9, 0.5) * 0.5) * smoothstep(0.0032, 0.0016, length(u - vec2(-0.086, 0.0)));
  if (covered) for (int i = 0; i < 13; i++) { float x = -0.04 + 0.0085 * float(i), a = 0.0012 + 0.0055 * k * (0.4 + noise(vec2(float(i), uTime * 20.0))); col += vec3(1.0, 0.45, 0.15) * 0.9 * smoothstep(0.0011, 0.0, abs(u.x - x) - 0.0014) * step(abs(u.y), a); }
  return col * 1.5;
}
`;
