// Pages in the captain's own hand, written while the reader reads. Variant 0: the log with
// fourteen pages torn out. 1: a loose sheet and a pencil that is running out. 2: the first
// waking, with a silence in the middle of the page and a hand that gets worse.
export default `
float paperEdge(vec2 p, vec2 b) { return sdBox(p, b) + 0.004 * (noise(p * 60.0) - 0.5); }
vec3 scene(vec2 uv) {
  uv.x = -uv.x; uv *= fit(uVariant > 0.5 && uVariant < 1.5 ? 0.30 : 0.42);
  float loose = step(0.5, uVariant) * step(uVariant, 1.5), first = step(1.5, uVariant);
  vec3 ro = vec3(0.05 * sin(uTime * 0.12) + 0.05 * uPointer.x, 1.15, -0.95 + 0.10 * uStory), ta = vec3(0.02, 0.0, 0.06 - 0.05 * uStory);
  vec3 rd = cameraRay(uv, ro, ta, 1.25);
  vec2 p = (ro - rd * (ro.y / rd.y)).xz;
  vec2 desk = p; p = rot(0.06 - 0.16 * loose) * p;
  // A dark desk of old wood, under one lamp that swings a little with the ship.
  float grain = noise(vec2(desk.x * 3.0 + noise(desk * 4.0), desk.y * 46.0));
  vec3 alb = mix(vec3(0.055, 0.030, 0.016), vec3(0.11, 0.062, 0.032), grain); float ink = 0.0, lift = 0.0;
  vec2 lamp = vec2(0.30 + 0.05 * sin(uTime * 0.8) * (1.0 + rap()), 0.42); float shade = 1.0;
  if (loose > 0.5) {
    vec2 b = vec2(0.34, 0.46); float d = paperEdge(p, b);
    shade *= 1.0 - 0.7 * smoothstep(0.05, -0.01, paperEdge(p + vec2(0.02, 0.03), b)) * step(0.0, d);
    if (d < 0.0) {
      float fold = abs(p.y + 0.04), fold2 = abs(p.x - 0.01);
      alb = vec3(0.52, 0.47, 0.37) * (0.80 + 0.28 * fbm(p * 7.0)) * (1.0 - 0.28 * smoothstep(0.012, 0.0, min(fold, fold2)));
      vec2 q = vec2((p.x + 0.27) / 0.54, (0.36 - p.y) / 0.062); float row = floor(q.y), told = uStory * 11.6;
      // The pencil grows fainter with every line.
      if (row >= 0.0 && row < 11.0) ink = handwriting(q, 2.0, 0.15) * step(row + q.x, told) * mix(0.95, 0.30, row / 11.0) * (0.55 + 0.6 * noise(p * 210.0));
    }
    // The stub itself follows the line.
    float told = min(uStory * 11.6, 10.98), row = floor(told); vec2 tip = vec2(fract(told) * 0.54 * 0.9 - 0.27, 0.36 - (row + 0.5) * 0.062) + 0.006 * vec2(sin(uTime * 13.0), cos(uTime * 17.0)) * step(uStory, 0.98);
    vec2 a = tip, e = tip + vec2(0.13, 0.12); float body = sdSegment(p, a + (e - a) * 0.16, e), wood = sdSegment(p, a, a + (e - a) * 0.18);
    shade *= 1.0 - 0.55 * smoothstep(0.03, 0.0, sdSegment(p, a + vec2(-0.004, -0.02), e + vec2(-0.03, -0.05)));
    if (wood < 0.007) { alb = vec3(0.42, 0.28, 0.15); ink = 0.0; } if (length(p - a) < 0.010) alb = vec3(0.03);
    if (body < 0.0125) { alb = mix(vec3(0.42, 0.10, 0.05), vec3(0.62, 0.20, 0.10), smoothstep(0.010, 0.0, abs(dot(p - a, normalize(vec2(-1.0, 1.08))) - 0.003))); ink = 0.0; }
  } else {
    vec2 b = vec2(0.66, 0.44); float d = paperEdge(p, b);
    float cover = sdBox(p, b + 0.03) - 0.01; if (cover < 0.0) alb = vec3(0.045, 0.035, 0.05); shade *= 1.0 - 0.6 * smoothstep(0.06, 0.0, sdBox(p + vec2(0.02, 0.04), b + 0.03)) * step(0.0, cover);
    if (d < 0.0) {
      float curve = exp(-abs(p.x) * 9.0); lift = sign(p.x) * curve;
      alb = vec3(0.50, 0.46, 0.38) * (0.82 + 0.25 * fbm(p * 6.0)) * (1.0 - 0.62 * curve);
      alb *= 1.0 - 0.10 * smoothstep(0.004, 0.0, abs(fract((0.40 - p.y) / 0.058) - 0.5) * 0.058 - 0.0);
      vec2 left = vec2((p.x + 0.60) / 0.52, (0.37 - p.y) / 0.034), right = vec2((p.x - 0.09) / 0.50, (0.37 - p.y) / 0.062);
      if (first < 0.5) {
        // Nine's small print on the left, then the stubs, then one line pressed into the paper.
        if (left.y > 0.0 && left.y < 21.0 && p.x < 0.0) ink = 0.55 * step(0.42, noise(vec2(left.x * 120.0, floor(left.y) * 5.0))) * step(abs(fract(left.y) - 0.5), 0.22) * step(0.0, left.x) * step(left.x, 0.7 + 0.3 * hash11(floor(left.y)));
        if (p.x > 0.0 && p.x < 0.12) for (int i = 0; i < 14; i++) {
          float k = float(i), x = 0.012 + 0.0062 * (13.0 - k), torn = x + 0.010 * (noise(vec2(p.y * 34.0, k * 3.0)) - 0.4) + 0.006 * sin(uTime * 0.6 + k * 0.5 + p.y * 3.0);
          if (p.x > 0.0 && p.x < torn) { alb = vec3(0.60, 0.56, 0.48) * (0.45 + 0.04 * k) * (0.7 + 0.4 * smoothstep(0.004, 0.0, torn - p.x)); }
        }
        if (right.y > 4.0 && right.y < 8.0 && p.x > 0.10) { float told = 4.0 + 4.2 * smoothstep(0.35, 0.95, uStory); float w = handwriting(vec2(right.x, right.y), 5.0, 0.1) * step(floor(right.y) + right.x, told); ink = max(ink, w); lift += 0.5 * w; }
      } else {
        // Three lines, a long nothing, and then the rest, worse and worse.
        float told = uStory * 13.0; vec2 q = p.x < 0.0 ? vec2((p.x + 0.60) / 0.50, (0.37 - p.y) / 0.062) : vec2(right.x, right.y); float row = floor(q.y), page = step(0.0, p.x);
        if (row >= 0.0 && row < 12.0) {
          float gone = page < 0.5 && row > 2.5 && row < 7.5 ? 0.0 : 1.0, when = page * 7.0 + (row > 7.0 ? row - 5.0 : row) * (page > 0.5 ? 0.5 : 1.0);
          ink = handwriting(q, 8.0 + page * 4.0, 0.1 + page * (0.25 + 0.07 * row)) * gone * step(when + q.x * 0.9, told);
        }
        // One drop fell into the silence and dried there.
        vec2 c = p - vec2(-0.33, 0.045); float drop = length(c * vec2(1.0, 1.1)) + 0.006 * noise(c * 90.0), wet = smoothstep(0.30, 0.42, uStory);
        alb *= 1.0 - wet * (0.22 * smoothstep(0.030, 0.026, drop) + 0.30 * smoothstep(0.004, 0.0, abs(drop - 0.028)));
      }
    }
  }
  alb = mix(alb, vec3(0.030, 0.034, 0.055), sat(ink) * 0.88);
  float r = length(desk - lamp), fall = 0.62 / (0.16 + r * r * 2.6) * smoothstep(1.35, 0.25, r);
  float side = 1.0 - 0.45 * lift * sign(lamp.x - p.x + 0.4);
  vec3 col = alb * vec3(1.0, 0.68, 0.36) * fall * flicker(3.0) * side * shade + alb * vec3(0.06, 0.09, 0.15);
  // Edge of the lampshade's circle, and motes in it.
  for (int i = 0; i < 16; i++) { float k = float(i); vec2 c = vec2((hash11(k) - 0.5) * 1.5 + 0.04 * sin(uTime * 0.25 + k), fract(hash11(k + 5.0) - uTime * 0.012) - 0.5); col += vec3(1.0, 0.7, 0.4) * 0.16 * smoothstep(0.0035, 0.0, length(uv - c)) * (0.5 + 0.5 * sin(uTime + k * 2.0)); }
  return col * 1.15;
}
`;
