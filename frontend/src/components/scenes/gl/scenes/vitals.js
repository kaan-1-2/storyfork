// The heart behind the door, and the hours it has left: the air runs out as the text goes on.
// Variant 1: the same heart, brought in from the cold. Slower, warmer, missing a beat.
export default `
float beat(float t, float tired) { float f = fract(t), skip = step(0.80, hash11(floor(t) + 2.0)) * tired, s = 0.10 * exp(-pow((f - 0.18) * 26.0, 2.0)) - 0.16 * exp(-pow((f - 0.30) * 70.0, 2.0)) + 1.0 * exp(-pow((f - 0.335) * 62.0, 2.0)) - 0.30 * exp(-pow((f - 0.372) * 62.0, 2.0)) + 0.22 * exp(-pow((f - 0.58) * 15.0, 2.0)); return s * (1.0 - 0.85 * skip); }
vec3 scene(vec2 uv) {
  float safe = step(0.5, uVariant); uv *= fit(0.36); vec2 p = uv - vec2(0.0, 0.025) + 0.012 * uPointer; vec3 hue = mix(vec3(0.30, 0.85, 1.0), vec3(1.0, 0.62, 0.30), safe), red = vec3(1.0, 0.20, 0.10);
  float rate = mix(1.05 - 0.35 * uStory, 0.72, safe), now = uTime * rate, f = fract(now), pulse = exp(-pow((f - 0.36) * 9.0, 2.0)) * (1.0 - 0.85 * step(0.80, hash11(floor(now) + 2.0)) * safe);
  // Dark glass with a faint grid.
  vec3 col = vec3(0.006, 0.010, 0.014) * (1.0 + fbm(uv * 4.0)); vec2 g = abs(fract(p * 22.0) - 0.5); col += hue * 0.012 * smoothstep(0.47, 0.5, max(g.x, g.y)); g = abs(fract(p * 4.4) - 0.5); col += hue * 0.018 * smoothstep(0.49, 0.5, max(g.x, g.y));
  // The trace is written by a bright point; what is older fades.
  float span = 2.7, w = 0.44, head = fract(uTime * rate / span) * 2.0 * w - w, x = p.x, age = x <= head ? head - x : head - x + 2.0 * w, y = 0.0, sl = 0.0; float tt = now - age / (2.0 * w) * span; y = beat(tt, safe) * 0.115; sl = (beat(tt + 0.004, safe) * 0.115 - y) / (0.004 / span * 2.0 * w); float d = abs(p.y - 0.085 - y) / sqrt(1.0 + sl * sl), fade = pow(1.0 - age / (2.0 * w), 1.4) * step(abs(x), w);
  col += hue * fade * (1.9 * smoothstep(0.0030, 0.0008, d) + 0.0022 / (abs(p.y - 0.085 - y) / (1.0 + 0.10 * abs(sl)) + 0.008) * exp(-abs(sl) * 0.35)); vec2 hp = p - vec2(head, 0.085 + beat(now, safe) * 0.115); col += (hue + 0.4) * 0.00013 / (dot(hp, hp) + 0.00005);
  if (safe < 0.5) {
    // The air: five hours as five cells, and the time as a ring that closes.
    float left = 5.0 * (1.0 - 0.82 * smoothstep(0.0, 1.0, uStory)) - 0.10 * sin(uTime * 0.7) * 0.2; vec2 q = p - vec2(-0.06, -0.095); float i = floor((q.x + 0.25) / 0.10), c = q.x + 0.25 - i * 0.10 - 0.05; if (i >= 0.0 && i < 5.0) { float b = sdBox(vec2(c, q.y), vec2(0.040, 0.020)), full = sat(left - i); vec3 tint = mix(red, hue, smoothstep(1.0, 2.5, left)); col += tint * 0.8 * smoothstep(0.0022, 0.0006, abs(b)); col += tint * (0.40 + 0.35 * pulse) * step(b, -0.004) * step((c + 0.036) / 0.072, full) * (0.7 + 0.3 * sin(q.x * 900.0)); }
    vec2 r = p - vec2(0.285, -0.095); float a = atan(r.x, r.y) / TAU; a = a < 0.0 ? a + 1.0 : a; float ring = abs(length(r) - 0.047); vec3 tint = mix(red, hue, smoothstep(1.0, 2.5, left)); col += tint * smoothstep(0.0055, 0.0035, ring) * (0.10 + 0.9 * step(a, left / 5.0)); float hand = left / 5.0 * TAU; vec2 hd = vec2(sin(hand), cos(hand)); col += tint * smoothstep(0.0028, 0.0012, sdSegment(r, vec2(0.0), hd * 0.034));
    // The little ship against the hull, breathing out its last warmth.
    vec2 s = p - vec2(0.0, 0.285); s.x += 0.003 * sin(uTime * 0.4); float hull = s.y - 0.032 - 0.03 * s.x; col = mix(col, vec3(0.03, 0.04, 0.05) * (0.7 + 0.6 * step(0.5, noise(s * vec2(40.0, 60.0)))), smoothstep(-0.002, 0.002, hull)); vec2 o = s - vec2(0.0, -0.012); float ship = min(length(vec2(max(abs(o.x) - 0.035, 0.0), o.y * 1.1)) - 0.022, sdBox(o - vec2(-0.052, 0.0), vec2(0.012, 0.027))); ship = min(ship, sdBox(o - vec2(0.0, 0.03), vec2(0.006, 0.014))); col = mix(col, vec3(0.55, 0.40, 0.08) * (0.55 + 14.0 * sat(o.y + 0.01)), smoothstep(0.002, -0.001, ship)); col += vec3(1.0, 0.7, 0.35) * (0.4 + 1.2 * pulse) * (0.0003 / (dot(o - vec2(0.024, 0.0), o - vec2(0.024, 0.0)) + 0.00015)) * (1.0 - 0.6 * uStory);
    float ice = rime(uv * 4.5) * smoothstep(0.28, 0.72, length(uv * vec2(0.62, 1.0)) + 0.28 * uStory); col = mix(col, vec3(0.20, 0.32, 0.42), ice * 0.42);
  } else {
    // Rows of blue beds stretch away beneath it: two thousand people, and one bed that is yours.
    for (int r = 0; r < 5; r++) { float z = 1.0 + float(r) * 0.55, y0 = 0.02 - 0.20 / z, sc = 0.105 / z; if (r > 4) break; vec2 q = vec2(p.x / sc + 0.5, (p.y - y0) / sc); float i = floor(q.x), own = step(abs(i), 0.1) * step(float(r), 0.5); vec2 c = vec2(fract(q.x) - 0.5, q.y); float b = length(vec2(max(abs(c.x) - 0.18, 0.0), c.y * 1.4)) - 0.17; vec3 tint = mix(vec3(0.16, 0.45, 1.0), vec3(1.0, 0.55, 0.2), own * smoothstep(0.35, 0.7, uStory)); float br = 0.55 + 0.45 * sin(uTime * 0.6 + hash21(vec2(i, float(r))) * TAU); col += tint / z * (0.5 * smoothstep(0.035, 0.0, abs(b)) + 0.22 * step(b, 0.0) * br) * smoothstep(0.75, 0.2, abs(p.x)); }
    col += hue * 0.012 * (0.7 + pulse) / (0.10 + dot(p - vec2(0.0, 0.10), p - vec2(0.0, 0.10)));
  }
  float n = pulse * 0.10; col += hue * n * exp(-dot(p, p) * 7.0) * 0.5; return col * (0.92 + 0.08 * sin(gl_FragCoord.y * 2.2)) * 1.35;
}
`;
