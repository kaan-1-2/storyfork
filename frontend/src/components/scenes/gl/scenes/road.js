// A road that no map has ever drawn: white, silent, and only as long as the lamp of the
// snowfall lets you see. The posts lean the way someone once walked.
export default `
float bend(float z) { return 0.85 * sin(z * 0.07 + 0.6) + 0.35 * sin(z * 0.19) - 0.48; }
float terrain(vec2 p) {
  float x = p.x - bend(p.y);
  float bank = smoothstep(1.35, 2.6, abs(x));
  float h = 0.012 * sin(p.y * 1.7 + x * 2.0);
  if (bank > 0.0) h += bank * (0.22 + 0.75 * noise(p * 0.33) + 0.22 * noise(p * 1.1));
  // Two shallow ruts, almost healed over.
  h -= 0.045 * (smoothstep(0.2, 0.0, abs(x - 0.55)) + smoothstep(0.2, 0.0, abs(x + 0.55)));
  if (abs(x) > 4.0) h += smoothstep(4.0, 16.0, abs(x)) * 1.8 * noise(p * 0.12 + 3.0);
  return h;
}
// Footprints lead away from you. There are none coming back.
float prints(vec2 p) {
  float x = p.x - bend(p.y) - 0.04;
  float k = floor(p.y / 0.62), s = mod(k, 2.0) * 2.0 - 1.0;
  vec2 f = vec2(x - 0.12 * s, p.y - (k + 0.5) * 0.62);
  return smoothstep(0.018, -0.02, length(f * vec2(1.0, 0.5)) - 0.055);
}
float height(vec2 p) { return terrain(p) - 0.05 * prints(p); }

vec2 posts(vec3 p) {
  const float GAP = 4.6;
  float cell = floor(p.z / GAP), mat = 1.0;
  float z = p.z - (cell + 0.5) * GAP;
  float cz = (cell + 0.5) * GAP;
  float s = mod(cell, 2.0) * 2.0 - 1.0;
  float h = hash11(cell + 71.0);
  float px = bend(cz) + s * (2.05 + 0.4 * h);
  float bound = length(vec2(p.x - px, z)) - 0.75;
  if (bound > 0.25) return vec2(bound, 1.0);
  vec3 q = vec3(p.x - px, p.y - terrain(vec2(px, cz)), z);
  vec3 a = q;
  a.xy *= rot((h - 0.5) * 0.3 + 0.04 * s);
  a.zy *= rot((hash11(cell + 33.0) - 0.4) * 0.25);
  float tall = 1.45 + 0.7 * h;
  float d = sdBox(a - vec3(0, tall * 0.5, 0), vec3(0.055, tall * 0.5, 0.055)) - 0.012 * noise(a * 14.0);
  // Every so often a crosspiece that points nowhere.
  if (h > 0.55) d = min(d, sdBox(a - vec3(-0.18 * s, tall * 0.82, 0.02), vec3(0.42, 0.075, 0.018)));
  float cap = length((a - vec3(0, tall + 0.015, 0)) * vec3(1.0, 1.7, 1.0)) - 0.095;
  if (h > 0.55) cap = min(cap, sdBox(a - vec3(-0.18 * s, tall * 0.82 + 0.09, 0.02), vec3(0.4, 0.012, 0.022)) - 0.012);
  if (cap < d) { d = cap; mat = 0.0; }
  return vec2(d, mat);
}
// A dead tree at the last bend before the fog.
float tree(vec3 p) {
  vec3 q = p - vec3(3.5, 0.6, -13.0);
  float bound = length(q - vec3(0, 2.6, 0)) - 3.3;
  if (bound > 0.8) return bound;
  q.x += 0.02 * sin(uTime * 0.7) * q.y;
  float d = 9.0, r = 0.2; float len = 1.65;
  vec3 a = q;
  for (int i = 0; i < 6; i++) {
    d = min(d, sdCapsule(a, vec3(0), vec3(0, len, 0), r) - 0.02 * noise(a * 6.0));
    a.y -= len * 0.86;
    a.x = abs(a.x + 0.05) - 0.02;
    a.xy *= rot(0.5 + 0.08 * float(i));
    a.xz *= rot(1.25);
    len *= 0.74; r *= 0.6;
  }
  return d * 0.75;
}
// Someone is standing on the road. They were further away before.
float stranger(vec3 p) {
  float z = -17.5 + 5.5 * uTension;
  vec3 q = p - vec3(bend(z) + 0.1, 0.0, z);
  float bound = length(q - vec3(0, 1.0, 0)) - 1.3;
  if (bound > 0.6) return bound;
  float coat = length(vec3(q.x, 0.0, q.z)) - mix(0.33, 0.15, sat(q.y / 1.5)) - 0.012 * sin(atan(q.z, q.x) * 7.0 + uTime * 0.6);
  coat = max(coat, max(q.y - 1.55, 0.05 - q.y)) * 0.8;
  vec3 h = q - vec3(0.02 * sin(uTime * 0.4), 1.72, 0);
  h.xy *= rot(0.2 * sin(uTime * 0.23));
  float head = length(h * vec3(1.15, 0.9, 1.0)) - 0.125;
  float arm = sdCapsule(vec3(abs(q.x), q.yz), vec3(0.17, 1.42, 0), vec3(0.25, 0.62, 0.02), 0.05);
  return smin(smin(coat, head, 0.09), arm, 0.05);
}
vec2 map(vec3 p) {
  vec2 r = vec2(p.y > 3.6 ? p.y - 3.2 : (p.y - height(p.xz)) * 0.7, 0.0);
  vec2 o = posts(p); if (o.x < r.x) r = o;
  float t = tree(p); if (t < r.x) r = vec2(t, 1.0);
  t = stranger(p); if (t < r.x) r = vec2(t, 2.0);
  return r;
}
vec3 normalAt(vec3 p, float k) {
  vec2 e = vec2(k, -k);
  return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x);
}
const vec3 GLOW = normalize(vec3(-0.05, 0.16, -1.0));
float shadow(vec3 p) {
  float s = 1.0, t = 0.07 + 0.02 * hash21(gl_FragCoord.xy);
  for (int i = 0; i < 12; i++) {
    float d = map(p + normalize(GLOW + vec3(0, 0.18, 0)) * t).x;
    s = min(s, 4.0 * (d + 0.02) / t);
    t += clamp(d, 0.08, 0.8);
    if (s < 0.02 || t > 7.0) break;
  }
  return sat(s);
}
// A pale, sunless brightness that sits exactly where the road ends.
vec3 air(vec3 rd) {
  float md = acos(clamp(dot(rd, GLOW), -1.0, 1.0));
  float drift = fbm(rd.xy * vec2(2.2, 4.5) + vec2(uTime * 0.03, -uTime * 0.012));
  vec3 cold = vec3(0.05, 0.064, 0.088), pale = vec3(0.37, 0.41, 0.46);
  vec3 c = mix(cold, pale, exp(-md * 3.3) * (0.7 + 0.55 * drift));
  c *= mix(1.0, 0.45, smoothstep(0.05, 0.65, rd.y));
  c *= 0.75 + 0.5 * drift;
  return c * mix(vec3(1.0), vec3(0.62, 0.52, 0.52), uTension);
}
float flakes(vec2 uv, float scale, float speed, float seed) {
  vec2 p = uv * scale;
  p += vec2(uTime * speed * 0.55 + 0.5 * sin(uTime * 0.35 + seed), uTime * speed);
  vec2 id = floor(p), h = hash22(id + seed);
  vec2 f = fract(p) - 0.2 - 0.6 * h;
  f += 0.1 * vec2(sin(uTime * (1.0 + h.x) + h.y * TAU), 0.0);
  float r = 0.03 + 0.06 * h.x;
  return smoothstep(r, r * 0.25, length(f)) * step(0.45, hash21(id + seed * 3.0));
}
vec3 scene(vec2 uv) {
  float walk = uTime * 0.8;
  vec3 ro = vec3(0.12 * sin(uTime * 0.17) + 0.22 * uPointer.x, 1.42 + 0.018 * sin(walk * 2.0) + 0.08 * uPointer.y, 1.2 - 0.7 * sin(uTime * 0.05));
  ro.x += bend(ro.z) + 0.15;
  vec3 ta = vec3(bend(-12.0) + 0.55, 1.25, -12.0);
  vec3 rd = cameraRay(uv, ro, ta, 1.05);
  vec3 fog = air(rd), col = fog;
  float t = 0.2, mat = -1.0;
  for (int i = 0; i < 64; i++) {
    if (rd.y > 0.0 && ro.y + rd.y * t > 6.2) break;
    vec2 d = map(ro + rd * t);
    if (d.x < 0.0011 * t) { mat = d.y; break; }
    t += min(d.x, 1.2);
    if (t > 27.0) break;
  }
  if (mat > -0.5) {
    vec3 p = ro + rd * t;
    vec3 n = normalAt(p, 0.003 + 0.0015 * t);
    float sh = shadow(p + n * 0.05);
    float ao = sat(0.3 + 0.7 * map(p + n * 0.4).x / 0.28) * sat(0.4 + 0.6 * map(p + n * 0.1).x / 0.07);
    vec3 l = normalize(GLOW + vec3(0, 0.18, 0));
    vec3 key = vec3(0.62, 0.66, 0.7) * mix(1.0, 0.6, uTension), amb = vec3(0.075, 0.098, 0.145);
    if (mat < 0.5) {
      float grain = noise(p.xz * 46.0) * 0.5 + noise(p.xz * 17.0) * 0.5;
      n = normalize(n + 0.24 * exp(-0.1 * t) * vec3(grain - 0.5, 0, noise(p.xz * 39.0 + 7.0) - 0.5));
      float dif = sat(dot(n, l) * 0.9 + 0.1);
      col = vec3(0.8, 0.84, 0.9) * (key * dif * sh * 0.95 + amb * ao * (0.7 + 0.5 * n.y));
      vec2 g = floor(p.xz * 130.0);
      float spark = pow(hash21(g), 60.0) * step(0.5, fract(hash21(g + 3.0) * 9.0 + uTime * 0.25 + rd.x * 9.0));
      col += key * spark * 1.3 * exp(-0.35 * t) * sh;
    } else if (mat < 1.5) {
      float grain = noise(p * vec3(34.0, 3.0, 34.0));
      col = vec3(0.075, 0.06, 0.05) * (0.35 + grain) * (key * sat(dot(n, l)) * sh + amb * 1.1 * ao);
      // Snow has been blown against one side of everything.
      float rime = smoothstep(0.35, 0.75, n.x * 0.5 + n.y * 0.7 + 0.45 * noise(p * 9.0));
      col = mix(col, vec3(0.7, 0.75, 0.82) * (amb * 1.5 + key * 0.18 * sh), rime * 0.75);
      col += key * 0.12 * pow(1.0 - sat(dot(n, -rd)), 3.0);
    } else {
      col = vec3(0.006, 0.006, 0.009) + key * 0.03 * pow(1.0 - sat(dot(n, -rd)), 3.0);
    }
    float dens = 0.0034 * t * t + 0.018 * t;
    dens *= 0.8 + 0.6 * noise(p * 0.35 + vec3(uTime * 0.16, 0, uTime * 0.1)) + 0.35 * uTension;
    // The tension keeps the figure just barely visible.
    if (mat > 1.5) dens *= 0.55;
    col = mix(fog, col, exp(-dens));
  }
  // Spindrift streaming across the road.
  float gy = (0.12 - ro.y) / rd.y;
  if (rd.y < 0.0 && gy < t + 2.0) {
    vec2 g = (ro + rd * gy).xz;
    float dr = fbm(g * vec2(0.55, 1.9) + vec2(-uTime * 0.85, uTime * 0.12));
    col = mix(col, vec3(0.3, 0.34, 0.4) * (1.0 - 0.4 * uTension), smoothstep(0.5, 0.78, dr) * 0.32 * exp(-0.06 * gy));
  }
  float snow = flakes(uv, 5.0, 0.95, 1.0) * 0.32 + flakes(uv, 10.0, 1.15, 5.0) * 0.5 + flakes(uv, 19.0, 1.35, 9.0) * 0.5 + flakes(uv, 34.0, 1.6, 14.0) * 0.4;
  col += snow * (fog * 0.5 + vec3(0.07, 0.08, 0.095));
  return col * 0.92;
}
`;
