// A child's drawing that has gone soft along the folds. It draws itself again as it is
// remembered: the blue ship first, and then the small yellow one. Variant 1: the sum on the
// back of an envelope, in which a fast ship catches up with a slow one.
export default `
float wax(vec2 p) { return smoothstep(0.24, 0.62, 0.55 * noise(p * 330.0) + 0.45 * noise(p * vec2(150.0, 190.0)) + 0.10); }
float line(vec2 p, vec2 a, vec2 b, float w, float told) { if (told <= 0.0) return 0.0; p += 0.0035 * (vec2(noise(p * 28.0), noise(p * 28.0 + 7.0)) - 0.5); return smoothstep(w, w * 0.55, sdSegment(p, a, mix(a, b, sat(told)))); }
float loop(vec2 p, vec2 r, float w, float told) { if (told <= 0.0) return 0.0; p += 0.006 * (vec2(noise(p * 16.0), noise(p * 16.0 + 7.0)) - 0.5); float a = atan(p.x, p.y) / TAU; a = a < 0.0 ? a + 1.0 : a; return smoothstep(w, w * 0.55, abs(length(p / r) - 1.0) * min(r.x, r.y)) * step(a, told); }
float scribble(vec2 p, float inside, float told) { vec2 q = rot(0.75) * p; float s = abs(fract(q.y * 62.0 + 0.9 * noise(q * vec2(18.0, 40.0))) - 0.5); return smoothstep(0.44, 0.30, s) * smoothstep(0.003, -0.003, inside) * step(q.x * 1.6 + 0.5 + 0.1 * noise(q * 30.0), told * 1.3); }
float digit(vec2 p, float n) { // written on a seven stroke frame
  float d = 9.0; int m = n < 0.5 ? 119 : n < 1.5 ? 36 : n < 2.5 ? 93 : n < 3.5 ? 109 : n < 4.5 ? 46 : n < 5.5 ? 107 : n < 6.5 ? 123 : n < 7.5 ? 37 : n < 8.5 ? 127 : 111; p.x -= p.y * 0.18; vec2 a = vec2(-0.5, 1.0), b = vec2(0.5, 1.0), c = vec2(-0.5, 0.0), e = vec2(0.5, 0.0), f = vec2(-0.5, -1.0), g = vec2(0.5, -1.0);
  if ((m & 1) > 0) d = min(d, sdSegment(p, a, b)); if ((m & 2) > 0) d = min(d, sdSegment(p, a, c)); if ((m & 4) > 0) d = min(d, sdSegment(p, b, e)); if ((m & 8) > 0) d = min(d, sdSegment(p, c, e)); if ((m & 16) > 0) d = min(d, sdSegment(p, c, f)); if ((m & 32) > 0) d = min(d, sdSegment(p, e, g)); if ((m & 64) > 0) d = min(d, sdSegment(p, f, g)); return smoothstep(0.17, 0.08, d); }
float number(vec2 p, float n, float s) { p /= s; float r = 0.0; if (n > 9.5) { r = digit(p + vec2(0.85, 0.0), floor(n / 10.0)); p.x -= 0.85; } return max(r, digit(p, mod(n, 10.0))); }
void lay(inout vec3 c, vec3 ink, float k, float grain) { c = mix(c, c * ink * 1.25, sat(k) * grain); }
// A rocket the way a child of six draws one: a box, a pointed nose, two fins and a fire.
void rocket(inout vec3 c, vec2 a, vec3 ink, float t, float g, float w) {
  vec2 A = vec2(-0.135, 0.062), B = vec2(0.090, 0.064), N = vec2(0.185, 0.002), C = vec2(0.090, -0.060), D = vec2(-0.137, -0.062);
  float k = t * 8.0; lay(c, ink, max(max(line(a, A, B, w, k), line(a, B, N, w, k - 1.0)), max(line(a, N, C, w, k - 1.7), max(line(a, C, D, w, k - 2.4), line(a, D, A, w, k - 3.3)))), g);
  lay(c, ink, max(max(line(a, vec2(-0.075, 0.064), vec2(-0.165, 0.118), w, k - 3.8), line(a, vec2(-0.165, 0.118), vec2(-0.135, 0.055), w, k - 4.3)), max(line(a, vec2(-0.075, -0.062), vec2(-0.165, -0.116), w, k - 4.6), line(a, vec2(-0.165, -0.116), vec2(-0.135, -0.055), w, k - 5.1))), g);
  float nose = (a.x - 0.090) * 0.66 + abs(a.y - 0.002) - 0.062, body = max(max(abs(a.y) - 0.062, -a.x - 0.135), a.x > 0.090 ? nose : -1.0);
  lay(c, ink, scribble(a, max(body, 0.052 - length(a - vec2(0.040, 0.004))), t * 1.7 - 0.55), g * 0.8);
  for (int i = 0; i < 4; i++) { float j = float(i), y = 0.036 - 0.024 * j; lay(c, mix(vec3(0.95, 0.30, 0.05), vec3(1.0, 0.65, 0.05), mod(j, 2.0)), line(a, vec2(-0.148, y), vec2(-0.195 - 0.030 * hash11(j) - 0.010 * sin(uTime * 7.0 + j * 2.0), y * 1.5), w * 1.1, k - 6.0 - 0.3 * j), g); }
}
vec3 scene(vec2 uv) {
  float sum = step(0.5, uVariant); uv *= fit(0.35); vec2 q = uv - vec2(0.0, 0.055) + 0.008 * vec2(sin(uTime * 0.14), cos(uTime * 0.17)) + 0.010 * uPointer; vec2 p = rot(0.05 - 0.09 * sum + 0.008 * sin(uTime * 0.3)) * q;
  vec3 col = vec3(0.040, 0.030, 0.025) * (0.5 + 0.8 * fbm(q * vec2(3.0, 22.0))); vec2 B = vec2(0.36, 0.25); float edge = sdBox(p, B) + 0.004 * noise(p * 50.0); col *= 1.0 - 0.75 * smoothstep(0.06, 0.0, sdBox(p + vec2(-0.012, 0.022), B)); float s = uStory, g = wax(p);
  if (edge < 0.0) {
    float fx = abs(p.x + 0.01), fy = abs(p.y - 0.01), fold = smoothstep(0.010, 0.0, min(fx, fy)); vec3 c = mix(vec3(0.66, 0.59, 0.46), vec3(0.60, 0.58, 0.52), sum) * (0.80 + 0.26 * fbm(p * 5.0)); c *= 1.0 - 0.14 * step(0.0, (p.x + 0.01) * (p.y - 0.01));
    if (sum < 0.5) {
      vec3 blue = vec3(0.08, 0.22, 0.72), yellow = vec3(1.0, 0.70, 0.04), black = vec3(0.10); vec2 a = p - vec2(-0.095, 0.045); a.y += 0.004 * sin(uTime * 0.9); a = rot(-0.10 + 0.04 * sin(uTime * 0.5)) * a;
      float t = s / 0.45; rocket(c, a, blue, t, g, 0.0065);
      vec2 w = a - vec2(0.040, 0.004); lay(c, black, loop(w, vec2(0.048), 0.0055, t * 4.0 - 2.0), g); lay(c, black, loop(w - vec2(0.0, -0.010), vec2(0.016), 0.0045, t * 5.0 - 3.2), g); lay(c, vec3(0.75, 0.12, 0.08), max(line(w, vec2(-0.034, 0.008), vec2(0.034, 0.008), 0.0055, t * 6.0 - 4.2), max(line(w, vec2(-0.018, 0.018), vec2(0.018, 0.018), 0.009, t * 6.0 - 4.4), line(w, vec2(-0.014, 0.028), vec2(0.014, 0.028), 0.009, t * 6.0 - 4.6))), g); lay(c, black, max(line(w, vec2(-0.006, -0.007), vec2(-0.005, -0.007), 0.003, t * 6.0 - 5.0), line(w, vec2(0.006, -0.007), vec2(0.007, -0.007), 0.003, t * 6.0 - 5.0)), 1.0);
      // The second ship: small and yellow. "That is me."
      float u = (s - 0.42) / 0.33; vec2 b = p - vec2(0.205 + 0.05 * (1.0 - sat(u)), -0.075); b.y += 0.005 * sin(uTime * 1.3 + 1.0); rocket(c, b / 0.46, yellow, u, g, 0.013); lay(c, black, loop(b - vec2(0.018, 0.002), vec2(0.016), 0.004, u * 4.0 - 2.4), g); lay(c, black, loop(b - vec2(0.018, 0.001), vec2(0.006), 0.003, u * 4.0 - 3.0), g);
      // Stars, and on the back two slow strokes and three quick ones that show through.
      for (int i = 0; i < 6; i++) { float j = float(i); vec2 o = p - vec2(mix(-0.31, 0.31, hash11(j + 4.0)), j < 3.0 ? 0.195 - 0.03 * hash11(j) : -0.19 + 0.03 * hash11(j)); float r = 0.012; lay(c, yellow * vec3(1.0, 0.85, 1.0), max(line(o, vec2(-r, 0.0), vec2(r, 0.0), 0.0045, s * 9.0 - j), max(line(o, vec2(-r, -r) * 0.7, vec2(r, r) * 0.7, 0.0045, s * 9.0 - j - 0.3), line(o, vec2(-r, r) * 0.7, vec2(r, -r) * 0.7, 0.0045, s * 9.0 - j - 0.6))), g); }
      for (int i = 0; i < 5; i++) { float j = float(i), x = j < 1.5 ? -0.22 + 0.075 * j : -0.075 + 0.032 * (j - 2.0); lay(c, vec3(0.80, 0.25, 0.15), 0.75 * line(p, vec2(x, -0.115), vec2(x + 0.004, -0.170), 0.0065, (s - 0.80 - 0.032 * j) * 30.0), g); }
    } else {
      vec3 pencil = vec3(0.14, 0.15, 0.19), warm = vec3(0.95, 0.55, 0.04); float gr = 0.6 + 0.4 * g; vec2 a = vec2(-0.29, -0.07), b = vec2(0.285, 0.085); vec2 dir = normalize(b - a);
      // The slow ship's line, with its years; the fast one leaves later and bends in to meet it.
      lay(c, pencil, line(p, a, b, 0.0035, s / 0.35), gr); for (int i = 0; i < 7; i++) { float j = float(i); vec2 m = mix(a, b, j / 6.0); lay(c, pencil, line(p, m + vec2(0.004, -0.011), m + vec2(-0.004, 0.011), 0.0028, (s * 7.0 / 0.35 - j) * 2.0), gr); }
      float run = sat((s - 0.42) / 0.30), start = 0.46, x = p.x; vec2 st = mix(a, b, start) + vec2(0.0, -0.115); float k = sat((x - st.x) / (b.x - st.x)), y = mix(st.y, b.y, k * k * (1.6 - 0.6 * k)); float reach = smoothstep(0.004, 0.0, x - mix(st.x, b.x, run)) * step(st.x, x); lay(c, warm, smoothstep(0.0062, 0.003, abs(p.y - y) * 0.86) * reach * step(0.001, run) * step(0.28, fract(x * 46.0)), g);
      lay(c, warm, loop(p - st, vec2(0.012), 0.004, (s - 0.36) * 14.0), g); lay(c, vec3(0.75, 0.10, 0.06), loop(p - b, vec2(0.034, 0.030), 0.005, (s - 0.72) * 12.0), g);
      vec2 sh = p - mix(a, b, sat(s / 0.72)) - vec2(0.0, 0.017); lay(c, vec3(0.08, 0.22, 0.72), smoothstep(0.003, 0.0, length(sh * vec2(0.5, 1.0)) - 0.009), 1.0); vec2 yb = vec2(mix(st.x, b.x, run), 0.0); float yk = run; yb.y = mix(st.y, b.y, yk * yk * (1.6 - 0.6 * yk)) - 0.015; lay(c, warm * vec3(1.0, 0.8, 0.6), smoothstep(0.003, 0.0, length((p - yb) * vec2(0.55, 1.0)) - 0.008) * step(0.001, run), 1.0);
      // The figures: thirty years; seven, and sixty-one; sixty-eight.
      lay(c, pencil, number(p - st - vec2(-0.045, -0.005), 30.0, 0.012) * step(0.33, s), gr); vec2 n = p - vec2(-0.215, 0.165); lay(c, pencil, number(n, 7.0, 0.021) * step(0.50, s), gr); lay(c, pencil, max(line(n, vec2(0.036, 0.0), vec2(0.060, 0.0), 0.0035, (s - 0.55) * 20.0), line(n, vec2(0.048, -0.012), vec2(0.048, 0.012), 0.0035, (s - 0.57) * 20.0)), gr); lay(c, pencil, number(n - vec2(0.107, 0.0), 61.0, 0.021) * step(0.62, s), gr); lay(c, pencil, max(line(n, vec2(0.158, 0.006), vec2(0.184, 0.006), 0.0032, (s - 0.68) * 20.0), line(n, vec2(0.158, -0.006), vec2(0.184, -0.006), 0.0032, (s - 0.70) * 20.0)), gr); vec2 e = n - vec2(0.235, 0.0); e = e + 0.0015 * sin(uTime * 2.0 + p.yx * 30.0) * smoothstep(0.85, 1.0, s); lay(c, vec3(0.70, 0.08, 0.05), number(e, 68.0, 0.024) * smoothstep(0.76, 0.82, s), 1.0); lay(c, vec3(0.70, 0.08, 0.05), line(e, vec2(-0.045, -0.040), vec2(0.045, -0.034), 0.004, (s - 0.86) * 12.0), 1.0);
    }
    c *= 1.0 - 0.20 * fold; c += vec3(0.10, 0.09, 0.07) * smoothstep(0.004, 0.0, min(fx, fy) - 0.0) * 0.5; col = c;
  }
  // One lamp, close.
  vec2 l = q - vec2(-0.12, 0.20); col *= vec3(1.0, 0.80, 0.55) * 0.62 / (0.42 + dot(l, l) * 3.2) * flicker(2.0);
  return col * 1.25;
}
`;
