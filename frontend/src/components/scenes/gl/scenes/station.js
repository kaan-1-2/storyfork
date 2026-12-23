// An empty railway platform at night: wet stone, lamps in fog and a train far away.
export default `
const float LAMP_GAP = 6.5;

// Light scattered toward the eye by thin fog around a point light, in closed form.
float scatter(vec3 ro, vec3 rd, vec3 l, float t) {
  vec3 q = ro - l;
  float b = dot(rd, q), s = 1.0 / sqrt(max(dot(q, q) - b * b, 0.0004));
  return s * (atan((t + b) * s) - atan(b * s));
}
vec3 lampAt(float k) { return vec3(0.15, 3.05, 5.6 - LAMP_GAP * k); }
const vec3 CLOCK = vec3(-1.25, 2.62, -1.9);

vec2 pick(vec2 a, vec2 b) { return a.x < b.x ? a : b; }

// Returns distance and material: 1 stone, 2 gravel, 3 rail, 4 iron, 5 wall, 6 clock, 7 lamp glass, 8 timber.
vec2 map(vec3 p) {
  if (p.y > 4.3) return vec2(p.y - 4.1, 4.0);
  vec2 r = vec2(sdBox(p - vec3(-4.0, -1.0, 0.0), vec3(5.2, 1.0, 90.0)) - 0.02, 1.0);
  float gravel = p.y + 1.05;
  if (gravel < 0.3) gravel += 0.07 * noise(p.xz * 9.0);
  r = pick(r, vec2(gravel, 2.0));
  vec3 q = p;
  q.x = abs(p.x - 3.0) - 0.75;
  r = pick(r, vec2(min(sdBox(q - vec3(0, -0.74, 0), vec3(0.035, 0.03, 90.0)),
                       sdBox(q - vec3(0, -0.83, 0), vec3(0.012, 0.09, 90.0))), 3.0));
  float sz = mod(p.z, 0.7) - 0.35;
  r = pick(r, vec2(sdBox(vec3(p.x - 3.0, p.y + 0.98, sz), vec3(1.25, 0.07, 0.12)) - 0.01, 8.0));

  // Lamp posts with a curved arm and a hanging shade.
  vec3 l = p;
  l.z = mod(p.z - 5.6 + LAMP_GAP * 0.5, LAMP_GAP) - LAMP_GAP * 0.5;
  float post = length(l.xz + vec2(0.45, 0.0)) - 0.045 - 0.05 * smoothstep(0.7, 0.1, p.y);
  post = max(post, p.y - 3.4);
  vec2 arc = l.xy - vec2(-0.15, 3.38);
  float arm = max(length(vec2(length(arc) - 0.3, l.z)) - 0.028, -arc.y);
  float shade = max(length((l - vec3(0.15, 3.0, 0)) * vec3(1, 1.35, 1)) - 0.3, 3.1 - p.y) * 0.7;
  r = pick(r, vec2(min(min(post, arm), shade), 4.0));
  r = pick(r, vec2(length(l - vec3(0.15, 3.06, 0)) - 0.1, 7.0));

  // The station building with its long canopy.
  float wall = p.x + 4.3;
  vec2 bay = vec2(mod(p.z, 3.4) - 1.7, p.y - 1.45);
  wall = max(wall, -sdBox(vec3(p.x + 4.3, bay.y, bay.x), vec3(0.22, 1.1, 0.65)));
  r = pick(r, vec2(wall, 5.0));
  float roof = sdBox(p - vec3(-3.6, 3.95 + 0.1 * p.x * 0.4, -12.0), vec3(2.2, 0.07, 14.0)) * 0.9;
  vec3 b = p - vec3(-2.35, 0, 0);
  b.z = mod(p.z, 5.0) - 2.5;
  float col = max(length(b.xz) - 0.07, p.y - 3.9);
  col = min(col, sdSegment(b.xy, vec2(0, 3.1), vec2(0.8, 3.8)) + max(abs(b.z) - 0.03, 0.0) - 0.03);
  col = max(col, p.z - 2.0);
  r = pick(r, vec2(min(roof, col), 4.0));
  // A bench under the canopy.
  vec3 c = p - vec3(-3.25, 0.5, -4.4);
  float bench = sdBox(c, vec3(0.24, 0.03, 0.85));
  bench = min(bench, sdBox(c - vec3(-0.27, 0.38, 0), vec3(0.03, 0.2, 0.85)));
  bench = min(bench, sdBox(vec3(c.x, c.y + 0.25, abs(c.z) - 0.7), vec3(0.22, 0.25, 0.03)));
  r = pick(r, vec2(bench, 8.0));

  // The clock, hung from an iron bracket.
  vec3 k = p - CLOCK;
  float disc = max(length(k.xy) - 0.52, abs(k.z) - 0.1);
  float ring = length(vec2(length(k.xy) - 0.53, abs(k.z) - 0.09)) - 0.04;
  float hang = sdBox(k - vec3(0, 0.88, 0), vec3(0.025, 0.36, 0.025));
  hang = min(hang, sdBox(k - vec3(-0.5, 1.22, 0), vec3(0.65, 0.03, 0.03)));
  r = pick(r, vec2(min(ring, hang), 4.0));
  return pick(r, vec2(disc, 6.0));
}
float shadow(vec3 p, vec3 l) {
  vec3 d = l - p; float len = length(d); d /= len;
  float t = 0.05, s = 1.0;
  for (int i = 0; i < 11; i++) {
    float h = map(p + d * t).x;
    s = min(s, 9.0 * h / t);
    t += clamp(h, 0.05, 0.7);
    if (s < 0.02 || t > len - 0.45) break;
  }
  return sat(s);
}
vec3 clockFace(vec2 p) {
  float r = length(p), a = atan(p.x, p.y);
  float tick = abs(fract(a / TAU * 12.0 + 0.5) - 0.5) / 12.0 * TAU * r;
  float ink = smoothstep(0.018, 0.008, tick) * step(0.36, r) * step(r, 0.45);
  float mt = abs(fract(a / TAU * 60.0 + 0.5) - 0.5) / 60.0 * TAU * r;
  ink = max(ink, smoothstep(0.007, 0.002, mt) * step(0.42, r) * step(r, 0.45));
  // 03:17, with a second hand that trembles instead of moving on.
  float hm = TAU * 17.0 / 60.0, hh = TAU * (3.0 + 17.0 / 60.0) / 12.0;
  float hs = TAU * (0.62 + 0.012 * sin(uTime * 6.3) * step(0.4, fract(uTime)));
  ink = max(ink, smoothstep(0.02, 0.012, sdSegment(p, vec2(0), 0.25 * vec2(sin(hh), cos(hh)))));
  ink = max(ink, smoothstep(0.014, 0.008, sdSegment(p, vec2(0), 0.38 * vec2(sin(hm), cos(hm)))));
  float red = smoothstep(0.008, 0.004, sdSegment(p, -0.08 * vec2(sin(hs), cos(hs)), 0.4 * vec2(sin(hs), cos(hs))));
  float dirt = 0.72 + 0.4 * fbm(p * 7.0);
  vec3 c = vec3(1.0, 0.76, 0.42) * dirt * (1.1 - 0.9 * r);
  c = mix(c, vec3(0.02), ink);
  return mix(c, vec3(0.45, 0.02, 0.01), red);
}
float lampPower(float k) {
  float p = 0.9 + 0.1 * flicker(k);
  // Under tension the second lamp starts to fail.
  float bad = step(0.5, noise(vec2(uTime * 7.0, k * 5.0)));
  return k == 1.0 ? p * mix(1.0, 0.25 + 0.75 * bad, sat(0.3 + uTension)) : p;
}
vec3 scene(vec2 uv) {
  float wide = sat(uRes.x / uRes.y);
  vec3 ro = vec3(-0.75 + 0.12 * sin(uTime * 0.17) + 0.18 * uPointer.x, 1.5 + 0.03 * sin(uTime * 0.31) + 0.08 * uPointer.y, 4.6 - 0.5 * sin(uTime * 0.06));
  vec3 ta = vec3(mix(-0.7, 0.35, wide), 1.42, -8.0);
  vec3 rd = cameraRay(uv, ro, ta, mix(0.75, 1.05, wide));

  float t = 0.1, m = 0.0;
  for (int i = 0; i < 72; i++) {
    vec2 h = map(ro + rd * t);
    if (h.x < 0.0012 * t) { m = h.y; break; }
    t += h.x * 0.92;
    if (t > 45.0) break;
  }
  float end = min(t, 45.0);
  vec3 trainPos = vec3(3.0, 0.75, -52.0 + 8.0 * sin(uTime * 0.05));
  float train = 0.75 + 0.25 * sin(uTime * 0.21) + 0.6 * uTension;
  vec3 warm = vec3(1.0, 0.55, 0.2), cold = vec3(0.62, 0.8, 1.0);

  vec3 col = vec3(0.0);
  if (m > 0.0) {
    vec3 p = ro + rd * t; vec2 e = vec2(0.003, 0);
    float d0 = map(p).x;
    vec3 n = normalize(vec3(map(p + e.xyy).x, map(p + e.yxy).x, map(p + e.yyx).x) - d0);
    vec3 alb = vec3(0.12); float gloss = 24.0, wet = 0.15;
    if (m == 1.0) {
      vec2 g = p.xz * vec2(1.1, 0.8); g.x += 0.5 * mod(floor(g.y), 2.0);
      vec2 f = abs(fract(g) - 0.5);
      float seam = smoothstep(0.5, 0.475, max(f.x, f.y));
      float tile = hash21(floor(g));
      alb = vec3(0.13, 0.125, 0.12) * (0.6 + 0.4 * tile) * (0.55 + 0.8 * fbm(p.xz * 5.0)) * (0.35 + 0.65 * seam);
      if (p.x > 0.72 && p.x < 0.98 && n.y > 0.5) alb = vec3(0.3, 0.22, 0.05) * (0.3 + noise(p.xz * 16.0));
      float puddle = smoothstep(0.42, 0.62, fbm(p.xz * 0.9 + 3.0));
      wet = n.y > 0.5 ? mix(0.25, 1.0, puddle) * (0.6 + 0.4 * seam) : 0.1;
      gloss = mix(18.0, 260.0, puddle);
      n = normalize(n + (1.0 - puddle) * 0.12 * vec3(noise(p.xz * 22.0) - 0.5, 0, noise(p.xz * 22.0 + 9.0) - 0.5)
        + puddle * 0.012 * vec3(sin(p.x * 30.0 + uTime * 2.0), 0, cos(p.z * 24.0 + uTime * 1.6)));
    } else if (m == 2.0) { alb = vec3(0.07, 0.065, 0.06) * (0.3 + 1.2 * noise(p.xz * 18.0)); }
    else if (m == 3.0) { alb = vec3(0.1, 0.06, 0.04); wet = n.y > 0.5 ? 2.2 : 0.2; gloss = 60.0; }
    else if (m == 4.0) { alb = vec3(0.035, 0.04, 0.042) * (0.6 + 0.8 * noise(p * 11.0)); wet = 0.6; gloss = 34.0; }
    else if (m == 5.0) {
      vec2 g = p.zy * vec2(2.4, 7.5); g.x += 0.5 * mod(floor(g.y), 2.0);
      vec2 f = abs(fract(g) - 0.5);
      float mortar = smoothstep(0.5, 0.44, f.x) * smoothstep(0.5, 0.38, f.y);
      alb = mix(vec3(0.05), vec3(0.16, 0.07, 0.045) * (0.5 + hash21(floor(g))), mortar) * (0.4 + fbm(p.zy * 2.0));
      if (p.x < -4.42) { alb = vec3(0.01); wet = 1.2; gloss = 90.0; }
    } else if (m == 8.0) { alb = vec3(0.085, 0.055, 0.035) * (0.4 + noise(p * vec3(30, 30, 3))); }

    float ao = sat(0.35 + 0.65 * map(p + n * 0.25).x / 0.25) * sat(0.4 + 0.6 * map(p + n * 0.07).x / 0.07);
    float grime = 0.5 + 0.5 * noise(p.xz * 3.0);
    col = alb * vec3(0.035, 0.05, 0.08) * ao * (0.5 + 0.5 * n.y);
    float near = floor((5.6 - p.z) / LAMP_GAP + 0.5);
    vec3 r = reflect(rd, n);
    for (int i = -1; i <= 1; i++) {
      float k = near + float(i);
      if (k < -0.5) continue;
      vec3 l = lampAt(k) - vec3(0, 0.12, 0), d = l - p; float d2 = dot(d, d); d /= sqrt(d2);
      float cone = smoothstep(-0.1, 0.45, d.y);
      float sh = i == 0 ? shadow(p + n * 0.02, l) : 1.0;
      vec3 li = warm * 13.0 * lampPower(k) * cone * sh / (0.6 + d2);
      col += li * (alb * sat(dot(n, d)) * ao + wet * grime * 0.12 * pow(sat(dot(r, d)), gloss));
    }
    // Rows of lamps mirrored in the wet ground.
    if (wet > 0.24 && n.y > 0.5) {
      float fres = 0.05 + 0.95 * pow(1.0 - sat(dot(n, -rd)), 4.0);
      for (int i = 0; i < 5; i++) col += warm * lampPower(float(i)) * wet * fres * 0.035 * scatter(p, r, lampAt(float(i)), 30.0);
      vec3 kd = CLOCK - p;
      col += vec3(1.0, 0.7, 0.35) * wet * fres * 0.5 * pow(sat(dot(r, normalize(kd))), 90.0);
    }
    vec3 td = normalize(trainPos - p);
    col += cold * train * (alb * 0.5 * sat(dot(n, td)) + wet * 0.35 * pow(sat(dot(r, td)), gloss * 0.7)) * smoothstep(-0.4, 0.5, p.x) * smoothstep(40.0, 6.0, -p.z);
    if (m == 6.0) col = n.z > 0.5 ? clockFace((p - CLOCK).xy) * 1.05 : vec3(0.02);
    if (m == 7.0) col = warm * 9.0 * lampPower(floor((5.6 - p.z) / LAMP_GAP + 0.5));
  }

  // Slow fog banks over the tracks, then the light they carry.
  float bank = 0.0;
  for (int i = 0; i < 5; i++) {
    float s = end * (float(i) + hash21(gl_FragCoord.xy + fract(uTime) * 17.0)) / 5.0;
    vec3 p = ro + rd * s;
    bank += noise(p * vec3(0.6, 1.1, 0.35) + vec3(uTime * 0.1, 0.0, uTime * 0.22)) * smoothstep(5.0, -1.0, p.y);
  }
  bank /= 5.0;
  float fog = 1.0 - exp(-end * (0.008 + 0.045 * bank));
  col = mix(col, vec3(0.007, 0.011, 0.019) * (1.2 - 0.5 * uTension), fog);
  for (int i = 0; i < 6; i++) {
    float k = float(i);
    col += warm * lampPower(k) * scatter(ro, rd, lampAt(k), end) * (i == 0 ? 0.003 : 0.02) * (0.15 + 1.5 * bank) * exp(-k * 0.16);
  }
  col += vec3(1.0, 0.7, 0.35) * 0.006 * scatter(ro, rd, CLOCK + vec3(0, 0, 0.3), end);
  vec3 td = normalize(trainPos - ro);
  float seen = smoothstep(length(trainPos - ro) - 3.0, length(trainPos - ro) - 1.0, max(end, step(44.0, end) * 90.0));
  float ang = acos(clamp(dot(rd, td), -1.0, 1.0));
  col += cold * train * ((0.0009 / (ang * ang + 0.00012)) * 0.3 * seen + 0.05 * exp(-ang * 7.0) * (0.3 + 1.6 * bank));
  // Fine rain, bright only where a lamp catches it.
  for (int i = 0; i < 2; i++) {
    float k = float(i);
    vec2 g = (uv + vec2(uv.y * 0.06, 0.0)) * vec2(46.0 + 30.0 * k, 3.0 + k);
    g.y += uTime * (7.0 + 3.0 * k) + hash11(floor(g.x) + k * 50.0) * 20.0;
    float drop = step(0.86, hash21(floor(g))) * smoothstep(0.5, 0.0, abs(fract(g.x) - 0.5) * 4.0) * smoothstep(0.0, 0.5, fract(g.y));
    col += drop * (0.008 + 0.22 * col);
  }
  return col;
}
`;
