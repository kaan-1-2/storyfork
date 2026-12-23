// At the bottom of the well: wet stone, a rope ladder in a shaft of silver light, moving
// water with caustics, and walls that swell and relax like a throat.
export default `
const float RAD = 2.3;
float breathing(float y) { return (0.05 + 0.09 * uTension) * sin(uTime * 0.95 - y * 0.7); }

float stones(vec3 p, out float seed) {
  float a = atan(p.x, -p.z);
  float row = p.y / 0.46 + 0.1 * noise(vec2(a * 3.0, 2.0));
  float r = floor(row);
  float col = a * 2.865 + 0.5 * mod(r, 2.0) + 0.35 * (hash11(r + 40.0) - 0.5);
  vec2 id = vec2(mod(floor(col), 18.0), r);
  vec2 f = vec2(fract(col) - 0.5, fract(row) - 0.5);
  seed = hash21(id + 3.0);
  vec2 q = abs(f) - vec2(0.36, 0.33) + 0.05 * (seed - 0.5);
  float d = length(max(q + 0.08, 0.0)) - 0.12;
  float h = smoothstep(0.1, -0.09, d);
  return h * (0.13 + 0.09 * seed);
}
float ladder(vec3 p) {
  p -= vec3(0.55, 0.0, -1.15);
  p.x += 0.07 * sin(uTime * 0.6 + p.y * 0.5); p.z += 0.05 * sin(uTime * 0.43 + p.y * 0.7);
  p.xz *= rot(0.35 + 0.12 * sin(uTime * 0.31));
  float cut = 0.5 - p.y;
  float twist = 0.007 * sin(p.y * 70.0 + atan(p.z, abs(p.x) - 0.25) * 2.0);
  float ropes = length(vec2(abs(p.x) - 0.25, p.z)) - 0.026 - twist;
  vec3 q = p; q.y = mod(q.y, 0.52) - 0.26;
  q.y += 0.05 * p.x * sin(floor(p.y / 0.52) * 2.1);
  float rung = sdCapsule(q, vec3(-0.31, 0, 0), vec3(0.31, 0, 0), 0.03);
  return max(min(ropes, rung), cut) * 0.8;
}
float door(vec3 p) {
  vec2 q = vec2(p.x + 0.95, p.y);
  float arch = max(length(q - vec2(0, 0.75)) - 0.58, -10.0);
  return max(min(arch, sdBox(q - vec2(0, 0.2), vec2(0.58, 0.55))), p.z + 1.2);
}
float map(vec3 p) {
  float s;
  float wall = RAD + breathing(p.y) - length(p.xz);
  if (wall < 0.32) wall -= stones(p, s) + 0.05 * noise(p * 5.0); else wall -= 0.24;
  wall = max(wall, -door(p));
  vec2 lq = p.xz - vec2(0.55, -1.15); float lb = length(lq) - 0.55;
  return min(wall * 0.8, lb > 0.15 ? lb : ladder(p));
}
float march(vec3 ro, vec3 rd, float far, int steps) {
  float t = 0.03;
  for (int i = 0; i < 80; i++) {
    if (i >= steps) break;
    float d = map(ro + rd * t);
    if (d < 0.0015 * t + 0.0005) return t;
    t += d; if (t > far) return -1.0;
  }
  return t;
}
float caustic(vec2 p) {
  float t = uTime * 0.55;
  p += 0.35 * vec2(noise(p * 1.6 + t), noise(p * 1.6 - t + 9.0));
  float a = abs(noise(p * 3.2 + vec2(t, -t * 0.6)) - 0.5);
  float b = abs(noise(p * 4.1 - vec2(t * 0.8, t * 0.5) + 5.0) - 0.5);
  return pow(1.0 - sat((a + b) * 1.9), 7.0) * 2.2;
}
// Silver light falls from the mouth of the well in a slightly wandering column.
float beam(vec3 p) {
  vec2 c = vec2(0.45 + 0.05 * sin(uTime * 0.2), -0.95) + vec2(-0.05, 0.03) * p.y;
  float r = length(p.xz - c);
  float gaps = 0.55 + 0.9 * noise(vec3(p.xz * 3.0 + p.y * 0.1, uTime * 0.13));
  return smoothstep(1.05, 0.12, r) * gaps;
}
vec3 shade(vec3 p, vec3 rd) {
  vec2 e = vec2(0.004, 0);
  float d = map(p);
  vec3 n = normalize(vec3(map(p + e.xyy), map(p + e.yxy), map(p + e.yyx)) - d);
  // Pitted, chiselled surface: too fine for the ray march, so it only bends the normal.
  vec3 g = p * 19.0; float n0 = noise(g) + 0.5 * noise(g * 2.7);
  n = normalize(n - 0.34 * (vec3(noise(g + vec3(0.3, 0, 0)) + 0.5 * noise(g * 2.7 + vec3(0.8, 0, 0)), noise(g + vec3(0, 0.3, 0)) + 0.5 * noise(g * 2.7 + vec3(0, 0.8, 0)), noise(g + vec3(0, 0, 0.3)) + 0.5 * noise(g * 2.7 + vec3(0, 0, 0.8))) - n0));
  float ao = sat(0.25 + 1.5 * map(p + n * 0.13) / 0.13 * 0.5) * sat(0.4 + 1.2 * map(p + n * 0.4));
  if (length(p.xz) > RAD + 0.3) return vec3(0.0004);
  float s; float h = stones(p, s);
  bool rope = ladder(p) < 0.012;
  float grime = fbm(p.xy * 2.6 + p.z);
  vec3 alb = mix(vec3(0.10, 0.115, 0.125), vec3(0.22, 0.23, 0.225), s) * (0.45 + grime);
  alb = mix(alb, vec3(0.035, 0.075, 0.035), smoothstep(0.42, 0.7, noise(p * 2.1 + 3.0)) * smoothstep(3.4, 0.3, p.y) * 0.85);
  alb *= (0.4 + 0.6 * smoothstep(0.0, 0.07, h)) * (0.6 + 0.55 * n0);
  if (rope) alb = vec3(0.17, 0.125, 0.075) * (0.35 + 0.9 * noise(p * vec3(40.0, 16.0, 40.0)));
  float dim = 1.0 - 0.45 * uTension;
  vec3 silver = vec3(0.62, 0.78, 1.0) * dim;
  // The bright column acts as a tall lamp standing in the middle of the shaft.
  vec3 src = vec3(0.4, clamp(p.y + 0.8, 1.0, 9.0), -0.8);
  vec3 l = src - p; float r2 = dot(l, l); l = normalize(l);
  vec3 refl = reflect(rd, n);
  float wet = rope ? 0.05 : 0.12 + 0.9 * smoothstep(0.42, 0.72, noise(vec2(atan(p.x, -p.z) * 8.0, p.y * 0.55 + uTime * 0.22)));
  vec3 c = alb * silver * (sat(dot(n, l)) * 1.7 / (0.5 + r2) + 0.045 + 0.22 * sat(n.y));
  c += silver * pow(sat(dot(refl, l)), 22.0) * wet * 0.8 / (0.6 + r2);
  c += silver * pow(sat(dot(refl, normalize(vec3(0.1, 1.0, 0.1)))), 9.0) * wet * 0.10;
  c += alb * silver * beam(p) * sat(n.y + 0.35) * 2.6;
  // Light thrown back up by the water.
  float ca = caustic(vec2(atan(p.x, -p.z) * RAD, p.y * 1.2));
  c += alb * vec3(0.45, 0.85, 1.0) * ca * exp(-p.y * 0.95) * 1.5 * dim * sat(0.5 - n.y);
  return c * ao;
}
float wave(vec2 p) {
  float h = 0.5 * noise(p * 2.3 + uTime * 0.35) + 0.3 * noise(p * 5.0 - uTime * 0.5);
  // Rings from falling drops.
  for (int i = 0; i < 4; i++) {
    float k = float(i), tt = uTime * 0.42 + k * 0.27, n = floor(tt), f = fract(tt);
    vec2 c = (hash22(vec2(n, k * 7.0)) - 0.5) * vec2(2.4, 2.0) + vec2(0.0, -0.4);
    float r = length(p - c) - f * 1.7;
    h += 0.5 * sin(r * 34.0) * exp(-r * r * 60.0) * (1.0 - f) * (1.0 - f);
  }
  return h;
}
vec3 scene(vec2 uv) {
  vec3 ro = vec3(-0.15 + 0.16 * sin(uTime * 0.13) + 0.14 * uPointer.x, 1.35 + 0.05 * sin(uTime * 0.31) + 0.08 * uPointer.y, 1.75);
  vec3 rd = cameraRay(uv, ro, vec3(0.05 + 0.1 * uPointer.x, 1.95 + 0.05 * sin(uTime * 0.2), -2.0), 0.72 - 0.08 * uTension);
  float t = march(ro, rd, 11.0, 60);
  if (t < 0.0) t = 14.0;
  float tw = rd.y < 0.0 ? -ro.y / rd.y : 1e5;
  vec3 col; float end = min(t, tw);
  if (tw < t) {
    vec3 p = ro + rd * tw;
    vec2 e = vec2(0.02, 0); float h = wave(p.xz);
    vec3 n = normalize(vec3(-(wave(p.xz + e.xy) - h) * 1.7, 1.0, -(wave(p.xz + e.yx) - h) * 1.7));
    vec3 r = reflect(rd, n); r.y = abs(r.y);
    float fr = 0.05 + 0.95 * pow(1.0 - sat(dot(-rd, n)), 4.0);
    float tr = march(p + vec3(0, 0.02, 0), r, 7.0, 24);
    vec3 mirror = tr > 0.0 ? shade(p + r * tr, r) : vec3(0.0);
    float b = beam(p);
    mirror += vec3(0.62, 0.78, 1.0) * pow(sat(dot(r, normalize(vec3(0.05, 1.0, -0.12)))), 40.0) * (0.25 + 2.5 * b);
    // The shallow floor, lit by caustics.
    vec2 fl = p.xz + rd.xz * 0.35 + n.xz * 0.12;
    vec3 bed = vec3(0.018, 0.034, 0.038) * (0.4 + fbm(fl * 3.0)) + vec3(0.22, 0.5, 0.58) * caustic(fl * 1.1) * (0.05 + 0.75 * b);
    col = mix(bed * (1.0 - 0.4 * uTension), mirror, fr) * smoothstep(-3.0, -1.7, p.z - 0.25 * abs(p.x));
  } else col = shade(ro + rd * t, rd);

  // Haze glowing inside the column of light, with motes falling through it.
  float dt = min(end, 7.0) / 16.0, s = dt * hash21(gl_FragCoord.xy + fract(uTime) * 57.0);
  float glow = 0.0;
  for (int i = 0; i < 16; i++) {
    vec3 p = ro + rd * s;
    glow += beam(p) * (0.35 + noise(p * 1.7 + vec3(0, uTime * 0.16, 0))) * dt * smoothstep(-0.5, 5.0, p.y + 1.5);
    s += dt;
  }
  col = col * exp(-end * 0.05) + vec3(0.55, 0.74, 1.0) * glow * 0.17 * (1.0 - 0.5 * uTension);
  for (int i = 0; i < 12; i++) {
    float k = float(i), f = fract(hash11(k) + uTime * (0.02 + 0.02 * hash11(k + 5.0)));
    vec2 c = vec2(0.13 + 0.42 * (hash11(k + 9.0) - 0.5) + 0.02 * sin(uTime * 0.6 + k), 0.55 - 0.85 * f) - uPointer * 0.01;
    float g = length(uv - c);
    col += vec3(0.6, 0.8, 1.0) * 0.0000022 / (g * g + 0.000003) * sin(f * PI);
  }
  // Something in the doorway looks back once the reader is frightened.
  vec3 ep = vec3(-1.0 + 0.03 * sin(uTime * 0.5), 0.98, -2.5);
  vec3 to = ep - ro; float along = dot(to, rd);
  if (uTension > 0.35 && t > along - 0.4) {
    vec3 q = ro + rd * along - ep; q.x = abs(q.x) - 0.075;
    float open = smoothstep(0.35, 0.9, uTension) * step(0.07, abs(sin(uTime * 0.37))) * smoothstep(-0.3, 0.4, sin(uTime * 0.23));
    col += vec3(0.8, 0.95, 1.0) * open * smoothstep(0.022, 0.01, length(q.xy * vec2(1.0, 1.6))) * 0.8;
  }
  return col * 1.35;
}
`;
