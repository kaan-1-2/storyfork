// A lighthouse in a storm: its beam sweeps through rain above a heavy, breaking sea.
export default `
// Interleaved gradient noise hides the fog's sampling steps.
float dither() { return fract(fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588 * floor(mod(uTime * 60.0, 64.0)), vec2(0.06711056, 0.00583715)))) + 0.4 * hash21(gl_FragCoord.xy + fract(uTime) * 61.0)); }
const vec3 TOWER = vec3(1.7, 0.0, -11.0);
const float LAMP_Y = 5.45;

float swell(vec2 p, int octaves) {
  float h = 0.0, a = 0.42; float f = 0.23; vec2 q = p + vec2(0.0, uTime * 0.5);
  float t = uTime * 0.85;
  for (int i = 0; i < octaves; i++) {
    vec2 w = q * f + vec2(t * 0.32, t * 0.21) + 0.55 * noise(q * f * 0.8 + float(i) * 7.0);
    float c = 1.0 - abs(2.0 * noise(w) - 1.0);
    h += a * c * c;
    q = FBM_ROT * q; f *= 2.05; a *= 0.46;
  }
  return h * (0.85 + 0.4 * uTension) - 0.2;
}
float rocks(vec3 p) {
  vec3 q = p - TOWER;
  float r = length(q * vec3(0.72, 1.15, 0.9) - vec3(0, -0.35, 0)) - 1.75;
  r = min(r, length((q - vec3(-2.7, -0.3, 1.1)) * vec3(0.8, 1.0, 1.0)) - 0.85);
  r = min(r, length((q - vec3(-4.1, -0.45, 0.2)) * vec3(0.9, 1.1, 1.0)) - 0.62);
  r = min(r, length((q - vec3(2.9, -0.4, 0.6)) * vec3(0.8, 1.0, 1.0)) - 1.05);
  if (r > 0.8) return r - 0.45;
  vec3 s = p * 1.25;
  // Ridged layers give fractured, wet stone.
  float n = abs(noise(s + vec3(0.0, s.y * 0.8, 0.0)) - 0.5) * 0.9 + abs(noise(s * 2.6) - 0.5) * 0.42 + noise(s * 7.0) * 0.07;
  return (r - 0.42 + n) * 0.62;
}
float tower(vec3 p, out float part) {
  vec3 q = p - TOWER; float r = length(q.xz);
  part = 0.0;
  float d = max((r - mix(0.62, 0.36, sat((q.y - 0.8) / 4.2))) * 0.98, max(q.y - 5.0, 0.4 - q.y));
  float gallery = max(r - 0.56, abs(q.y - 5.02) - 0.05);
  float rail = max(abs(r - 0.53) - 0.012, min(abs(q.y - 5.28) - 0.012, max(abs(q.y - 5.17) - 0.11, abs(fract(atan(q.z, q.x) * 16.0 / TAU) - 0.5) * 0.2 - 0.012)));
  float cap = max((r - 0.37 + (q.y - 5.8) * 0.85) * 0.75, 5.78 - q.y);
  cap = min(cap, length(q - vec3(0, 6.24, 0)) - 0.065);
  float bars = max(abs(r - 0.29) - 0.014, max(abs(q.y - 5.42) - 0.38, abs(fract(atan(q.z, q.x) * 8.0 / TAU) - 0.5) * 0.225 - 0.014));
  float metal = min(min(gallery, rail), min(cap, bars));
  // A keeper's cottage leans against the foot of the tower.
  vec3 c = q - vec3(-1.12, 1.15, 0.15);
  float house = sdBox(c, vec3(0.5, 0.36, 0.38));
  house = min(house, max(dot(vec2(abs(c.z), c.y - 0.36), normalize(vec2(0.8, 1.0))) - 0.27, max(abs(c.x) - 0.56, 0.3 - c.y)));
  if (metal < d) { d = metal; part = 1.0; }
  if (house < d) { d = house; part = 2.0; }
  return d;
}
float stormMap(vec3 p, out float mat) {
  float part; float d = tower(p, part), r = rocks(p);
  mat = 1.0 + part;
  if (r < d) { d = r; mat = 0.0; }
  return d;
}
vec3 stormNormal(vec3 p) {
  vec2 e = vec2(0.012, 0); float m; float d = stormMap(p, m);
  return normalize(vec3(stormMap(p + e.xyy, m), stormMap(p + e.yxy, m), stormMap(p + e.yyx, m)) - d);
}
float beamAngle() { return uTime * 0.55; }
vec3 beamDir() { float a = beamAngle(); return normalize(vec3(sin(a), -0.045, cos(a))); }
// Two opposite beams, narrow at the lens and wide out at sea.
float beamAt(vec3 p, vec3 lamp, vec3 bd) {
  vec3 q = p - lamp; float a = dot(q, bd), l = abs(a);
  float r = length(q - bd * a), w = 0.10 + 0.085 * l;
  return exp(-r * r / (w * w) * 1.6) / (0.35 + 0.20 * l) * smoothstep(0.1, 0.5, l);
}
float lightning() {
  float slot = floor(uTime / 7.0), f = fract(uTime / 7.0) * 7.0;
  float at = 2.0 + 3.0 * hash11(slot);
  float s = f - at;
  return step(0.45 - 0.35 * uTension, hash11(slot + 50.0)) * step(0.0, s) * exp(-s * 5.0) * (0.45 + 0.55 * step(0.4, fract(s * 9.0)));
}
vec3 stormSky(vec3 rd, float flash) {
  vec2 q = vec2(rd.x * 2.4, rd.y * 5.5 - 1.2 * rd.x);
  float a = fbm(q * 1.2 + vec2(uTime * 0.045, uTime * 0.02));
  float b = fbm(q * 2.6 + a * 1.8 + vec2(uTime * 0.07, 0.0));
  float c = smoothstep(0.25, 0.8, a * 0.65 + b * 0.5);
  vec3 col = mix(vec3(0.004, 0.007, 0.012), vec3(0.040, 0.054, 0.066), c * c);
  col += vec3(0.022, 0.032, 0.038) * exp(-abs(rd.y - 0.02) * 9.0);
  // A torn opening where the last grey light leaks through.
  col += vec3(0.10, 0.135, 0.15) * exp(-9.0 * length((rd.xy - vec2(-0.42, 0.27)) * vec2(0.8, 1.6))) * (0.3 + 1.3 * b);
  col += vec3(0.45, 0.55, 0.75) * flash * (0.12 + b * b * 1.6) * exp(-2.2 * length(rd.xy - vec2(-0.5, 0.3)));
  return col * (1.0 - 0.4 * uTension);
}
vec3 scene(vec2 uv) {
  float heave = 0.14 * sin(uTime * 0.7) + 0.07 * sin(uTime * 1.13);
  float portrait = smoothstep(1.0, 0.6, uRes.x / uRes.y);
  vec3 ro = vec3(-0.3 + 0.4 * sin(uTime * 0.07) + 0.4 * uPointer.x, 1.65 + heave + 0.15 * uPointer.y, 0.0);
  vec2 su = uv * rot(0.022 * sin(uTime * 0.6));
  vec3 rd = cameraRay(su, ro, vec3(0.55 + 0.9 * portrait, 2.15 + 0.3 * heave, -11.0), 1.02);
  vec3 lamp = TOWER + vec3(0, LAMP_Y, 0), bd = beamDir();
  float flash = lightning();
  vec3 warm = vec3(1.0, 0.72, 0.38);

  // Sea surface.
  float ts = 1e4;
  if (rd.y < 0.0) {
    float a = max(0.3, (1.1 - ro.y) / rd.y), last = a;
    for (int i = 0; i < 44; i++) {
      vec3 p = ro + rd * a; float h = p.y - swell(p.xz, 3);
      if (h < 0.003 * a) { ts = a; break; }
      last = a; a += max(h * 0.62, 0.012 * a);
      if (a > 70.0) break;
    }
    if (ts > 1e3 && rd.y < -0.004) ts = min(-ro.y / rd.y, 1e3);
    else if (ts < 1e3) {
      for (int i = 0; i < 4; i++) { float m = 0.5 * (last + ts); vec3 p = ro + rd * m; if (p.y < swell(p.xz, 3)) ts = m; else last = m; }
    }
  }
  // Rock and tower.
  float to = 1e4, mat = 0.0, t = 7.0;
  for (int i = 0; i < 64; i++) {
    float m; float d = stormMap(ro + rd * t, m);
    if (d < 0.0012 * t) { to = t; mat = m; break; }
    t += d; if (t > 17.0 || t > ts) break;
  }
  vec3 sky = stormSky(rd, flash), col = sky;
  t = rd.y < 0.0 ? 200.0 : 40.0;
  if (to < ts) {
    t = to; vec3 p = ro + rd * t, n = stormNormal(p);
    vec3 alb = vec3(0.045, 0.047, 0.05) * (0.5 + noise(p * 6.0)); float gloss = 0.5;
    if (mat > 0.5 && mat < 1.5) {
      float band = step(0.5, fract((p.y - 0.35) * 0.43));
      alb = mix(vec3(0.52, 0.50, 0.46), vec3(0.30, 0.035, 0.028), band);
      float a = atan(p.z - TOWER.z, p.x - TOWER.x);
      alb *= 0.55 + 0.45 * noise(vec2(a * 5.0, p.y * 1.4)) + 0.2 * noise(vec2(a * 26.0, p.y * 3.0));
      alb *= 1.0 - 0.6 * smoothstep(0.45, 0.7, noise(vec2(a * 13.0, p.y * 0.7))) * smoothstep(5.0, 3.0, p.y);
      vec2 w = vec2((p.x - TOWER.x) + 0.10, mod(p.y - 0.2, 1.45) - 0.75);
      float pane = smoothstep(0.012, 0.0, sdBox(w, vec2(0.06, 0.11))) * step(p.y, 4.7);
      alb *= 1.0 - pane; col = vec3(0.0);
      gloss = 0.25;
      if (pane > 0.5) alb = vec3(0.6, 0.25, 0.05) * 3.0 * step(2.2, p.y) * step(p.y, 3.7);
    } else if (mat > 1.5 && mat < 2.5) { alb = vec3(0.05, 0.022, 0.02); gloss = 0.7; }
    else if (mat > 2.5) alb = vec3(0.10, 0.095, 0.09) * (0.6 + 0.5 * noise(p * vec3(3.0, 16.0, 3.0)));
    float m; float ao = sat(0.3 + 2.8 * stormMap(p + n * 0.25, m));
    vec3 key = normalize(vec3(-0.75, 0.55, 0.25));
    vec3 light = vec3(0.13, 0.17, 0.20) * (0.35 + 0.65 * n.y) + vec3(0.24, 0.31, 0.36) * sat(dot(n, key));
    light += vec3(1.4, 1.7, 2.2) * flash * sat(dot(n, key) + 0.15);
    vec3 tl = lamp - p; light += warm * 0.9 * sat(dot(n, normalize(tl))) / (1.0 + dot(tl, tl)) * step(1.5, mat);
    light += warm * 0.5 * beamAt(p, lamp, bd);
    col = alb * light * ao * 1.7;
    col += (vec3(0.16, 0.20, 0.23) + flash * 0.9) * gloss * pow(sat(dot(reflect(rd, n), key)), 18.0) * ao;
    if (mat > 0.5 && mat < 1.5 && alb.r > 0.7) col = alb;
    if (mat > 2.5) {
      vec2 w = p.xy - TOWER.xy - vec2(-1.2, 1.13);
      col += vec3(1.0, 0.45, 0.12) * 1.5 * smoothstep(0.015, 0.0, sdBox(w, vec2(0.09, 0.11))) * smoothstep(0.008, 0.02, min(abs(w.x), abs(w.y))) * flicker(6.0);
    }
    // Spray climbing the rocks.
    float wash = smoothstep(0.75, 0.0, p.y - swell(p.xz, 2) - 0.5 * noise(vec2(p.x * 2.0, uTime * 0.8)));
    if (mat < 0.5) col = mix(col, vec3(0.20, 0.24, 0.26) * (0.4 + noise(p * 9.0 - vec3(0, uTime, 0))), wash * 0.28 * smoothstep(0.35, 0.65, fbm(p.xy * 5.0 - vec2(0.0, uTime * 0.7))));
  } else if (ts < 1e3) {
    t = ts; vec3 p = ro + rd * t; float e = 0.015 + 0.006 * t;
    float h = swell(p.xz, 6);
    vec3 n = normalize(vec3(h - swell(p.xz + vec2(e, 0), 6), e, h - swell(p.xz + vec2(0, e), 6)));
    n = normalize(mix(n, vec3(0, 1, 0), smoothstep(8.0, 60.0, t) * 0.75));
    vec3 r = reflect(rd, n); r.y = abs(r.y);
    float fr = 0.03 + 0.97 * pow(1.0 - sat(dot(n, -rd)), 5.0);
    // Thin crests let a little green light through.
    vec3 body = vec3(0.002, 0.007, 0.010) + vec3(0.010, 0.045, 0.042) * smoothstep(0.05, 0.75, h) * (0.5 + flash * 2.0);
    col = mix(body, stormSky(r, flash) * 1.25, fr);
    vec3 tl = lamp - p; float al = max(dot(tl, r), 0.0), miss = length(tl - r * al);
    col += warm * 0.10 / (miss * miss + 0.10) * (0.25 + 0.75 * sat(dot(-normalize(tl), bd) * 4.0 - 2.5));
    // The beam skims across the water.
    col += warm * beamAt(p + vec3(0, 3.2, 0), lamp, bd) * (0.05 + 0.5 * fr) * 0.5;
    float crest = smoothstep(0.42, 0.85, h + 0.35 * noise(p.xz * 1.7 + uTime * 0.2) - 0.12);
    float lace = fbm(p.xz * 3.6 + vec2(uTime * 0.12, uTime * 0.25)), web = 1.0 - abs(2.0 * lace - 1.0);
    float foam = crest * smoothstep(0.62, 0.98, web) + 0.8 * smoothstep(0.66, 1.0, crest) * smoothstep(0.35, 0.6, lace);
    float shore = smoothstep(1.3, 0.05, rocks(p) + 0.6 * noise(vec2(uTime * 0.8, p.x)));
    foam = max(foam, shore * smoothstep(0.30, 0.58, lace));
    foam *= smoothstep(45.0, 8.0, t);
    vec3 fl = vec3(0.15, 0.185, 0.205) * (0.5 + 0.5 * n.y) + flash * vec3(0.6, 0.7, 0.9) + warm * 0.5 * beamAt(p + vec3(0, 3.0, 0), lamp, bd);
    col = mix(col, fl, sat(foam) * 0.85);
  }
  col = mix(col, stormSky(normalize(vec3(rd.x, 0.02, rd.z)), flash) * 0.95, rd.y < 0.0 || to < 1e3 ? 1.0 - exp(-t * t * 0.0011) : 0.0);

  // The lens, then its beam through sheets of rain.
  vec3 q = ro - lamp; float b = dot(q, rd), miss = sqrt(max(dot(q, q) - b * b, 0.0));
  float facing = pow(sat(abs(dot(bd, rd))), 14.0);
  float seen = smoothstep(0.0, 0.3, t + b + 0.5);
  col += warm * seen * (0.012 / (miss * miss + 0.004) * 0.8 + 0.11 / (miss + 0.12) * (0.12 + facing));
  float far = min(t, 30.0), dt = far / 46.0, s = dt * hash21(gl_FragCoord.xy + fract(uTime) * 37.0);
  float air = 0.0;
  for (int i = 0; i < 46; i++) {
    vec3 p = ro + rd * s;
    float k = beamAt(p, lamp, bd);
    if (k > 0.01) air += k * dt * (0.35 + 1.3 * noise(p * vec3(1.0, 0.7, 1.0) + vec3(uTime * 0.9, uTime * 1.6, 0.0)));
    s += dt;
  }
  float phase = 0.4 + 0.9 * pow(sat(abs(dot(bd, rd))), 3.0);
  col += warm * air * 0.30 * phase;

  // Breaking waves throw spray up in front of the rocks.
  for (int i = 0; i < 3; i++) {
    float k = float(i), cyc = uTime * 0.23 + k * 0.37, f = fract(cyc), id = floor(cyc);
    vec3 c = TOWER + vec3(-3.3 + 2.6 * k + hash11(id + k * 9.0), 0.1, 1.7);
    vec3 w = c - ro; float z = dot(w, normalize(vec3(rd.x * 0.0, 0.0, -1.0)));
    vec2 sp = (ro + rd * (z / max(-rd.z, 0.1))).xy - c.xy;
    float up = 2.1 * f * (1.6 - f) * 0.9;
    float body = exp(-3.2 * pow(abs(sp.x) / (0.35 + 0.9 * f), 2.0)) * smoothstep(up, up * 0.15, sp.y) * smoothstep(-0.5, 0.1, sp.y);
    float drops = smoothstep(0.30, 1.0, noise(vec2(sp.x * 9.0, sp.y * 6.0 - f * 6.0 + k * 9.0)) * 0.6 + 0.5 * noise(sp * rot(0.6) * 13.0 - vec2(0, f * 9.0)));
    col += vec3(0.13, 0.16, 0.18) * (1.0 + 4.0 * flash) * body * drops * sin(PI * f) * step(z, t + 2.0) * 0.8;
  }
  // Rain, in three depths.
  for (int i = 0; i < 3; i++) {
    float k = float(i), z = 1.0 + k * 0.9;
    vec2 g = (uv * rot(0.2 + 0.03 * k)) * vec2(38.0, 2.6) * z + vec2(k * 17.0, uTime * (9.0 - k));
    vec2 id = floor(g); float h = hash21(id);
    float drop = step(0.80, h) * smoothstep(0.09, 0.0, abs(fract(g.x) - 0.5)) * smoothstep(0.0, 0.6, fract(g.y)) * smoothstep(1.0, 0.75, fract(g.y));
    col += drop * (vec3(0.045, 0.055, 0.062) + warm * min(air, 1.5) * 0.10 + flash * 0.12) / z;
  }
  return col * 1.7;
}
`;
