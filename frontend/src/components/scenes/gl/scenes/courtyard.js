// The inner courtyard of an old apartment building on a wet night, seen from one of its
// windows. Straight across, a lamp goes on and off three times. Then it waits.
export default `
const vec3 ROOM = vec3(4.0, 12.5, 9.0); // half width, height, depth
const vec2 PITCH = vec2(2.0, 2.9);
float signal() {
  float t = uFlashAge >= 0.0 ? uFlashAge : mod(uTime - 8.6, 11.0), s = 0.0;
  for (int i = 0; i < 3; i++) { float k = 0.35 + 1.05 * float(i); s += smoothstep(k, k + 0.07, t) * smoothstep(k + 0.6, k + 0.5, t); }
  return s;
}
// Which wall a point belongs to: x runs along it, y up, z out of it into the yard.
vec3 toWall(vec3 p, out float wall) {
  float side = ROOM.x - abs(p.x), back = ROOM.z - p.z;
  if (back < side) { wall = 0.0; return vec3(p.x, p.y, back); }
  wall = sign(p.x); return vec3(p.z - 1.0, p.y, side);
}
vec2 cellOf(vec2 q) { return floor(q / PITCH + vec2(0.5, 0.0)); }
vec2 inCell(vec2 q) { return vec2(q.x - floor(q.x / PITCH.x + 0.5) * PITCH.x, mod(q.y, PITCH.y) - 1.55); }
float facade(vec3 w, float wall) {
  vec2 c = inCell(w.xy), id = cellOf(w.xy);
  float hole = sdBox(c, vec2(0.46, 0.74));
  float d = max(w.z, -max(hole, -w.z - 0.24) );
  d = max(w.z, -max(hole, abs(w.z) - 0.22));
  d = min(d, sdBox(vec3(c.x, c.y + 0.80, w.z), vec3(0.58, 0.05, 0.13)));                          // sill
  float trim = max(abs(hole - 0.06) - 0.045, abs(w.z) - 0.035); d = min(d, trim);
  float bars = min(abs(c.x) - 0.022, abs(c.y - 0.22) - 0.022);
  d = min(d, max(max(bars, hole), abs(w.z + 0.17) - 0.025));
  float h = hash21(id + wall * 17.0);
  if (h > 0.45) {                                                                                   // shutters, one of them hanging loose
    float a = 0.10 + 0.5 * step(0.85, h);
    vec3 s = vec3(abs(c.x) - 0.52, c.y, w.z - 0.03); s.xz *= rot(-a);
    d = min(d, sdBox(s - vec3(0.25, 0, 0), vec3(0.24, 0.74, 0.018)) - 0.004 * step(0.5, fract(c.y * 11.0)));
  } else if (h < 0.10) d = min(d, sdBox(vec3(c.x, c.y + 1.14, w.z - 0.18), vec3(0.36, 0.24, 0.18)) - 0.02);
  d = min(d, sdBox(vec3(0.0, mod(w.y, PITCH.y) - 0.06, w.z), vec3(9.0, 0.07, 0.09)));              // a ledge at each floor
  float px = mod(w.x + 1.0, 4.0) - 2.0 ; d = min(d, length(vec2(px, w.z - 0.09)) - 0.06);          // drainpipe
  return d;
}
vec3 basket() { float s = 0.5 + 0.5 * sin(uTime * 0.09); return vec3(0.15 + 0.02 * sin(uTime * 0.8), 6.55, mix(2.7, 7.2, s)); }
float sag(float z) { float near = max(4.6 - z, 0.0); return 7.12 - 0.36 * (1.0 - pow((z - 4.6) / 4.6, 2.0)) - 0.052 * near * near; }
float laundry(vec3 p) {
  float d = length(vec2(p.x - 0.15, p.y - sag(p.z))) - 0.0055;
  vec3 b = p - basket(); b.y -= sag(basket().z) - 7.05; b.xy *= rot(0.05 * sin(uTime * 0.9));
  float r = length(b.xz), bowl = max(abs(r - 0.20 - 0.18 * b.y) - 0.016, abs(b.y) - 0.13);
  d = min(d, bowl); d = min(d, max(r - 0.2, abs(b.y + 0.12) - 0.012));
  d = min(d, length(vec2(length(b.xy) - 0.24, b.z)) - 0.012 + step(b.y, 0.1) * 0.1);
  return min(d, length(b - vec3(0.02, 0.03, 0.0)) - 0.12);
}
float clothes(vec3 p) {
  // Forgotten washing on a second line, lower down.
  float x = p.x + 0.5, k = clamp(floor(x / 0.85 + 0.5), -3.0, 3.0);
  vec3 q = vec3(x - k * 0.85, p.y - 4.35, p.z - 6.2 - 0.06 * sin(p.y * 5.0 + uTime * 1.1 + k * 2.0) * (4.35 - p.y));
  float h = 0.36 + 0.25 * hash11(k + 4.0);
  float d = sdBox(q + vec3(0.0, h, 0.0), vec3(0.24 + 0.08 * hash11(k + 9.0), h, 0.008)) - 0.008;
  return min(d * 0.7, length(vec2(p.y - 4.36, p.z - 6.2)) - 0.009);
}
float map(vec3 p) {
  float wall; vec3 w = toWall(p, wall);
  float d = p.y < ROOM.y ? facade(w, wall) : length(vec2(w.z, p.y - ROOM.y));
  d = min(d, sdBox(vec3(0.0, p.y - ROOM.y, w.z), vec3(9.0, 0.16, 0.22)));
  d = min(d, p.y - 0.02 * noise(p.xz * 5.0));
  if (abs(p.x - 0.15) < 0.7) d = min(d, laundry(p)); else d = min(d, abs(p.x - 0.15) - 0.35);
  return min(d, clothes(p));
}
vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.003, 0); float d = map(p);
  return normalize(vec3(map(p + e.xyy), map(p + e.yxy), map(p + e.yyx)) - d);
}
bool special(vec2 id, float wall) { return wall == 0.0 && id.x == 0.0 && id.y == 2.0; }
float litness(vec2 id, float wall) {
  if (special(id, wall)) return signal();
  float h = hash21(id * 1.7 + wall * 31.0 + 5.0);
  return step(0.86, h) * (1.0 - 0.55 * uTension);
}
// A room behind the glass, painted at its own depth.
vec3 roomBehind(vec2 c, vec3 rd, vec2 id, float wall, float amount) {
  vec2 r = wall == 0.0 ? vec2(rd.x, rd.y) / max(rd.z, 0.2) : vec2(rd.z, rd.y) / max(abs(rd.x), 0.2);
  vec2 q = c + r * 0.7;
  float h = hash21(id + wall * 7.0 + 2.0);
  vec3 warm = mix(vec3(1.0, 0.56, 0.22), vec3(1.0, 0.72, 0.42), h);
  vec3 col = warm * (0.55 + 0.35 * noise(q * vec2(9.0, 0.6))) * smoothstep(1.4, 0.2, length(q - vec2(0.2 * h, 0.1)));
  float drape = smoothstep(0.26, 0.31, abs(c.x)) ;
  col = mix(col, warm * vec3(0.55, 0.30, 0.22) * (0.5 + 0.5 * sin(c.x * 70.0)), drape * 0.8);
  if (special(id, wall)) {
    vec2 l = q - vec2(-0.12, -0.42);
    col *= 0.7; col += vec3(1.0, 0.7, 0.36) * 3.0 * smoothstep(0.02, -0.02, sdBox(l - vec2(0, 0.12), vec2(0.13 - 0.35 * (l.y - 0.12), 0.09)));
    float man = min(length((q - vec2(0.16, 0.18)) * vec2(1.15, 1.0)) - 0.105, sdBox(q - vec2(0.17, -0.42), vec2(0.13, 0.36)) - 0.09);
    col *= 1.0 - 0.94 * smoothstep(0.03, -0.02, man);
  }
  return col * amount * 1.5;
}
vec3 scene(vec2 uv) {
  vec3 ro = vec3(0.35 + 0.12 * sin(uTime * 0.12) + 0.25 * uPointer.x, 7.0 + 0.05 * sin(uTime * 0.4) + 0.2 * uPointer.y, -1.2);
  vec3 ta = vec3(0.0, 6.4 + 0.2 * sin(uTime * 0.05), 9.0);
  vec3 rd = cameraRay(uv, ro, ta, 0.86);
  float t = 0.9, far = 34.0;
  for (int i = 0; i < 120; i++) {
    vec3 q = ro + rd * t; if (q.y > ROOM.y + 0.4) { t = far; break; }
    float d = map(q); if (d < 0.0012 * t) break;
    t += d * 0.8; if (t > far) { t = far; break; }
  }
  // Low clouds hold the light of the city.
  float cl = fbm(rd.xz / max(rd.y, 0.08) * 1.3 + vec2(uTime * 0.02, 0.0));
  vec3 sky = mix(vec3(0.020, 0.024, 0.040), vec3(0.085, 0.060, 0.055), cl * cl * 1.4);
  vec3 col = sky, p = ro + rd * t;
  float sig = signal();
  vec3 lampPos = vec3(0.0, 2.0 * PITCH.y + 1.4, ROOM.z - 0.1);
  if (t < far) {
    vec3 n = normalAt(p); float wall; vec3 w = toWall(p, wall); vec2 id = cellOf(w.xy), c = inCell(w.xy);
    float stain = fbm(vec2(w.x * 1.1 + wall * 9.0, w.y * 0.45)), fine = fbm(w.xy * 7.0);
    vec3 plaster = mix(vec3(0.30, 0.24, 0.17), vec3(0.22, 0.20, 0.19), stain) * (0.45 + 0.8 * fine);
    float peel = smoothstep(0.60, 0.64, fbm(w.xy * 1.3 + wall * 4.0));
    vec2 br = vec2(w.x / 0.26 + 0.5 * mod(floor(w.y / 0.085), 2.0), w.y / 0.085), f = abs(fract(br) - 0.5);
    plaster = mix(plaster, vec3(0.20, 0.085, 0.05) * (0.5 + 0.8 * hash21(floor(br))) * smoothstep(0.5, 0.42, max(f.x, f.y)) + 0.02, peel);
    plaster *= 0.55 + 0.45 * smoothstep(0.0, 0.8, abs(c.y + 1.2) + 0.5 * noise(vec2(w.x * 9.0, w.y * 0.6)));   // rain streaks under sills
    vec3 alb = plaster; float wet = 0.25; vec3 em = vec3(0.0);
    bool glass = w.z < -0.17 && sdBox(c, vec2(0.46, 0.74)) < 0.0;
    float h = hash21(id + wall * 17.0);
    if (laundry(p) < 0.01) { alb = vec3(0.42, 0.27, 0.12) * (0.5 + 0.7 * noise(p * 60.0)); }
    else if (clothes(p) < 0.01) alb = mix(vec3(0.42, 0.42, 0.44), vec3(0.10, 0.17, 0.36), step(0.6, hash11(floor((p.x + 0.5) / 0.85 + 0.5) + 3.0)));
    else if (p.y < 0.08) { alb = vec3(0.07, 0.07, 0.075) * (0.5 + fbm(p.xz * 3.0)); wet = 1.2; }
    else if (w.z > 0.015 && sdBox(c, vec2(1.02, 0.74)) < 0.02 && h > 0.45) alb = mix(vec3(0.05, 0.10, 0.09), vec3(0.12, 0.09, 0.06), hash21(id + 3.0)) * (0.6 + 0.6 * step(0.5, fract(c.y * 11.0)));
    float ao = sat(0.3 + map(p + n * 0.15) / 0.2) * sat(0.35 + map(p + n * 0.7) / 0.9);
    float open_ = sat(0.25 + p.y / ROOM.y);
    col = alb * (vec3(0.085, 0.10, 0.155) * (0.45 + 0.55 * n.y) * open_ + vec3(0.05, 0.045, 0.05)) * ao;
    vec3 moon = normalize(vec3(-0.45, 0.75, -0.5));
    col += alb * vec3(0.20, 0.25, 0.36) * sat(dot(n, moon)) * smoothstep(2.0, 11.0, p.y + 1.6 * p.x) * ao;
    // The lamp that signals, and the lit rooms around it, spill over the walls.
    vec3 l = lampPos + vec3(0, 0, -0.5) - p; float r2 = dot(l, l);
    col += vec3(1.0, 0.58, 0.26) * sig * alb * (0.25 + sat(dot(n, l / sqrt(r2)))) * 3.2 / (0.6 + r2) * ao;
    for (int i = -1; i <= 1; i++) {
      vec2 k = id + vec2(0.0, float(i)); float on = litness(k, wall);
      if (on > 0.01) { vec2 dd = w.xy - vec2(k.x * PITCH.x, k.y * PITCH.y + 1.5); col += vec3(1.0, 0.55, 0.24) * on * alb * 0.55 * exp(-dot(dd, dd) * 0.9) * (0.3 + 0.7 * sat(-n.y + 0.4 + w.z * 3.0)); }
    }
    if (glass) {
      float on = litness(id, wall);
      vec3 rr = reflect(rd, n); float fr = 0.06 + 0.7 * pow(1.0 - sat(dot(-rd, n)), 4.0);
      vec3 refl = mix(vec3(0.03, 0.04, 0.06), sky, sat(rr.y * 2.0 + 0.4));
      float drops = 0.6 * smoothstep(0.6, 0.95, noise(vec2(c.x * 30.0, c.y * 4.0 + uTime * 0.4)));
      col = vec3(0.004, 0.005, 0.008) + refl * fr * 2.0 + drops * 0.012;
      if (on > 0.01) col += roomBehind(c, rd, id, wall, on) * (0.85 + 0.3 * drops);
      // Somebody is standing at one of the dark windows. Only when it is late in the story.
      float who = step(0.93, hash21(id * 2.3 + wall)) * smoothstep(0.45, 0.8, uTension);
      float man = min(length(c - vec2(0.02, 0.12)) - 0.1, sdBox(c - vec2(0.02, -0.45), vec2(0.12, 0.36)) - 0.08);
      col += who * vec3(0.03, 0.04, 0.055) * smoothstep(0.02, -0.02, man) * (1.0 - on);
    } else {
      vec3 hv = reflect(rd, n);
      col += wet * vec3(0.05, 0.06, 0.09) * pow(sat(hv.y), 3.0) * (0.3 + 0.9 * smoothstep(0.4, 0.7, fine)) * open_;
      if (p.y < 0.08) { vec3 m = lampPos - p; float a = max(dot(m, hv), 0.0); float d2 = length(m - hv * a); col += vec3(1.0, 0.58, 0.26) * sig * 0.10 / (d2 * d2 * 0.6 + 0.12); }
    }
  }
  // Mist in the shaft, brightened by the lamp.
  float al = clamp(dot(lampPos - ro, rd), 0.0, t), m = length(ro + rd * al - lampPos);
  col += vec3(1.0, 0.55, 0.24) * sig * 0.030 / (m * m + 0.12) * (0.6 + 0.8 * fbm(uv * 3.0 + uTime * 0.05));
  float air = 1.0 - exp(-t * 0.018); col = mix(col, vec3(0.030, 0.034, 0.052) * (0.7 + 0.6 * fbm(uv * 2.5 + vec2(uTime * 0.03, 0.0))), air);
  // Fine rain in three depths, catching whatever light there is.
  for (int i = 0; i < 3; i++) {
    float k = float(i), s = 16.0 + 14.0 * k;
    vec2 r = uv * rot(0.05) * vec2(s, s * 0.075) + vec2(k * 7.0, uTime * (2.3 - 0.35 * k));
    vec2 g = floor(r); r.x += hash11(g.y) ; g = floor(r); vec2 f = fract(r) - 0.5; float h = hash21(g + k * 31.0);
    float streak = smoothstep(0.045, 0.0, abs(f.x + 0.4 * (h - 0.5))) * smoothstep(0.5, 0.1, abs(f.y)) * step(0.62, h);
    col += streak * (vec3(0.10, 0.125, 0.17) + vec3(1.0, 0.6, 0.3) * sig * 0.22 * exp(-dot(uv, uv) * 9.0)) * (0.55 - 0.13 * k);
  }
  return col * 1.9;
}
`;
