// A door in the dark with light under it, and somebody small behind it who knocks.
// Variant 1: the captain's own cabin door, many evenings later, warm and answered.
export default `
float star5(vec2 p, float r) { float k = PI / 5.0, a = abs(mod(atan(p.x, p.y) + k, 2.0 * k) - k); return length(p) * (0.42 + 0.58 * a / k) - r * 0.42; }
vec3 scene(vec2 uv) {
  float now = step(0.5, uVariant), k = rap(), open = smoothstep(0.80, 1.0, uStory) * (0.66 + 0.2 * now);
  uv *= fit(0.30); vec2 p = uv - vec2(0.0, 0.02) + 0.008 * vec2(sin(uTime * 0.15), cos(uTime * 0.12)) + 0.012 * uPointer;
  vec3 glow = mix(vec3(1.0, 0.66, 0.32), vec3(1.0, 0.60, 0.24), now); float floorY = -0.255, H = 0.29, W = 0.135; vec2 d = p - vec2(0.0, floorY + H); d.x += 0.0012 * k * sin(uTime * 85.0);
  vec3 col; float wall = step(floorY, p.y);
  if (wall > 0.5) {
    if (now < 0.5) { // striped paper, and paper stars that glow over the bed
      vec3 paper = mix(vec3(0.050, 0.070, 0.125), vec3(0.062, 0.088, 0.150), step(0.5, fract(p.x * 13.0))) * (0.8 + 0.35 * fbm(p * 7.0)); col = paper;
      for (int i = 0; i < 9; i++) { float j = float(i); vec2 c = vec2((hash11(j + 2.0) - 0.5) * 1.5, 0.12 + 0.32 * hash11(j + 9.0)); c.x += sign(c.x) * 0.20; float s = star5(rot(j) * (p - c), 0.013 + 0.010 * hash11(j)); col += vec3(0.45, 0.85, 0.55) * (0.22 + 0.12 * sin(uTime * 0.8 + j * 2.0)) * smoothstep(0.004, -0.001, s) + vec3(0.2, 0.5, 0.3) * 0.0004 / (0.002 + s * s) * 0.4; }
    } else { col = vec3(0.075, 0.085, 0.095) * (0.7 + 0.5 * fbm(p * 7.0)); col *= 1.0 - 0.6 * smoothstep(0.005, 0.002, abs(abs(p.x) - 0.30)); vec2 b = vec2(abs(p.x) - 0.325, mod(p.y, 0.07) - 0.035); col *= 1.0 + 1.2 * smoothstep(0.006, 0.003, length(b)); }
    col *= 0.7 + 0.5 * smoothstep(-0.2, 0.5, p.y);
  } else { float z = 0.10 / (floorY + 0.02 - p.y + 0.10); float board = fract(p.x * z * 11.0); col = mix(vec3(0.075, 0.045, 0.028), vec3(0.06, 0.065, 0.07), now) * (0.6 + 0.6 * noise(vec2(p.x * z * 60.0, z * 8.0))) * (0.6 + 0.4 * smoothstep(0.0, 0.05, board)); }
  float fr = sdBox(d, vec2(W, H)); col = mix(col, mix(vec3(0.14, 0.13, 0.12), vec3(0.12, 0.135, 0.145), now) * (0.7 + 2.0 * smoothstep(0.006, 0.0, abs(fr - 0.018))), smoothstep(0.024, 0.021, fr) * wall);
  // What is behind the door shines through the gap at the side when it moves.
  float gap = W * 2.0 * open * 0.62, inX = d.x + W; bool inside = fr < 0.0;
  if (inside && p.y > floorY) {
    float leaf = (inX - gap) / (2.0 * W - gap);
    if (leaf < 0.0) { col = glow * (1.5 + 0.6 * smoothstep(0.1, -0.3, d.y)) * (0.85 + 0.15 * noise(vec2(uTime * 2.0, 1.0))); vec2 c = p - vec2(-W + gap * 0.50 + 0.002 * sin(uTime * 2.0), floorY); float body = smin(length(c - vec2(0.0, 0.158)) - 0.023, sdBox(c - vec2(0.0, 0.075), vec2(0.006 + 0.13 * (0.13 - c.y), 0.050)) - 0.008, 0.006); body = min(body, sdSegment(c, vec2(0.018, 0.165), vec2(0.026, 0.135)) - 0.006); body = min(body, sdBox(vec2(abs(c.x) - 0.010, c.y - 0.012), vec2(0.004, 0.014))); if (now > 0.5) body = 1.0; col = mix(col, vec3(0.10, 0.04, 0.02), smoothstep(0.004, -0.002, body)); }
    else {
      vec2 q = vec2((leaf - 0.5) * 2.0 * W, d.y); vec3 wood = mix(vec3(0.150, 0.125, 0.105), vec3(0.105, 0.125, 0.135), now) * (0.75 + 0.35 * noise(vec2(q.x * 70.0, q.y * 5.0)));
      vec2 pn = vec2(abs(q.x) - 0.060, now > 0.5 ? abs(q.y) - 0.13 : abs(q.y - 0.02) - 0.13); float pd = sdBox(pn, vec2(0.036, 0.095)); wood *= 1.0 + 0.9 * smoothstep(0.006, 0.0, abs(pd)) * clamp(pn.y * 14.0, -0.7, 0.8);
      // A small drawing is pinned to it.
      vec2 n = rot(0.07) * (q - vec2(-0.005, 0.075)); if (sdBox(n, vec2(0.050, 0.036)) < 0.0) { wood = vec3(0.34, 0.33, 0.29); float s1 = abs(sdBox(n - vec2(-0.016, 0.0), vec2(0.016, 0.007)) - 0.004), s2 = abs(sdBox(n - vec2(0.024, -0.010), vec2(0.009, 0.004)) - 0.003); wood = mix(wood, vec3(0.05, 0.14, 0.45), smoothstep(0.003, 0.001, s1)); wood = mix(wood, vec3(0.65, 0.42, 0.03), smoothstep(0.003, 0.001, s2)); }
      vec2 h = q - vec2(W - 0.030, -0.02); wood = mix(wood, vec3(0.42, 0.29, 0.12) * (0.5 + 1.2 * sat(0.5 + h.y * 60.0)), smoothstep(0.013, 0.011, length(h)));
      vec2 key = q - vec2(W - 0.030, -0.052); float hole = min(length(key) - 0.0042, sdBox(key - vec2(0.0, -0.006), vec2(0.0018, 0.006))); wood += glow * (2.2 * smoothstep(0.001, -0.001, hole) + 0.00035 / (dot(key, key) + 0.0004));
      wood += glow * 0.55 * k * exp(-dot(q - vec2(0.0, -0.02), q - vec2(0.0, -0.02)) * 260.0) * vec3(0.5, 0.35, 0.3); col = wood * (0.62 + 0.55 * smoothstep(-0.28, 0.3, d.y)) + glow * 0.10 * exp(-(d.y + H) * 32.0);
    }
  }
  // Two small feet interrupt the line of light under the door, and shift from one to the other.
  float come = smoothstep(0.05, 0.35, uStory), hop = 0.006 * sin(uTime * 2.6), feet = 0.0; for (int i = 0; i < 2; i++) { float s = i == 0 ? -1.0 : 1.0; feet = max(feet, smoothstep(0.019, 0.011, abs(p.x - s * 0.030 - hop * s - mix(0.25, 0.0, come)))); }
  feet *= 1.0 - open; float slit = smoothstep(0.0045, 0.002, abs(p.y - floorY - 0.003)) * step(abs(p.x), W); col += glow * 2.6 * slit * (1.0 - 0.97 * feet) * (0.85 + 0.15 * noise(vec2(uTime * 3.0, 3.0)));
  if (wall < 0.5) {
    float down = floorY - p.y, spread = W + down * 0.85, beam = smoothstep(spread + 0.03, spread - 0.05, abs(p.x)) * exp(-down * 6.5), shade = 0.0; float wide = 1.0 + down * 6.0;
    for (int i = 0; i < 2; i++) { float s = i == 0 ? -1.0 : 1.0; shade = max(shade, smoothstep(0.022, 0.006, abs(p.x / wide - s * 0.030 - hop * s - mix(0.25, 0.0, come)))); }
    col += col * glow * beam * 13.0 * (1.0 - 0.85 * shade * (1.0 - open)) + glow * 0.05 * beam * (1.0 - 0.8 * shade * (1.0 - open)); float wx = (p.x + W - gap * 0.5) / (gap * 0.6 + down * 0.6 + 0.01); col += col * glow * 16.0 * open * exp(-wx * wx * 2.0) * exp(-down * 3.0);
  }
  // The corner of a blanket, from under which the reader looks. Later, a laurel in a pot.
  if (now < 0.5) { float hill = -0.36 + 0.055 * sin(p.x * 3.0 + 0.6) + 0.02 * noise(vec2(p.x * 9.0, uTime * 0.15)) + 0.008 * sin(uTime * 1.1); float b = smoothstep(0.004, -0.004, p.y - hill); vec2 c = rot(0.6) * p * 15.0; vec3 quilt = mix(vec3(0.10, 0.045, 0.05), vec3(0.045, 0.06, 0.11), step(0.5, fract(floor(c.x) * 0.5 + floor(c.y) * 0.5))); quilt *= 0.45 + 0.7 * fbm(p * 11.0); quilt += glow * 0.13 * smoothstep(0.04, 0.0, hill - p.y) * exp(-p.x * p.x * 9.0); col = mix(col, quilt, b); }
  else { vec2 o = p - vec2(0.235, floorY); col = mix(col, vec3(0.26, 0.10, 0.05) * (0.6 + 5.0 * sat(-o.x + 0.02)), smoothstep(0.003, 0.0, sdBox(o - vec2(0.0, 0.030), vec2(0.034 + 0.2 * (o.y - 0.03), 0.034)))); for (int i = 0; i < 15; i++) { float j = float(i); vec2 c = o - vec2((hash11(j) - 0.5) * 0.10 + 0.004 * sin(uTime * 0.7 + j), 0.085 + 0.020 * j); c = rot((mod(j, 2.0) - 0.5) * 2.0 + hash11(j + 3.0) - 0.5) * c; float lf = length(c * vec2(1.0, 2.6)) - 0.036; col = mix(col, vec3(0.045, 0.13, 0.055) * (0.6 + 1.4 * hash11(j + 6.0)) * (0.8 + 0.6 * smoothstep(0.003, 0.0, abs(c.y))), smoothstep(0.003, -0.002, lf)); } col += glow * 0.02 / (0.08 + dot(p - vec2(-0.05, 0.36), p - vec2(-0.05, 0.36))); }
  return col * mix(0.62, 0.95, now);
}
`;
