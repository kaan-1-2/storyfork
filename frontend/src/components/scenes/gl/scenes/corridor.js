// A corridor of the ship, long after everybody has gone to sleep. Something is knocking on
// the outer door at the far end: two slow, three quick.
export default `
const float CELL = 2.6;
const float END = 17.0;
float section(vec2 q) {
  vec2 a = abs(q - vec2(0.0, 1.25));
  return min(min(1.4 - a.x, 1.25 - a.y), (2.12 - a.x - a.y) * 0.7071);
}
float knock() {
  // In time with the story when it speaks of the knocking.
  float t = uKnockAge >= 0.0 ? uKnockAge + 1.85 : mod(uTime, 9.0), k = 0.0;
  k += exp(-14.0 * abs(t - 2.0)) + exp(-14.0 * abs(t - 2.9));
  k += exp(-16.0 * abs(t - 3.8)) + exp(-16.0 * abs(t - 4.13)) + exp(-16.0 * abs(t - 4.46));
  return k;
}
float power(float cell) {
  float h = hash11(cell + 3.0);
  float bad = step(0.72 - 0.3 * uTension, h);
  float buzz = step(0.35, noise(vec2(uTime * (7.0 + 5.0 * h), cell * 7.0)));
  return mix(1.0, 0.12 + 0.7 * buzz, bad) * (0.94 + 0.06 * sin(uTime * 40.0 + h * 9.0));
}
float seams(vec3 p) {
  vec2 g = vec2(mod(p.z + 0.65, 1.3) - 0.65, mod(p.y + 0.12, 0.74) - 0.37);
  return min(0.65 - abs(g.x), 0.37 - abs(g.y));
}
float pipes(vec3 p) {
  vec2 a = vec2(abs(p.x), p.y);
  float d = length(a - vec2(1.12, 1.98)) - 0.055;
  d = min(d, length(a - vec2(0.98, 2.13)) - 0.035);
  float z = mod(p.z, 0.9) - 0.45;
  d = min(d, max(length(a - vec2(1.12, 1.98)) - 0.08, abs(z) - 0.03));
  return d;
}
float door(vec3 p) {
  vec3 q = p - vec3(0.0, 1.2, END);
  float r = length(q.xy);
  float d = max(abs(q.z) - 0.12, r - 1.02);
  d = min(d, length(vec2(r - 1.08, q.z + 0.08)) - 0.11);
  vec3 w = q + vec3(0.0, 0.0, 0.26); w.xy *= rot(0.35 + 0.02 * knock());
  d = min(d, length(vec2(length(w.xy) - 0.3, w.z)) - 0.032);
  d = min(d, sdCapsule(w, vec3(-0.3, 0, 0), vec3(0.3, 0, 0), 0.022));
  d = min(d, sdCapsule(w, vec3(0, -0.3, 0), vec3(0, 0.3, 0), 0.022));
  float a = atan(q.y, q.x); a = mod(a + PI / 8.0, PI / 4.0) - PI / 8.0;
  d = min(d, length(vec3(r * cos(a) - 0.84, r * sin(a), q.z + 0.12)) - 0.045);
  return min(d, max(-q.z, 0.0) + max(0.0, 1.0 - r) * 0.5 + 0.06);
}
float map(vec3 p) {
  float s = section(p.xy);
  float wall = s;
  if (s < 0.25) {
    float g = seams(p);
    wall = s - 0.035 * smoothstep(0.0, 0.025, g) - 0.012 * smoothstep(0.1, 0.13, g) * step(0.55, hash21(floor(vec2((p.z + 0.65) / 1.3, (p.y + 0.12) / 0.74))));
  }
  float z = mod(p.z, CELL) - CELL * 0.5;
  float rib = max(s - 0.2, abs(z) - 0.13) - 0.015;
  rib = max(rib, -(length(vec2(z, mod(p.y, 0.5) - 0.25)) - 0.07));
  float d = min(wall, rib);
  d = min(d, pipes(p));
  float rail = length(vec2(abs(p.x) - 1.22, p.y - 0.95)) - 0.028;
  d = min(d, rail);
  // Someone's cup, left on the floor by the wall.
  vec3 c = p - vec3(-0.72, 0.075, 5.4);
  float cup = max(length(c.xz) - 0.05 - 0.1 * c.y, abs(c.y) - 0.06);
  cup = max(cup, -max(length(c.xz) - 0.042 - 0.1 * c.y, -c.y - 0.045));
  return min(min(d, cup), door(p));
}
float march(vec3 ro, vec3 rd, float far, int steps) {
  float t = 0.03;
  for (int i = 0; i < 96; i++) {
    if (i >= steps) break;
    float d = map(ro + rd * t);
    if (d < 0.0012 * t + 0.0004) break;
    t += d * 0.92; if (t > far) return far;
  }
  return t;
}
vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.0025, 0); float d = map(p);
  return normalize(vec3(map(p + e.xyy), map(p + e.yxy), map(p + e.yyx)) - d);
}
vec3 shade(vec3 p, vec3 rd, vec3 n, bool full) {
  float grime = fbm(vec2(p.z * 1.7 + p.x, p.y * 2.3 + p.x * 1.3));
  float scratch = noise(vec2(p.z * 3.0, p.y * 70.0)) * noise(vec2(p.z * 60.0, p.y * 9.0));
  vec3 alb = mix(vec3(0.20, 0.215, 0.23), vec3(0.32, 0.325, 0.32), hash21(floor(vec2((p.z + 0.65) / 1.3, (p.y + 0.12) / 0.74))));
  alb *= 0.45 + 0.8 * grime; alb += 0.05 * scratch;
  float metal = 0.35;
  if (pipes(p) < 0.01) { alb = vec3(0.30, 0.19, 0.11) * (0.5 + grime); metal = 0.7; }
  if (length(vec2(abs(p.x) - 1.22, p.y - 0.95)) < 0.04) { alb = vec3(0.42, 0.30, 0.10); metal = 0.5; }
  float isDoor = step(END - 0.6, p.z);
  if (isDoor > 0.5) {
    alb = mix(vec3(0.24, 0.045, 0.03), vec3(0.16), smoothstep(0.45, 0.6, grime)) * 1.1;
    float r = length(p.xy - vec2(0.0, 1.2));
    alb = mix(alb, vec3(0.5, 0.38, 0.06) * step(0.5, fract((p.x + p.y) * 3.0)) + 0.02, smoothstep(0.02, 0.0, abs(r - 1.1) - 0.07));
  }
  if (length(p - vec3(-0.72, 0.075, 5.4)) < 0.13) { alb = vec3(0.7, 0.68, 0.62); metal = 0.1; }
  if (n.y > 0.8 && p.y < 0.1) alb = vec3(0.10, 0.105, 0.11) * (0.5 + 0.7 * grime);
  // Frost creeps out of the joints of an unheated ship.
  float frost = smoothstep(0.05, 0.0, seams(p)) * 0.5 + smoothstep(0.55, 0.8, noise(p * 5.0) * 0.6 + noise(p * 21.0) * 0.5) * 0.5;
  alb = mix(alb, vec3(0.5, 0.58, 0.64), frost * 0.55 * (1.0 - isDoor * 0.6));
  float rough = mix(24.0, 90.0, grime);
  float ao = sat(0.25 + map(p + n * 0.09) / 0.12) * sat(0.4 + map(p + n * 0.35) / 0.5);
  vec3 c = alb * vec3(0.010, 0.013, 0.018);
  float base = floor(p.z / CELL + 0.5);
  for (int i = -1; i <= 1; i++) {
    float k = base + float(i);
    if (k < 0.0 || k * CELL > END - 0.5) continue;
    vec3 lp = vec3(clamp(p.x, -0.28, 0.28), 2.4, k * CELL + clamp(p.z - k * CELL, -0.5, 0.5));
    vec3 l = lp - p; float r2 = dot(l, l); l /= sqrt(r2);
    vec3 e = vec3(0.72, 0.88, 1.0) * power(k) * 0.95 / (0.35 + r2);
    float dif = sat(dot(n, l)) * sat(l.y * 1.4 + 0.1);
    float sp = pow(sat(dot(reflect(rd, n), l)), rough) * (0.4 + metal);
    c += e * (alb * dif + sp * 0.35);
  }
  vec3 rl = vec3(0.0, 2.32, END - 0.5) - p; float rr = dot(rl, rl); rl /= sqrt(rr);
  float pulse = 0.35 + 0.65 * sat(knock()) + 0.3 * uTension;
  c += vec3(1.0, 0.10, 0.04) * pulse * 1.5 / (0.3 + rr) * (alb * sat(dot(n, rl)) + 0.3 * pow(sat(dot(reflect(rd, n), rl)), rough));
  return c * ao;
}
vec3 emission(vec3 p) {
  float k = floor(p.z / CELL + 0.5), z = p.z - k * CELL;
  if (p.y > 2.35 && k > -0.5 && k * CELL < END - 0.5) {
    float m = smoothstep(0.02, 0.0, sdBox(vec2(p.x, z), vec2(0.3, 0.5)));
    float tubes = 0.4 + 0.8 * smoothstep(0.06, 0.02, abs(abs(p.x) - 0.14));
    return vec3(0.72, 0.88, 1.0) * m * power(k) * 3.2 * tubes;
  }
  return vec3(0.0);
}
vec3 scene(vec2 uv) {
  float walk = 1.4 + 4.6 * (0.5 - 0.5 * cos(uTime * 0.055));
  float bob = 0.012 * sin(uTime * 1.3);
  vec3 ro = vec3(0.16 * sin(uTime * 0.13) + 0.14 * uPointer.x, 1.32 + bob + 0.08 * uPointer.y, walk);
  vec3 ta = vec3(0.04 * sin(uTime * 0.21), 1.2, walk + 5.0);
  vec3 rd = cameraRay(uv, ro, ta, 0.82);
  float far = 24.0, t = march(ro, rd, far, 96);
  vec3 p = ro + rd * t, n = normalAt(p);
  vec3 glow = emission(p);
  vec3 col = shade(p, rd, n, true) + glow;
  if (n.y > 0.8 && p.y < 0.12) {
    // The polished floor holds the lamps upside down.
    vec3 r = reflect(rd, normalize(n + 0.02 * vec3(noise(p.xz * 30.0) - 0.5, 0.0, noise(p.xz * 30.0 + 9.0) - 0.5)));
    float t2 = march(p + n * 0.02, r, 14.0, 34);
    vec3 q = p + n * 0.02 + r * t2;
    vec3 rc = emission(q) + shade(q, r, normalAt(q), false);
    float fr = 0.10 + 0.75 * pow(1.0 - sat(-rd.y), 4.0);
    col += rc * fr * (0.5 + 0.6 * smoothstep(0.3, 0.7, fbm(p.xz * 2.0)));
  }
  // Cold air: every lamp has its own halo in it.
  for (int i = 0; i < 7; i++) {
    float k = float(i); vec3 l = vec3(0.0, 2.2, k * CELL) - ro;
    float al = clamp(dot(l, rd), 0.0, t), m = length((l - rd * al) * vec3(0.7, 1.0, 0.7));
    col += vec3(0.45, 0.68, 0.95) * power(k) * 0.0038 / (m * m + 0.05) * smoothstep(0.0, 1.0, al);
  }
  vec3 l = vec3(0.0, 2.32, END - 0.5) - ro; float al = clamp(dot(l, rd), 0.0, t), m = length(l - rd * al);
  col += vec3(1.0, 0.12, 0.05) * 0.012 * (0.35 + sat(knock()) + 0.3 * uTension) / (m * m + 0.02);
  float mist = 1.0 - exp(-t * 0.02);
  col = mix(col, vec3(0.03, 0.045, 0.06), mist);
  // Breath hangs in front of the face, and dust is shaken loose by the knocking.
  col += vec3(0.5, 0.6, 0.7) * 0.02 * fbm(uv * 4.0 + vec2(0.0, -uTime * 0.12)) * smoothstep(0.0, -0.5, uv.y) * (0.5 + 0.5 * sin(uTime * 1.1));
  for (int i = 0; i < 16; i++) {
    float k = float(i), z = 1.0 + 3.0 * hash11(k + 2.0);
    vec2 c = vec2((hash11(k) - 0.5) * 2.0, fract(hash11(k + 7.0) - uTime * 0.018 * (1.0 + hash11(k + 4.0))) - 0.5);
    c.x += 0.02 * sin(uTime * 0.4 + k);
    col += vec3(0.6, 0.75, 0.9) * 0.12 * smoothstep(0.0035 / z + 0.001, 0.0, length(uv - c));
  }
  return col * 1.25;
}
`;
