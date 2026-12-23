// A river of ink at night. A folded paper boat carries a lantern through the mist.

// The boat, as triangles: classic folded hull with a raised centre fold.
const P = {
  bow: [0.86, 0.36, 0],
  stern: [-0.86, 0.36, 0],
  keelA: [0.42, -0.1, 0],
  keelB: [-0.42, -0.1, 0],
  leftA: [0.36, 0.2, 0.29],
  leftB: [-0.36, 0.2, 0.29],
  rightA: [0.36, 0.2, -0.29],
  rightB: [-0.36, 0.2, -0.29],
  peak: [0, 0.66, 0],
  foldA: [0.38, 0.06, 0],
  foldB: [-0.38, 0.06, 0],
};
const FACES = [
  ['bow', 'leftA', 'keelA'],
  ['bow', 'rightA', 'keelA'],
  ['stern', 'leftB', 'keelB'],
  ['stern', 'rightB', 'keelB'],
  ['leftA', 'leftB', 'keelA'],
  ['keelA', 'leftB', 'keelB'],
  ['rightA', 'rightB', 'keelA'],
  ['keelA', 'rightB', 'keelB'],
  ['peak', 'foldA', 'foldB'],
];
const vec = (v) => `vec3(${v.map((x) => x.toFixed(3)).join(',')})`;
const calls = FACES.map((face) => `  boatTri(o, d, ${face.map((k) => vec(P[k])).join(', ')}, h);`);

export default `
// Interleaved gradient noise hides the fog's sampling steps.
float dither() { return fract(fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588 * floor(mod(uTime * 60.0, 64.0)), vec2(0.06711056, 0.00583715)))) + 0.4 * hash21(gl_FragCoord.xy + fract(uTime) * 61.0)); }
const vec3 LAMP = vec3(0.0, 0.86, 0.0);
const vec3 INK_MOON = vec3(0.30, 0.42, 0.42);

struct BoatHit { float t; vec3 n; vec3 b; };
void boatTri(vec3 o, vec3 d, vec3 a, vec3 b, vec3 c, inout BoatHit h) {
  vec3 e1 = b - a, e2 = c - a, p = cross(d, e2), s = o - a;
  float inv = 1.0 / dot(e1, p);
  float u = dot(s, p) * inv; vec3 q = cross(s, e1);
  float v = dot(d, q) * inv, t = dot(e2, q) * inv;
  if (u >= 0.0 && v >= 0.0 && u + v <= 1.0 && t > 0.01 && t < h.t) { h.t = t; h.n = normalize(cross(e1, e2)); h.b = vec3(1.0 - u - v, u, v); }
}
vec3 boatPos() { return vec3(0.25 + 0.18 * sin(uTime * 0.13), 0.02 + 0.05 * sin(uTime * 1.05), -4.4 + 0.25 * sin(uTime * 0.09)); }
mat3 boatRot() {
  float yaw = 0.62 + 0.13 * sin(uTime * 0.19), roll = 0.075 * sin(uTime * 0.9), pitch = 0.06 * sin(uTime * 1.05 + 1.0);
  mat3 y = mat3(cos(yaw), 0, -sin(yaw), 0, 1, 0, sin(yaw), 0, cos(yaw));
  mat3 r = mat3(1, 0, 0, 0, cos(roll), sin(roll), 0, -sin(roll), cos(roll));
  mat3 z = mat3(cos(pitch), sin(pitch), 0, -sin(pitch), cos(pitch), 0, 0, 0, 1);
  return y * r * z;
}
BoatHit hitBoat(vec3 ro, vec3 rd, vec3 bp, mat3 m) {
  BoatHit h; h.t = 1e5; h.n = vec3(0, 1, 0); h.b = vec3(1);
  vec3 o = (ro - bp) * m, d = rd * m;
  vec3 c = vec3(0, 0.3, 0) - o; float along = dot(c, d);
  if (dot(c, c) - along * along > 0.95) return h;
${calls.join('\n')}
  if (dot(h.n, d) > 0.0) h.n = -h.n;
  return h;
}
vec3 shadeBoat(vec3 ro, vec3 rd, BoatHit h, mat3 m, vec3 bp) {
  vec3 p = (ro + rd * h.t - bp) * m, d = rd * m;
  vec3 l = LAMP - p; float r2 = dot(l, l); l = normalize(l);
  float fibre = 0.82 + 0.3 * noise(p * 45.0) * noise(p * 12.0);
  float lines = step(0.5, fract(p.y * 62.0)) * step(0.46, noise(vec2(p.x * 95.0 + p.z * 40.0, floor(p.y * 62.0))));
  vec3 alb = vec3(0.86, 0.78, 0.62) * fibre * (1.0 - 0.22 * lines);
  alb *= mix(0.15, 1.0, smoothstep(-0.04, 0.16, p.y + 0.05 * noise(p.xz * 9.0)));
  float edge = smoothstep(0.03, 0.0, min(h.b.x, min(h.b.y, h.b.z)));
  float nl = dot(h.n, l);
  // Lamp light also glows through the thin paper from the far side.
  float light = max(nl, 0.0) * 1.0 + max(-nl, 0.0) * 0.45 + 0.05;
  vec3 col = alb * vec3(1.0, 0.47, 0.15) * light * 0.62 / (0.20 + r2 * r2 * 1.3 + 0.3 * r2) * flicker(4.0);
  col += alb * INK_MOON * (0.05 + 0.16 * sat(dot(m * h.n, normalize(vec3(-0.5, 0.6, -0.4)))) + 0.10 * pow(1.0 - abs(dot(h.n, d)), 3.0));
  return col * (1.0 + 0.5 * edge);
}
float treeLine(float x, float seed, float amp) {
  float h = fbm(vec2(x * 1.6 + seed, seed)) * 0.7 + 0.3 * noise(vec2(x * 11.0, seed)) + 0.16 * noise(vec2(x * 43.0, seed)) + 0.12 * noise(vec2(x * 110.0, seed));
  return h * amp;
}
// Sky, moon, banks and their lanterns, as seen in any direction.
vec3 riverWorld(vec3 rd, float soft) {
  float y = rd.y, x = atan(rd.x, -rd.z);
  vec3 col = mix(vec3(0.035, 0.052, 0.058), vec3(0.006, 0.009, 0.016), smoothstep(0.0, 0.5, y));
  vec3 md = normalize(vec3(-0.36, 0.36, -1.0));
  float m = dot(rd, md), disc = smoothstep(0.99925 - soft * 0.004, 0.9994 + soft * 0.0006, m) * (1.0 - 0.5 * soft);
  float cloud = fbm(vec2(x * 3.0 + uTime * 0.012, y * 8.0));
  col += INK_MOON * (0.35 * pow(sat(m), 90.0) + 0.11 * pow(sat(m), 9.0)) * (0.5 + cloud);
  col += vec3(0.85, 0.9, 0.82) * disc * (0.35 + 0.5 * noise(rd.xy * 60.0)) * smoothstep(0.75, 0.35, cloud);
  col += vec3(0.6, 0.7, 0.8) * stars(vec2(x, y) * 3.0, 14.0) * smoothstep(0.1, 0.4, y) * 0.5;
  col *= 1.0 - 0.45 * smoothstep(0.4, 0.75, cloud) * (1.0 - disc);
  float far = 0.035 + treeLine(x, 3.0, 0.10) + 0.10 * smoothstep(0.1, 0.9, abs(x));
  float near = treeLine(x, 17.0, 0.20) * smoothstep(0.32, 0.95, abs(x + 0.06)) + 0.30 * smoothstep(0.42, 1.1, abs(x + 0.06));
  float mist = 0.55 + 0.45 * noise(vec2(x * 5.0 + uTime * 0.04, 2.0));
  col = mix(col, vec3(0.020, 0.030, 0.034) * mist, smoothstep(0.004, -0.004, y - far));
  // Lanterns along the far bank.
  for (int i = 0; i < 13; i++) {
    float k = float(i);
    float a = (k - 6.0) * 0.125 + 0.07 * (hash11(k + 2.0) - 0.5), h = 0.016 + 0.034 * hash11(k + 8.0);
    vec2 q = vec2(x - a, y - h);
    float g = dot(q, q);
    col += vec3(1.0, 0.42, 0.11) * flicker(k + 30.0) * (0.000020 / (g + 0.000014) + 0.000035 / (g + 0.0012));
  }
  col = mix(col, vec3(0.004, 0.006, 0.008), smoothstep(0.004, -0.004, y - near));
  return col;
}
float inkWaves(vec2 p, float detail) {
  float h = 0.0, a = 0.034; vec2 q = p * vec2(0.75, 1.0);
  for (int i = 0; i < 5; i++) {
    float f = float(i);
    h += a * (1.0 - abs(2.0 * noise(q + vec2(uTime * (0.18 + 0.09 * f), uTime * 0.22)) - 1.0)) * (f > 2.5 ? detail : 1.0);
    q = FBM_ROT * q * 1.95; a *= 0.47;
  }
  // Rings the boat leaves behind.
  vec3 b = boatPos(); float r = length((p - b.xz) * vec2(0.8, 1.0));
  h += 0.009 * sin(r * 15.0 - uTime * 3.4) * exp(-r * 0.75) * detail;
  return h;
}
vec3 scene(vec2 uv) {
  vec3 ro = vec3(-0.3 + 0.28 * sin(uTime * 0.08) + 0.25 * uPointer.x, 0.98 + 0.05 * sin(uTime * 0.5) + 0.12 * uPointer.y, 0.0);
  float portrait = smoothstep(1.0, 0.6, uRes.x / uRes.y);
  vec3 rd = cameraRay(uv, ro, vec3(0.12, 0.23, -4.4), 1.32 - 0.35 * portrait);
  vec3 bp = boatPos(); mat3 m = boatRot();
  vec3 lamp = bp + m * LAMP;

  BoatHit h = hitBoat(ro, rd, bp, m);
  float tw = rd.y < -0.001 ? (0.03 - ro.y) / rd.y : 1e5;
  vec3 col; float t;
  if (h.t < 1e4 && h.t < tw + 0.05) {
    t = h.t; col = shadeBoat(ro, rd, h, m, bp);
  } else if (tw < 200.0) {
    t = tw;
    vec3 p = ro + rd * t;
    float detail = exp(-t * 0.09), e = 0.012 + 0.004 * t;
    float c = inkWaves(p.xz, detail);
    float k = mix(1.0, 0.35, smoothstep(4.0, 30.0, t));
    vec3 n = normalize(vec3(k * (c - inkWaves(p.xz + vec2(e, 0), detail)), e, k * (c - inkWaves(p.xz + vec2(0, e), detail))));
    vec3 r = reflect(rd, n); r.y = abs(r.y);
    float fr = 0.035 + 0.965 * pow(1.0 - sat(dot(n, -rd)), 5.0);
    BoatHit rh = hitBoat(p, r, bp, m);
    vec3 refl = rh.t < 90.0 ? shadeBoat(p, r, rh, m, bp) * 1.4 : riverWorld(r, 1.0);
    // Lamp glitter: how close the reflected ray passes to the flame.
    vec3 tl = lamp - p; float al = max(dot(tl, r), 0.0);
    float miss = length(tl - r * al);
    refl += vec3(1.0, 0.46, 0.14) * (0.020 / (miss * miss + 0.004)) * flicker(4.0) * step(h.t, 1e6);
    vec3 ink = vec3(0.0016, 0.0022, 0.0045);
    ink += vec3(1.0, 0.4, 0.1) * 0.010 * sat(dot(n, normalize(tl))) / (0.3 + dot(tl, tl));
    col = ink + refl * (fr * 1.5 + 0.02);
    // Contact shade under the hull.
    col *= 0.35 + 0.65 * smoothstep(0.25, 0.85, length((p - bp) * m * vec3(0.72, 0.0, 1.5)));
  } else {
    t = 60.0; col = riverWorld(rd, 0.0);
  }

  // The lantern itself: a small paper cylinder on a stick.
  vec3 o = (ro - bp) * m, d = rd * m;
  vec2 dn = normalize(vec2(d.x, d.z)); float across = o.x * dn.y - o.z * dn.x;
  float ts = -dot(o.xz, dn) / length(d.xz); float ys = o.y + d.y * ts;
  float stick = smoothstep(0.013, 0.008, abs(across)) * step(0.6, ys) * step(ys, 1.04) * step(ts, t + 0.1);
  col = mix(col, vec3(0.10, 0.045, 0.015) * (1.0 + 2.0 * smoothstep(0.6, 0.76, ys)), stick);
  vec3 lo = o - LAMP;
  float A = dot(d.xz, d.xz), B = dot(lo.xz, d.xz), C = dot(lo.xz, lo.xz) - 0.0075;
  float disc = B * B - A * C;
  if (disc > 0.0) {
    float lt = (-B - sqrt(disc)) / A; vec3 lp = lo + d * lt;
    if (lt > 0.0 && lt < t + 0.2 && abs(lp.y) < 0.115) {
      float rib = 0.72 + 0.28 * smoothstep(0.0, 0.25, abs(fract(lp.y * 22.0) - 0.5));
      float hot = exp(-28.0 * dot(lp.xy + vec2(0, 0.03), lp.xy + vec2(0, 0.03)) * 2.0);
      col = vec3(1.0, 0.40, 0.09) * (0.55 + 2.3 * hot) * rib * flicker(4.0) * step(abs(lp.y), 0.104) + vec3(0.02, 0.01, 0.0);
      t = lt;
    }
  }
  // Mist hugging the water, plus the analytic glow of the lamp inside it.
  vec3 q = ro - lamp; float b = dot(q, rd), c2 = dot(q, q), s = 1.0 / sqrt(max(c2 - b * b, 0.0008));
  float air = s * (atan((t + b) * s) - atan(b * s));
  col += vec3(1.0, 0.42, 0.13) * air * 0.0055 * flicker(4.0);
  float dt = min(t, 26.0) / 14.0, st = dt * dither(), through = 1.0;
  vec3 fog = vec3(0.0);
  for (int i = 0; i < 14; i++) {
    vec3 p = ro + rd * st;
    float dens = 0.13 * exp(-max(p.y, 0.0) * 2.6) * smoothstep(0.35, 0.8, noise(vec3(p.x * 0.45 + uTime * 0.09, p.y * 1.4, p.z * 0.35 + uTime * 0.05)) + 0.12);
    vec3 tl = lamp - p;
    fog += through * dens * dt * (INK_MOON * 0.16 + vec3(1.0, 0.42, 0.13) * 0.30 / (0.35 + dot(tl, tl)));
    through *= exp(-dens * dt); st += dt;
  }
  col = col * through + fog;
  col *= 1.0 - 0.35 * uTension * smoothstep(0.2, 0.9, length(uv));
  return col * 1.35;
}
`;
