// The last night in a grandmother's flat: her lamp, her armchair, the boxes, and the
// window that looks across to the other window.
export default `
const vec3 BULB = vec3(1.02, 1.36, 3.62);
float box(vec3 p, vec3 c, vec3 b, float a) { p -= c; p.xz *= rot(a); return sdBox(p, b - 0.01) - 0.01; }
float chair(vec3 p) {
  vec3 q = p - vec3(-0.75, 0.0, 2.75); q.xz *= rot(-2.45);
  float d = sdBox(q - vec3(0, 0.36, 0.02), vec3(0.34, 0.12, 0.34)) - 0.05;
  d = smin(d, sdBox(q - vec3(0, 0.50, 0.03), vec3(0.27, 0.035, 0.27)) - 0.06, 0.04);
  vec3 b = q - vec3(0.0, 0.78, -0.36); b.yz *= rot(0.16);
  float back = sdBox(b, vec3(0.30, 0.40, 0.05)) - 0.08;
  back -= 0.012 * sin(b.x * 21.0) * sin(b.y * 21.0) * step(0.0, b.z);
  d = smin(d, back, 0.05);
  vec3 a = vec3(abs(q.x) - 0.42, q.y - 0.56, q.z + 0.02);
  d = smin(d, sdBox(a, vec3(0.04, 0.16, 0.32)) - 0.07, 0.03);
  d = min(d, sdCapsule(vec3(abs(q.x), q.y, abs(q.z)), vec3(0.32, 0.2, 0.3), vec3(0.35, 0.0, 0.33), 0.028));
  // A cardigan over the arm.
  vec3 k = q - vec3(0.42, 0.66, 0.05);
  return min(d, sdBox(k, vec3(0.13, 0.10 + 0.02 * sin(k.z * 17.0), 0.17)) - 0.035 - 0.008 * sin(k.z * 40.0 + k.y * 9.0));
}
float slippers(vec3 p) {
  vec3 q = p - vec3(-0.42, 0.04, 2.12); q.xz *= rot(0.25); q.x = abs(q.x) - 0.075;
  float d = sdBox(q, vec3(0.02, 0.008, 0.10)) - 0.022;
  return min(d, max(length((q - vec3(0, 0.0, 0.045)) * vec3(1.0, 0.9, 0.62)) - 0.048, -q.y));
}
float table(vec3 p) {
  vec3 q = p - vec3(1.02, 0.0, 3.55);
  float d = max(abs(q.y - 0.78) - 0.018, length(q.xz) - 0.33) - 0.008;
  d = min(d, length(q.xz) - 0.028 - 0.03 * smoothstep(0.35, 0.0, abs(q.y - 0.4)));
  if (q.y > 0.7) d = max(d, q.y - 0.81);
  float a = atan(q.z, q.x); a = mod(a, TAU / 3.0) - PI / 3.0; float r = length(q.xz);
  return min(d, sdCapsule(vec3(r * cos(a), q.y, r * sin(a)), vec3(0.0, 0.16, 0), vec3(0.25, 0.02, 0), 0.02));
}
float lampBody(vec3 p) {
  vec3 q = p - vec3(BULB.x, 0.8, BULB.z); float r = length(q.xz);
  float d = max(r - 0.085 + 0.4 * q.y, abs(q.y - 0.03) - 0.03) - 0.006;
  d = min(d, max(r - 0.012 - 0.03 * smoothstep(0.09, 0.0, abs(q.y - 0.17)), abs(q.y - 0.22) - 0.22));
  return min(d, length(q - vec3(0.07, 0.36, -0.03)) - 0.009);
}
float shade_(vec3 p) {
  vec3 q = p - BULB - vec3(0, 0.02, 0); float r = length(q.xz);
  return max(abs(r - 0.175 + 0.42 * q.y) - 0.004, abs(q.y) - 0.125) * 0.9;
}
float room(vec3 p) {
  float wall = 4.0 - p.z;
  vec2 w = vec2(p.x - 0.12, p.y - 1.55);
  float hole = sdBox(w, vec2(0.62, 0.80));
  wall = max(wall, -max(hole, abs(p.z - 4.0) - 0.4));
  float frame = min(max(abs(hole + 0.03) - 0.035, abs(p.z - 4.12) - 0.045), max(max(min(abs(w.x) - 0.026, abs(w.y - 0.26) - 0.02), hole), abs(p.z - 4.12) - 0.03));
  frame = min(frame, max(abs(hole - 0.05) - 0.05, abs(p.z - 3.99) - 0.022));
  float sill = sdBox(p - vec3(0.12, 0.72, 3.96), vec3(0.76, 0.02, 0.15));
  float side = 2.6 - abs(p.x + 0.1);
  float d = min(min(wall, frame), min(sill, side));
  d = min(d, min(p.y + 0.002 * noise(p.xz * 20.0), 3.0 - p.y));
  return min(d, max(3.965 - p.z, p.y - 0.12));
}
float curtain(vec3 p) {
  float s = abs(p.x - 0.12) - 0.86;
  float folds = 0.035 * sin(p.x * 46.0 + 1.5 * sin(p.y * 1.7)) + 0.010 * sin(p.x * 91.0);
  float sway = 0.025 * sin(uTime * 0.6 + p.y * 1.5) * smoothstep(2.4, 0.4, p.y);
  float d = max(max(abs(p.z - 3.86 - folds - sway) - 0.008, abs(s) - 0.15 - 0.04 * smoothstep(1.2, 0.2, p.y)), abs(p.y - 1.42) - 1.12) * 0.55;
  return min(d, sdCapsule(p, vec3(-1.05, 2.56, 3.86), vec3(1.29, 2.56, 3.86), 0.016));
}
float boxes(vec3 p) {
  float d = box(p, vec3(1.95, 0.26, 2.35), vec3(0.36, 0.26, 0.30), 0.18);
  d = min(d, box(p, vec3(1.98, 0.72, 2.38), vec3(0.30, 0.20, 0.25), -0.12));
  d = min(d, box(p, vec3(1.40, 0.19, 1.75), vec3(0.27, 0.19, 0.22), 0.5));
  d = min(d, box(p, vec3(-1.95, 0.30, 1.75), vec3(0.32, 0.30, 0.34), -0.25));
  vec3 q = p - vec3(1.40, 0.42, 1.75); q.xz *= rot(0.5);                       // open flaps
  vec3 f = vec3(abs(q.x) - 0.27, q.y, q.z); f.xy *= rot(-0.7);
  return min(d, sdBox(f - vec3(0.09, 0, 0), vec3(0.09, 0.004, 0.21)));
}
float map(vec3 p) {
  float d = min(room(p), curtain(p));
  d = min(d, min(chair(p), slippers(p)));
  d = min(d, min(table(p), min(lampBody(p), shade_(p))));
  return min(d, boxes(p));
}
vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.0025, 0); float d = map(p);
  return normalize(vec3(map(p + e.xyy), map(p + e.yxy), map(p + e.yyx)) - d);
}
float solid(vec3 p) { float d = min(chair(p), min(table(p), boxes(p))); return min(d, min(curtain(p), min(slippers(p), room(p)))); }
float shadow(vec3 p, vec3 to) {
  vec3 l = to - p; float far = length(l); l /= far; float s = 1.0, t = 0.03;
  for (int i = 0; i < 26; i++) {
    float d = solid(p + l * t); s = min(s, 11.0 * d / t); t += clamp(d, 0.025, 0.28);
    if (s < 0.01 || t > far - 0.12) break;
  }
  return sat(s);
}
float signal() {
  float t = uFlashAge >= 0.0 ? uFlashAge : mod(uTime - 10.0, 12.0), s = 0.0;
  for (int i = 0; i < 3; i++) { float k = 0.35 + 1.05 * float(i); s += smoothstep(k, k + 0.06, t) * smoothstep(k + 0.6, k + 0.5, t); }
  return s;
}
// What there is to see through the window: a wet night and the wall opposite.
vec3 outside(vec3 ro, vec3 rd) {
  vec2 q = (ro + rd * ((11.0 - ro.z) / max(rd.z, 0.05))).xy;
  vec3 wall = vec3(0.022, 0.025, 0.036) * (0.5 + fbm(q * 2.0)) * smoothstep(-2.0, 5.0, q.y + 2.0);
  vec2 g = vec2(mod(q.x + 0.75, 1.5) - 0.75, mod(q.y + 0.4, 2.3) - 1.15), id = floor(vec2((q.x + 0.75) / 1.5, (q.y + 0.4) / 2.3));
  float w = smoothstep(0.02, -0.02, sdBox(g, vec2(0.36, 0.6)));
  float me = (id.x == 0.0 && id.y == 0.0) ? signal() : 0.0;
  float other = step(0.90, hash21(id + 4.0));
  vec3 pane = vec3(0.008, 0.011, 0.02) + vec3(1.0, 0.62, 0.28) * (me * 2.6 * (1.0 - 0.9 * smoothstep(0.03, -0.02, min(length(g - vec2(0.12, 0.1)) - 0.12, sdBox(g - vec2(0.12, -0.4), vec2(0.14, 0.34)) - 0.08))) + other * 0.16);
  vec3 c = mix(wall, pane * (0.8 + 0.2 * step(0.03, abs(g.x))), w);
  c += vec3(1.0, 0.6, 0.28) * me * 0.22 * exp(-dot(g, g) * 0.9);
  if (q.y > 6.2) c = vec3(0.03, 0.035, 0.055) + 0.03 * fbm(q * 0.5);
  return c;
}
vec3 scene(vec2 uv) {
  float glide = sin(uTime * 0.07);
  vec3 ro = vec3(0.45 + 0.38 * glide + 0.12 * uPointer.x, 1.38 + 0.04 * sin(uTime * 0.11) + 0.07 * uPointer.y, 0.15 + 0.12 * sin(uTime * 0.05));
  vec3 ta = vec3(0.14, 1.12, 3.6);
  vec3 rd = cameraRay(uv, ro, ta, 0.98);
  float t = 0.1;
  for (int i = 0; i < 110; i++) {
    vec3 q = ro + rd * t; if (q.z > 4.35) break;
    float d = map(q); if (d < 0.0009 * t + 0.0003) break; t += d * 0.85;
  }
  vec3 p = ro + rd * t, col;
  float fire = (0.94 + 0.06 * noise(vec2(uTime * 3.0, 2.0))) * mix(1.0, 0.35 + 0.65 * step(0.32, noise(vec2(uTime * 6.0, 4.0))), uTension * 0.8);
  vec3 warm = vec3(1.0, 0.57, 0.25) * fire;
  float glassZ = 4.12;
  if (p.z > 4.3) {
    col = outside(ro, rd);
    vec2 g = (ro + rd * ((glassZ - ro.z) / rd.z)).xy;
    // Raindrops run down the pane, and the lamp is reflected in it.
    float run = smoothstep(0.62, 0.9, noise(vec2(g.x * 34.0 + 1.5 * noise(vec2(g.y * 5.0, 2.0)), g.y * 2.2 + uTime * 0.3)));
    vec2 k = g * 30.0, ki = floor(k); vec2 kh = hash22(ki); float bead = smoothstep(0.24, 0.06, length(fract(k) - 0.25 - 0.5 * kh)) * step(0.62, kh.x);
    col += vec3(0.10, 0.12, 0.17) * (0.22 * run + 0.30 * bead) + warm * 0.05 * bead;
    vec2 m = g - vec2(BULB.x - 0.42, BULB.y); col += warm * 0.10 * exp(-dot(m, m) * 26.0);
  } else {
    vec3 n = normalAt(p), alb; float gloss = 0.03;
    float dc = chair(p), db = boxes(p), dt = table(p), dl = lampBody(p), dsh = shade_(p), dcu = curtain(p), dsl = slippers(p), dr = room(p);
    float m = min(min(min(dc, db), min(dt, dl)), min(min(dsh, dcu), min(dsl, dr)));
    float thin = 0.0;
    if (m == dr) {
      if (n.y > 0.7 && p.y < 0.1) {
        float pl = floor(p.x / 0.13); float g = noise(vec2(p.x * 55.0, p.z * 2.6 + pl * 7.0));
        alb = mix(vec3(0.17, 0.085, 0.036), vec3(0.28, 0.15, 0.065), hash11(pl)) * (0.55 + 0.7 * g);
        alb *= smoothstep(0.0, 0.035, abs(fract(p.x / 0.13) - 0.5) * -1.0 + 0.5); gloss = 0.35;
        vec2 ru = abs(p.xz - vec2(-0.1, 2.35)); // carpet
        if (ru.x < 1.1 && ru.y < 0.78) {
          float bd = min(1.1 - ru.x, 0.78 - ru.y); vec2 k = abs(fract(p.xz * 3.6) - 0.5);
          alb = mix(vec3(0.20, 0.025, 0.02), vec3(0.42, 0.28, 0.13), smoothstep(0.03, 0.0, abs(k.x + k.y - 0.36)) * 0.8 + step(abs(bd - 0.12), 0.025));
          alb *= 0.55 + 0.7 * noise(p.xz * 120.0); gloss = 0.0;
        }
      } else if (p.z > 3.9 && (abs(sdBox(vec2(p.x - 0.12, p.y - 1.55), vec2(0.62, 0.80)) - 0.02) < 0.09 || p.z > 4.04) || p.y < 0.13) { alb = vec3(0.46, 0.42, 0.35) * (0.7 + 0.4 * noise(p * 30.0)); gloss = 0.1; }
      else {
        vec2 q = abs(p.x) > 2.4 ? p.zy : p.xy;
        vec2 k = vec2(mod(q.x, 0.24) - 0.12, mod(q.y + 0.16 * mod(floor(q.x / 0.24), 2.0), 0.32) - 0.16);
        float leaf = smoothstep(0.012, 0.0, abs(length(k * vec2(1.6, 1.0)) - 0.075)) + smoothstep(0.02, 0.0, length(k) - 0.018);
        alb = mix(vec3(0.27, 0.25, 0.17), vec3(0.37, 0.30, 0.17), leaf * 0.7) * (0.65 + 0.55 * fbm(q * 2.5));
        // Paler places where the pictures used to hang.
        float pale = smoothstep(0.01, -0.01, min(sdBox(q - vec2(-1.55, 1.75), vec2(0.24, 0.31)), sdBox(q - vec2(-2.05, 1.62), vec2(0.13, 0.17))));
        alb = mix(alb, vec3(0.50, 0.44, 0.30), pale * step(3.9, p.z) * 0.6);
        // Thousands of pencil strokes beside the window.
        vec2 s = q - vec2(1.36, 1.62);
        if (abs(s.x) < 0.17 && abs(s.y) < 0.28 && p.z > 3.9) alb *= 1.0 - 0.6 * step(abs(fract(s.x * 42.0) - 0.5), 0.13) * step(abs(fract(s.y * 17.0) - 0.5), 0.33) * step(0.16, fract(s.x * 8.4));
      }
    } else if (m == dc) {
      alb = vec3(0.15, 0.21, 0.13) * (0.6 + 0.6 * noise(p * 70.0)); vec3 q = p - vec3(-0.75, 0, 2.75); q.xz *= rot(-2.45);
      if (q.x > 0.26 && q.y > 0.5 && abs(q.z - 0.05) < 0.25) alb = vec3(0.34, 0.08, 0.09) * (0.5 + 0.6 * step(0.4, fract(q.y * 60.0)));
      if (p.y < 0.17) alb = vec3(0.10, 0.05, 0.02);
    } else if (m == db) { alb = vec3(0.36, 0.23, 0.12) * (0.65 + 0.5 * noise(p * vec3(9.0, 50.0, 9.0))); alb = mix(alb, vec3(0.52, 0.42, 0.26), step(abs(fract(p.x * 1.55 + 0.03) - 0.5), 0.045) * step(0.5, n.y)); }
    else if (m == dt) { alb = vec3(0.17, 0.075, 0.03) * (0.6 + 0.7 * noise(vec2(p.x * 8.0, p.z * 60.0))); gloss = 0.5; }
    else if (m == dl) { alb = vec3(0.45, 0.30, 0.10); gloss = 1.4; }
    else if (m == dsl) alb = vec3(0.36, 0.13, 0.15) * (0.6 + 0.5 * noise(p * 90.0));
    else if (m == dcu) { alb = vec3(0.40, 0.33, 0.24) * (0.7 + 0.3 * noise(p.xy * 60.0)); thin = 0.35; }
    else alb = vec3(0.5, 0.36, 0.2);
    float ao = sat(0.25 + map(p + n * 0.05) / 0.065) * sat(0.4 + map(p + n * 0.28) / 0.42);
    vec3 l = BULB - p; float r2 = dot(l, l); l /= sqrt(r2);
    // The shade lets light out above and below, and only a glow through its cloth.
    float cone = smoothstep(0.25, 0.62, abs(l.y)) + 0.20;
    float sh = shadow(p + n * 0.012, BULB);
    float dif = sat(dot(n, l)) + thin * sat(-dot(n, l)) * 0.6;
    col = alb * warm * dif * sh * cone * 2.7 / (0.12 + r2);
    col += gloss * warm * pow(sat(dot(reflect(rd, n), l)), 40.0) * sh * 0.8 / (0.3 + r2);
    col += alb * warm * (0.055 + 0.05 * sat(-n.y) + 0.05 * sat(n.y)) * ao * (1.0 + 1.0 / (0.5 + r2));
    // A little of the night, and every signal, falls in through the window.
    vec3 wl = vec3(0.12, 1.7, 4.3) - p; float w2 = dot(wl, wl); wl /= sqrt(w2);
    col += alb * (vec3(0.05, 0.075, 0.13) * 1.6 + vec3(1.0, 0.6, 0.3) * signal() * 0.35) * sat(dot(n, wl)) * sat(-wl.z * -1.0) * 1.2 / (0.5 + w2 * 0.4) * ao;
    if (m == dsh) col = vec3(1.0, 0.55, 0.22) * fire * (0.75 + 0.55 * exp(-pow((p.y - BULB.y) * 9.0, 2.0))) * (0.85 + 0.15 * noise(p * 80.0));
  }
  // Dust floats through the light of the lamp.
  vec3 lb = BULB - ro; float al = clamp(dot(lb, rd), 0.0, t), mm = length(lb - rd * al);
  col += warm * 0.010 / (mm * mm + 0.045);
  for (int i = 0; i < 18; i++) {
    float k = float(i), z = hash11(k + 3.0);
    vec2 c = vec2(fract(hash11(k) + 0.02 * sin(uTime * 0.13 + k)) * 1.7 - 0.85, fract(hash11(k + 8.0) + uTime * 0.006 * (0.5 + z)) - 0.5);
    col += warm * 0.35 * smoothstep(0.0022 + 0.002 * z, 0.0, length(uv - c)) * exp(-mm * 1.3);
  }
  return col * 1.3;
}
`;
