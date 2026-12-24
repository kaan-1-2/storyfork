// Outside, three light years from anywhere: a small yellow ship hangs beside the great hull,
// and somebody in a white suit is sitting on the doorstep. In variant 1 the reader stands in
// front of her with a lamp, knocks on her shoulder, and in the end the helmet turns.
export default `
const vec3 BOAT = vec3(1.35, 0.95, 2.6);
const vec3 DOOR = vec3(-1.25, -0.62, 1.5);
vec3 toBoat(vec3 p) {
  p -= BOAT + vec3(0.03 * sin(uTime * 0.21), 0.05 * sin(uTime * 0.33), 0.0);
  p.xz *= rot(-0.45 + 0.03 * sin(uTime * 0.17)); p.xy *= rot(0.10 + 0.02 * sin(uTime * 0.27));
  return p;
}
float boat(vec3 q) {
  float d = sdCapsule(q, vec3(-0.75, 0, 0), vec3(0.65, 0, 0), 0.40 - 0.06 * smoothstep(0.2, 1.0, q.x));
  d = max(d, -(sdBox(q - vec3(-0.05, 0.0, -0.42), vec3(0.17, 0.24, 0.16)) - 0.02)); // open hatch
  d = min(d, length((q - vec3(-0.80, 0.20, 0)) * vec3(0.9, 1.1, 1.0)) - 0.27);      // cockpit
  vec3 e = vec3(q.x - 0.62, q.y + 0.1, abs(q.z) - 0.47);
  float eng = max(length(e.yz) - 0.17 + 0.03 * e.x, abs(e.x) - 0.42) - 0.02;
  eng = max(eng, -max(length(e.yz) - 0.12, 0.3 - e.x));
  d = smin(d, eng, 0.05);
  d = min(d, sdBox(q - vec3(0.72, 0.42, 0), vec3(0.2 - 0.25 * (q.y - 0.42), 0.22, 0.018)) - 0.01);
  float z = abs(abs(q.x + 0.05) - 0.33);
  d = min(d, max(length(q.yz) - 0.415, z - 0.012));
  d = min(d, sdCapsule(q, vec3(-0.3, 0.35, 0.1), vec3(-0.38, 0.78, 0.13), 0.008));
  return d;
}
float near() { return step(0.5, uVariant); }
float turn() { return near() * smoothstep(0.86, 1.0, uStory); }
float hull(vec3 p) {
  vec2 q = p.yz - vec2(-3.35, 2.4);
  float r = length(q), a = atan(q.x, -q.y);
  vec2 g = vec2(p.x * 0.9, a * 2.6); vec2 id = floor(g), f = abs(fract(g) - 0.5);
  float h = hash21(id);
  float lift = 0.03 * step(0.45, h) + 0.02 * h;
  float seam = smoothstep(0.5, 0.478, max(f.x, f.y));
  float d = r - 2.7 - lift * seam;
  if (d < 0.2) {
    vec2 g2 = fract(g * vec2(4.0, 3.0)) - 0.5; float h2 = hash21(floor(g * vec2(4.0, 3.0)) + 40.0);
    d -= 0.05 * step(0.86, h2) * smoothstep(0.42, 0.36, max(abs(g2.x), abs(g2.y)));
  }
  float x = mod(p.x + 2.2, 4.4) - 2.2;
  return min(d * 0.8, max(r - 2.82, abs(x - 0.9) - 0.09));
}
float suit(vec3 p) {
  vec3 q = p - DOOR - vec3(0.36, 0.0, -0.08); q.y -= 0.004 * sin(uTime * 0.9);
  float d = length(q - vec3(0.02, 0.50, 0)) - 0.105;                                  // helmet
  d = min(d, sdCapsule(q, vec3(0, 0.33, 0), vec3(-0.02, 0.14, 0), 0.095));
  d = min(d, sdBox(q - vec3(-0.12, 0.27, 0), vec3(0.045, 0.11, 0.075)) - 0.02);
  float side = abs(q.z);
  vec3 s = vec3(q.xy, side);
  d = smin(d, sdCapsule(s, vec3(0.0, 0.1, 0.06), vec3(0.20, 0.20, 0.07), 0.052), 0.03);
  d = smin(d, sdCapsule(s, vec3(0.20, 0.20, 0.07), vec3(0.24, 0.0, 0.07), 0.044), 0.02);
  d = smin(d, sdCapsule(s, vec3(0.0, 0.36, 0.11), vec3(0.13, 0.22, 0.11), 0.036), 0.02);
  float up = smoothstep(0.0, 0.3, sin(uTime * 0.7)) * step(0.0, -q.z);
  d = smin(d, sdCapsule(s, vec3(0.13, 0.22, 0.11), vec3(0.23, 0.24 + 0.08 * up, 0.07), 0.032), 0.02);
  return d;
}
float doorway(vec3 p) {
  vec3 q = p - DOOR + vec3(0.12, -0.36, 0.0); q.xy *= rot(-0.16);
  vec2 f = vec2(q.z, q.y);
  float r = sdBox(f, vec2(0.26, 0.36)) - 0.12;
  float d = max(abs(q.x + 0.05) - 0.16, abs(r - 0.03) - 0.035) - 0.012;
  d = min(d, max(abs(q.x + 0.12) - 0.05, r));
  d = min(d, sdBox(q - vec3(-0.35, -0.05, 0.0), vec3(0.32, 0.36, 0.3)) - 0.12);
  return min(d, length(vec2(length(q.yz) - 0.13, q.x + 0.03)) - 0.018);
}
// The line between the two ships, from her glove to the open hatch.
vec3 ropeAt(float h) {
  vec3 a = DOOR + vec3(0.52, 0.27, -0.12), b = BOAT + vec3(-0.12, -0.12, -0.42);
  vec3 c = mix(a, b, h); float slack = h * (1.0 - h) * 4.0;
  c.y -= 0.24 * slack * (0.85 + 0.15 * sin(uTime * 0.3));
  c.z += 0.06 * slack * sin(h * 7.0 + uTime * 0.4);
  return c;
}
float map(vec3 p) {
  float d = min(hull(p), doorway(p));
  float b = length(p - BOAT) - 1.4; d = min(d, b < 0.2 ? boat(toBoat(p)) : b);
  float s = length(p - DOOR - vec3(0.3, 0.3, 0)) - 0.6; d = min(d, s < 0.1 ? suit(p) : s);
  return d;
}
vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.002, 0); float d = map(p);
  return normalize(vec3(map(p + e.xyy), map(p + e.yxy), map(p + e.yyx)) - d);
}
float shadow(vec3 p, vec3 l, float far) {
  float s = 1.0, t = 0.03;
  for (int i = 0; i < 22; i++) {
    float d = map(p + l * t); s = min(s, 14.0 * d / t);
    t += clamp(d, 0.03, 0.4); if (s < 0.01 || t > far) break;
  }
  return sat(s);
}
vec3 sky(vec3 rd) {
  vec2 s = vec2(atan(rd.x, rd.z), asin(rd.y));
  vec3 c = vec3(0.0015, 0.002, 0.0035);
  float band = s.y - 0.42 - 0.35 * s.x; float dust = fbm(s * 4.0 + 3.0), fine = fbm(s * 13.0);
  float milk = exp(-band * band * 14.0);
  c += milk * mix(vec3(0.030, 0.042, 0.080), vec3(0.085, 0.062, 0.058), exp(-s.x * s.x * 2.0)) * (0.10 + 2.6 * dust * fine * fbm(s * 40.0));
  c *= 1.0 - 0.75 * smoothstep(0.45, 0.72, fbm(s * 5.0 + 11.0)) * milk;
  c += vec3(0.9, 0.95, 1.0) * stars(s, 26.0) * 0.8 + vec3(1.0, 0.85, 0.7) * stars(s + 5.0, 48.0) * (0.4 + milk);
  c += vec3(0.8, 0.9, 1.0) * stars(s + 9.0, 95.0) * (0.15 + 0.9 * milk);
  // The star that they are all travelling to.
  vec2 d = s - vec2(0.12, 0.40); float r = length(d);
  c += vec3(1.0, 0.86, 0.62) * (0.00035 / (r * r + 0.00004) + 0.0009 / (abs(d.x) + 0.004) * exp(-abs(d.y) * 260.0) + 0.0009 / (abs(d.y) + 0.004) * exp(-abs(d.x) * 260.0)) * 0.6;
  return c;
}
vec3 scene(vec2 uv) {
  float a = 0.10 * sin(uTime * 0.06) + 0.05 * uPointer.x;
  vec3 ro = vec3(0.35 + 3.2 * sin(a), 0.75 + 0.12 * sin(uTime * 0.09) + 0.1 * uPointer.y, -2.7);
  vec3 ta = vec3(0.12, 0.28, 2.0);
  if (near() > 0.5) { float come = smoothstep(0.0, 0.8, uStory); ro = DOOR + mix(vec3(1.85, 0.95, -1.75), vec3(1.12, 0.62, -1.02), come) + vec3(0.05 * sin(uTime * 0.23) + 0.06 * uPointer.x, 0.03 * sin(uTime * 0.31), 0.0); ta = DOOR + vec3(0.28, mix(0.18, 0.36, come), 0.0); }
  vec3 rd = cameraRay(uv, ro, ta, 1.12);
  float t = 0.2, far = 16.0;
  for (int i = 0; i < 110; i++) {
    float d = map(ro + rd * t);
    if (d < 0.0007 * t) break;
    t += d * 0.85; if (t > far) break;
  }
  vec3 col = sky(rd);
  vec3 red = DOOR + vec3(-0.05, 0.92, 0.0);
  float blink = pow(0.5 + 0.5 * sin(uTime * 2.1), 6.0);
  vec3 hatch = BOAT + vec3(-0.1, 0.0, -0.75);
  if (t < far) {
    vec3 p = ro + rd * t, n = normalAt(p), q = toBoat(p), alb; float gloss = 0.4, glow = 0.0;
    float db = boat(q), ds = suit(p), dd = doorway(p);
    vec3 em = vec3(0.0);
    if (ds < 0.01) {
      alb = vec3(0.62, 0.62, 0.60) * (0.75 + 0.4 * noise(p * 30.0));
      vec3 h = p - DOOR - vec3(0.38, 0.50, -0.08); h.xz *= rot(1.05 * turn());
      if (length(h) < 0.12 && h.x > 0.02) { alb = vec3(0.05, 0.035, 0.015); gloss = 3.0; }
    } else if (db < 0.01) {
      // Yellow paint, put on by hand and badly, under a year of frost.
      float brush = noise(vec2(q.x * 5.0, atan(q.y, q.z) * 22.0));
      alb = mix(vec3(0.40, 0.21, 0.015), vec3(0.55, 0.33, 0.04), brush);
      alb = mix(alb, vec3(0.20, 0.19, 0.18), smoothstep(0.62, 0.75, fbm(q * 5.0)));
      if (length((q - vec3(-0.80, 0.20, 0)) * vec3(0.9, 1.1, 1.0)) < 0.28) { alb = vec3(0.02, 0.03, 0.04); gloss = 2.2; em = vec3(1.0, 0.62, 0.28) * 0.12; }
      if (abs(q.x + 0.05) < 0.19 && abs(q.y) < 0.26 && q.z < -0.22 && length(q.yz) < 0.395) { vec2 k = vec2(q.x + 0.05, q.y); alb = vec3(0.12, 0.09, 0.06); em = vec3(1.0, 0.50, 0.18) * flicker(4.0) * (0.035 + 0.9 * exp(-dot(k - vec2(0.05, 0.11), k - vec2(0.05, 0.11)) * 70.0)) * (1.0 - 0.85 * smoothstep(0.02, 0.0, sdBox(k + vec2(0.05, 0.13), vec2(0.045, 0.07)) - 0.02)); }
      float ice = smoothstep(0.42, 0.68, fbm(q * 4.0 + 4.0) + 0.22 * n.y);
      alb = mix(alb, vec3(0.42, 0.48, 0.54), ice * 0.7);
    } else {
      vec2 y = p.yz - vec2(-3.35, 2.4); vec2 g = vec2(p.x * 0.9, atan(y.x, -y.y) * 2.6);
      alb = vec3(0.115, 0.12, 0.13) * (0.55 + 0.5 * hash21(floor(g))) * (0.6 + 0.6 * fbm(p * 3.0));
      alb *= 0.7 + 0.5 * noise(vec2(p.x * 2.0, y.x * 24.0));
      if (dd < 0.012) { alb = vec3(0.16, 0.165, 0.17) * (0.6 + 0.7 * fbm(p * 6.0)); vec3 k = p - DOOR + vec3(0.12, -0.36, 0.0); float e = sdBox(vec2(k.z, k.y), vec2(0.26, 0.36)) - 0.12; if (abs(e - 0.03) < 0.04) alb = mix(vec3(0.34, 0.24, 0.03), vec3(0.025), step(0.5, fract((p.y + p.z) * 7.0))) * (0.5 + 0.6 * noise(p * 25.0)); }
      // A row of small windows further along the hull.
      vec2 w = vec2(mod(p.x, 0.46) - 0.23, atan(y.x, -y.y) - 1.16);
      float lit = step(0.5, hash11(floor(p.x / 0.46) + 7.0)) * step(0.05, dd);
      em = vec3(1.0, 0.68, 0.36) * 0.55 * lit * smoothstep(0.008, 0.0, length(w * vec2(1.0, 2.7)) - 0.045);
      alb *= 1.0 - 0.6 * smoothstep(0.008, 0.0, abs(length(w * vec2(1.0, 2.7)) - 0.058) - 0.008);
    }
    float ao = sat(0.35 + map(p + n * 0.08) / 0.11);
    vec3 key = normalize(vec3(0.72, 0.50, -0.05));
    float sh = shadow(p + n * 0.01, key, 4.0);
    col = alb * vec3(1.05, 1.08, 1.15) * sat(dot(n, key)) * sh * 0.52;
    col += gloss * 0.35 * pow(sat(dot(reflect(rd, n), key)), 60.0) * sh;
    // Light of the band of stars, soft and blue, from behind.
    col += alb * vec3(0.10, 0.13, 0.20) * (0.4 + 0.6 * sat(dot(n, normalize(vec3(0.4, 0.6, 0.7))))) * ao;
    col += vec3(0.10, 0.15, 0.24) * pow(1.0 - sat(dot(-rd, n)), 4.0) * ao;
    vec3 l = hatch - p; float r2 = dot(l, l); col += vec3(1.0, 0.5, 0.2) * alb * sat(dot(n, l / sqrt(r2))) * 0.10 / (0.05 + r2);
    l = red - p; r2 = dot(l, l); col += vec3(1.0, 0.08, 0.04) * alb * sat(dot(n, l / sqrt(r2))) * (0.1 + blink) * 0.30 / (0.05 + r2 * (1.0 + 2.0 * r2));
    if (near() > 0.5) { // the lamp slides up over a sleeve
      vec3 at = DOOR + vec3(0.36, mix(-0.05, 0.42, smoothstep(0.05, 0.7, uStory)), 0.0), from = ro + vec3(0.15, 0.12, 0.0); l = normalize(from - p); float cone = smoothstep(0.90, 0.985, dot(normalize(at - from), -l)); col += alb * vec3(1.0, 0.90, 0.74) * sat(dot(n, l)) * (0.10 + 0.95 * cone) * ao * 0.9;
      vec3 k = p - DOOR - vec3(0.3, 0.36, -0.2); col += alb * vec3(1.0, 0.8, 0.5) * rap() * 0.25 * exp(-dot(k, k) * 30.0);
    }
    col += em;
  }
  // Too thin for the marching ray, so it is drawn as a curve in front of the lens.
  vec3 cf = normalize(ta - ro), cr = normalize(cross(cf, vec3(0, 1, 0))), cu = cross(cr, cf);
  vec2 was = vec2(0.0); float strand = 1.0, along = 0.0;
  for (int i = 0; i <= 14; i++) {
    float h = float(i) / 14.0; vec3 c = ropeAt(h) - ro; float z = dot(c, cf);
    vec2 now = vec2(dot(c, cr), dot(c, cu)) / z * 1.12;
    if (i > 0) { float w = sdSegment(uv, was, now) * z; if (w < strand && z < t + 0.3) { strand = w; along = h; } }
    was = now;
  }
  float twist = 0.6 + 0.4 * sin((uv.x - uv.y) * 900.0);
  col = mix(col, vec3(0.30, 0.19, 0.03) * twist * (0.5 + 0.8 * along), smoothstep(0.012, 0.005, strand));
  vec3 l = red - ro; float al = dot(l, rd), m = length(l - rd * al);
  if (al < t + 0.2) col += vec3(1.0, 0.10, 0.05) * (0.15 + blink) * 0.0022 / (m * m + 0.0006);
  l = hatch - ro; al = dot(l, rd); m = length(l - rd * al);
  if (al < t + 0.3) col += vec3(1.0, 0.5, 0.2) * 0.0014 / (m * m + 0.02);
  // Ice crystals drift past the lens.
  for (int i = 0; i < 14; i++) {
    float k = float(i), z = hash11(k + 5.0);
    vec2 c = vec2(fract(hash11(k) + uTime * 0.004 * (1.0 + z)) * 2.2 - 1.1, fract(hash11(k + 2.0) + uTime * 0.003 * z) - 0.5);
    float spark = pow(0.5 + 0.5 * sin(uTime * (0.8 + z) + k * 3.0), 8.0);
    col += vec3(0.8, 0.9, 1.0) * spark * 0.5 * smoothstep(0.003 + 0.004 * z, 0.0, length(uv - c));
  }
  // The shutter goes up by inches, and the window belongs to a warm, dark room.
  if (near() < 0.5) {
    float up = -0.52 + 1.15 * smoothstep(0.0, 0.62, uStory), lip = uv.y - up;
    if (lip > 0.0) { vec3 steel = vec3(0.030, 0.034, 0.040) * (0.35 + 0.9 * fract(lip * 13.0)) * (0.8 + 0.3 * noise(uv * vec2(8.0, 200.0))); col = steel + vec3(0.10, 0.12, 0.15) * smoothstep(0.010, 0.0, lip); }
    float haze = exp(-dot(uv - vec2(-0.10, -0.20), uv - vec2(-0.10, -0.20)) * 26.0) * pow(0.5 + 0.5 * sin(uTime * 1.1), 2.0) * smoothstep(0.35, 0.6, uStory); col = mix(col, vec3(0.10, 0.12, 0.14), haze * 0.35 * (0.6 + 0.6 * fbm(uv * 9.0))); // breath on the glass
  }
  // Fear dims every light but the red one.
  return col * (1.45 - 0.35 * uTension);
}
`;
