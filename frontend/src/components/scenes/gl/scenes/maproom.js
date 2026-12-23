// The map room: hundreds of old charts around one candle, and a sheet that is still blank.
export default `
const vec3 CANDLE = vec3(-0.62, 1.2, 0.15);
const float ROOM = 3.4;

float desk(vec3 p) {
  float d = sdBox(p - vec3(0, 0.72, 0.1), vec3(1.75, 0.045, 0.72)) - 0.012;
  d = min(d, sdBox(p - vec3(0, 0.6, 0.1), vec3(1.6, 0.09, 0.62)));
  vec3 q = vec3(abs(p.x) - 1.5, p.y - 0.3, abs(p.z - 0.1) - 0.52);
  return min(d, sdBox(q, vec3(0.05, 0.45, 0.05)));
}
float candle(vec3 p) {
  vec3 q = p - CANDLE;
  float a = atan(q.x, q.z);
  float w = max(length(q.xz) - 0.058 - 0.012 * noise(vec2(a * 3.0, q.y * 7.0)) * smoothstep(0.05, -0.2, q.y), abs(q.y + 0.24) - 0.17);
  w = max(w, -(length(q - vec3(0, -0.055, 0)) - 0.04));
  float dish = max(length(q.xz) - 0.16 + 0.03 * smoothstep(-0.36, -0.42, q.y), abs(q.y + 0.41) - 0.022);
  return min(w, dish);
}
float curl(vec2 q) { return 0.09 * pow(sat(abs(q.x) / 0.5), 4.0) + 0.05 * pow(sat(q.y / 0.32), 5.0); }
float papers(vec3 p) {
  vec3 q = p - vec3(0.28, 0.785, 0.28); q.xz *= rot(0.16);
  float d = sdBox(vec3(q.x, q.y - curl(q.xz), q.z), vec3(0.47, 0.004, 0.31)) * 0.6;
  // Rolled charts lying on the desk.
  vec3 r = p - vec3(0.95, 0.86, -0.28); r.xz *= rot(0.5);
  float roll = max(abs(length(r.yz) - 0.07) - 0.006, abs(r.x) - 0.52);
  r = p - vec3(1.12, 0.84, 0.0); r.xz *= rot(-0.25);
  roll = min(roll, max(abs(length(r.yz) - 0.052) - 0.006, abs(r.x) - 0.45));
  r = p - vec3(1.0, 0.975, -0.18); r.xz *= rot(0.12);
  roll = min(roll, max(abs(length(r.yz) - 0.05) - 0.006, abs(r.x) - 0.42));
  // A pile of books.
  vec3 b = p - vec3(-1.2, 0.83, -0.05); b.xz *= rot(0.2);
  float bk = sdBox(b, vec3(0.24, 0.05, 0.17));
  b.xz *= rot(-0.5); bk = min(bk, sdBox(b - vec3(0.01, 0.1, 0), vec3(0.21, 0.04, 0.15)));
  b.xz *= rot(0.8); bk = min(bk, sdBox(b - vec3(0, 0.185, 0), vec3(0.18, 0.035, 0.13)));
  return min(d, min(roll, bk - 0.008));
}
float inkwell(vec3 p) {
  vec3 q = p - vec3(-0.27, 0.82, 0.05);
  float d = length(q * vec3(1.0, 1.15, 1.0)) - 0.062;
  d = min(d, max(length(q.xz) - 0.03, abs(q.y - 0.06) - 0.025));
  // The quill, still trembling.
  vec3 tip = vec3(0.0, 0.06, 0.0), top = vec3(0.17, 0.44, -0.05 + 0.008 * sin(uTime * 3.0));
  float h = sat(dot(q - tip, top - tip) / dot(top - tip, top - tip));
  float vane = 0.004 + 0.03 * smoothstep(0.3, 0.55, h) * smoothstep(1.02, 0.8, h);
  vec3 off = q - mix(tip, top, h); off.x += 0.03 * sin(h * PI) * step(h, 0.999);
  return min(d, (length(off) - vane * 0.62) * 0.7);
}
// Sheets pinned to the curved wall. Returns relief; id and local coordinates come out too.
float sheets(vec3 p, out vec2 id, out vec2 loc) {
  float a = atan(p.x, -p.z) * ROOM; float best = 0.0; id = vec2(-99.0); loc = vec2(0.0);
  for (int k = 0; k < 2; k++) {
    vec2 g = vec2(a, p.y) / vec2(0.92, 0.74) + float(k) * vec2(0.47, 0.41);
    vec2 c = floor(g), h = hash22(c + float(k) * 31.0);
    vec2 q = (fract(g) - 0.5) * vec2(0.92, 0.74); q -= (h - 0.5) * 0.14;
    q *= rot((h.x - 0.5) * 0.3);
    vec2 sz = vec2(0.385 + 0.07 * h.y, 0.30 + 0.06 * h.x);
    float edge = sdBox(q, sz) + 0.012 * (noise(q * 24.0 + c * 5.0) - 0.4);
    float lift = 0.02 + 0.03 * float(k) + 0.055 * pow(sat(length(q / sz) * 0.72), 5.0) * (0.8 + 0.25 * sin(uTime * 0.7 + h.x * 20.0));
    if (edge < 0.0 && h.x + 0.35 * float(1 - k) > 0.1) { best = lift; id = c + float(k) * 57.0; loc = q; }
  }
  return best;
}
float room(vec3 p) {
  vec2 i, l; float d = ROOM - length(p.xz);
  if (d < 0.3 && p.y > 0.2) d -= sheets(p, i, l);
  // Tall ribs between the bays.
  float a = atan(p.x, -p.z), s = (fract(a * 7.0 / TAU + 0.5) - 0.5) * TAU / 7.0;
  s = (fract(a * 7.0 / TAU) - 0.5) * TAU / 7.0;
  vec2 rb = vec2(sin(s) * length(p.xz), ROOM - cos(s) * length(p.xz));
  d = min(d, sdBox(rb, vec2(0.075, 0.13)) - 0.01);
  d = min(d, p.y);
  float dome = 5.2 - length(vec3(p.x, (p.y - 1.2) * 1.45, p.z));
  return min(d, dome);
}
float props(vec3 p) {
  float b = sdBox(p - vec3(0, 0.72, 0.1), vec3(1.8, 0.75, 0.78));
  if (b > 0.12) return b;
  return min(min(desk(p), candle(p)), min(papers(p), inkwell(p))); }
float map(vec3 p) { return min(room(p) * 0.85, props(p)); }

// Coastlines, contour lines, rivers and roads in iron-gall ink.
float ink(vec2 p, vec2 id) {
  vec2 q = p * 5.0 + id * 7.7;
  float h = fbm(q), w = 0.03;
  float coast = smoothstep(w, 0.0, abs(h - 0.47));
  float cont = smoothstep(0.10, 0.02, abs(fract(h * 16.0) - 0.5)) * step(0.47, h) * 0.42;
  float river = smoothstep(0.014, 0.0, abs(noise(q * 0.8 + 11.0) - 0.5 + 0.12 * (noise(q * 4.0) - 0.5))) * step(0.47, h);
  vec2 g = abs(fract(p * 7.0) - 0.5); float grid = smoothstep(0.486, 0.5, max(g.x, g.y)) * 0.28;
  float sea = smoothstep(0.12, 0.0, abs(fract(h * 34.0) - 0.5)) * step(h, 0.45) * step(0.37, h) * 0.35;
  return sat(max(max(coast, cont), max(max(river * 0.8, grid), sea)));
}
vec3 scene(vec2 uv) {
  float fl = mix(flicker(5.0), 0.35 + 0.8 * smoothstep(0.15, 0.6, noise(vec2(uTime * 3.4, 2.0))), uTension * 0.7);
  vec3 fp = CANDLE + vec3(0.012 * sin(uTime * 5.1) + 0.012 * noise(vec2(uTime * 4.0, 1.0)), 0.06, 0.0);
  float tall = smoothstep(1.2, 0.5, uRes.x / uRes.y); // portrait screens get their own framing
  float d1 = uTime * 0.1;
  vec3 ro = vec3(0.35 * sin(d1) + 0.25 * uPointer.x, 1.52 + 0.06 * sin(d1 * 1.6) + 0.1 * uPointer.y, 2.75 - 0.25 * uTension);
  vec3 rd = cameraRay(uv, ro, vec3(-0.08 - 0.42 * tall, 1.36, -0.6), 1.02 - 0.2 * tall);
  float t = 0.6;
  for (int i = 0; i < 64; i++) {
    float d = map(ro + rd * t);
    if (d < 0.001 * t) break;
    t += d; if (t > 9.0) break;
  }
  vec3 p = ro + rd * t; vec2 e = vec2(0.003, 0); float d = map(p);
  vec3 n = normalize(vec3(map(p + e.xyy), map(p + e.yxy), map(p + e.yyx)) - d);
  float ao = sat(0.35 + 0.65 * map(p + n * 0.08) / 0.07) * sat(0.45 + 0.55 * map(p + n * 0.35) / 0.3);
  vec3 alb = vec3(0.10, 0.06, 0.035); float gloss = 0.05, glow = 0.0;
  float grain = noise(vec2(p.x * 3.0, p.z * 40.0 + 4.0 * noise(p.xz * 3.0)));
  if (candle(p) < 0.004) {
    bool dish = p.y < CANDLE.y - 0.385;
    alb = dish ? vec3(0.35, 0.2, 0.08) : vec3(0.75, 0.62, 0.42); gloss = dish ? 0.5 : 0.15;
    if (!dish) glow = 1.6 * exp((p.y - CANDLE.y + 0.05) * 11.0) + 0.12;
  } else if (inkwell(p) < 0.004) {
    alb = p.y > 0.93 ? vec3(0.5, 0.45, 0.38) : vec3(0.02, 0.02, 0.03); gloss = p.y > 0.93 ? 0.03 : 0.8;
  } else if (papers(p) < 0.004) {
    alb = vec3(0.56, 0.43, 0.26) * (0.65 + 0.6 * fbm(p.xz * 6.0)); gloss = 0.02;
    vec3 q = p - vec3(0.28, 0.785, 0.28); q.xz *= rot(0.16);
    if (abs(q.x) < 0.47 && abs(q.z) < 0.31 && q.y < 0.16) {
      // The village draws itself across the blank sheet, then sinks back into the paper.
      float grow = 0.5 + 0.5 * sin(uTime * 0.16);
      float front = smoothstep(0.0, 0.08, grow * 1.1 - length(q.xz + vec2(0.3, -0.1)) - 0.12 * noise(q.xz * 9.0));
      alb *= 1.15; alb = mix(alb, vec3(0.05, 0.015, 0.012), ink(q.xz, vec2(3.0)) * front * 0.85);
    } else if (p.x < -0.8) alb = mix(vec3(0.10, 0.02, 0.018), vec3(0.055, 0.045, 0.03), step(0.89, p.y)) * (0.5 + 0.7 * noise(p * vec3(40.0, 160.0, 40.0)));
  } else if (desk(p) < 0.004) {
    alb = vec3(0.20, 0.095, 0.045) * (0.35 + 0.9 * grain); gloss = 0.32;
  } else if (p.y < 0.02) {
    alb = vec3(0.09, 0.05, 0.03) * (0.4 + grain);
  } else {
    vec2 id, loc; float s = sheets(p, id, loc);
    if (s > 0.001 && ROOM - length(p.xz) < 0.14) {
      float h = hash21(id);
      float age = fbm(loc * 5.0 + id * 3.0);
      alb = mix(vec3(0.55, 0.40, 0.21), vec3(0.42, 0.33, 0.22), h) * (0.45 + age);
      alb *= 1.0 - 0.3 * smoothstep(0.55, 0.9, noise(loc * 7.0 + id));
      alb *= 0.82 + 0.18 * smoothstep(0.0, 0.012, min(abs(loc.x), abs(loc.y)));
      vec3 dye = h > 0.75 ? vec3(0.28, 0.04, 0.025) : vec3(0.07, 0.04, 0.028);
      alb = mix(alb, dye, ink(loc, id) * 0.95);
      gloss = 0.03;
    } else alb = vec3(0.075, 0.045, 0.028) * (0.5 + noise(vec2(p.x * 14.0, p.y * 1.5)));
  }
  vec3 l = fp - p; float r = length(l); l /= r;
  float sh = 1.0, s = 0.04;
  for (int i = 0; i < 16; i++) {
    vec3 q = p + n * 0.008 + l * s;
    float m = min(min(desk(q), papers(q)), inkwell(q));
    sh = min(sh, 11.0 * m / s); s += clamp(m, 0.025, 0.3);
    if (sh < 0.01 || s > r - 0.05) break;
  }
  if (p.y < CANDLE.y - 0.4 && length(p.xz - CANDLE.xz) < 0.75) sh = min(sh, smoothstep(0.13, 0.32, length(p.xz - CANDLE.xz)));
  sh = sat(sh);
  vec3 warm = vec3(1.0, 0.52, 0.20) * fl * (1.0 - 0.25 * uTension) * 3.6 / (0.28 + r * r * 0.78);
  vec3 col = alb * warm * (sat(dot(n, l)) * sh + 0.055);
  col += warm * gloss * sh * pow(sat(dot(reflect(rd, n), l)), 34.0) * 0.6;
  // A breath of moonlight from a roof window separates the shadows from black.
  col += alb * vec3(0.10, 0.16, 0.26) * (0.18 + 0.7 * sat(dot(n, normalize(vec3(0.5, 1.0, 0.2))))) * (1.0 - 0.6 * uTension);
  col += alb * vec3(1.0, 0.45, 0.14) * glow * fl;
  col *= ao;

  // Flame.
  vec3 to = fp - ro; float al = dot(to, rd); vec3 near = ro + rd * al;
  vec2 q = vec2(near.x - fp.x, near.y - fp.y);
  q.x += (0.018 * sin(uTime * 7.0) + 0.05 * (noise(vec2(uTime * 3.0, 7.0)) - 0.5) * (1.0 + uTension)) * smoothstep(-0.02, 0.12, q.y);
  float w = 0.024 * smoothstep(-0.05, -0.005, q.y) * smoothstep(0.115, 0.0, q.y);
  float body = smoothstep(0.012, -0.004, abs(q.x) - w) * step(-0.05, q.y) * step(q.y, 0.115);
  float vis = step(al - 0.1, t);
  col = mix(col, mix(vec3(1.0, 0.36, 0.07), vec3(1.0, 0.78, 0.42), smoothstep(0.026, 0.0, abs(q.x))) * 3.2 * fl, body * 0.95 * vis);
  col += vec3(0.08, 0.16, 0.5) * exp(-dot(q + vec2(0, 0.045), q + vec2(0, 0.045)) * 5000.0) * vis;
  float g2 = dot(near - fp, near - fp);
  col += vec3(1.0, 0.45, 0.14) * fl * (0.0035 / (g2 + 0.012) + 0.011 / (g2 + 0.35));
  // Smoke curling up from the wick.
  float up = near.y - fp.y - 0.1;
  if (up > 0.0) {
    float x = near.x - fp.x + 0.10 * up * sin(up * 5.0 - uTime * 0.9) + 0.09 * up * (noise(vec2(up * 3.0 - uTime * 0.6, 3.0)) - 0.5);
    col += vec3(0.30, 0.25, 0.22) * 0.09 * exp(-x * x / (0.0006 + 0.012 * up)) * exp(-up * 1.5) * smoothstep(0.0, 0.1, up);
  }
  // Dust near the light.
  for (int i = 0; i < 18; i++) {
    float k = float(i);
    vec3 m = vec3((hash11(k) - 0.5) * 2.8 + 0.2 * sin(uTime * 0.17 + k), 0.9 + 1.5 * fract(hash11(k + 7.0) + uTime * 0.013), 1.3 * (hash11(k + 19.0) - 0.2));
    vec3 v = m - ro; float a = dot(v, rd), g = dot(v, v) - a * a, dl = length(m - fp);
    if (a < t) col += vec3(1.0, 0.55, 0.25) * fl * 0.0000075 / (g + 0.000012) * 0.35 / (0.3 + dl * dl);
  }
  // Under pressure, a tall shadow slides over the maps behind the desk.
  if (length(p.xz) > ROOM - 0.4) {
    float cx = 1.35 + 0.5 * sin(uTime * 0.21);
    vec2 v = vec2(p.x - cx, p.y);
    float b = length((v - vec2(0.04 * sin(uTime * 0.9), 2.25)) * vec2(1.3, 1.0)) - 0.26;
    b = smin(b, sdSegment(v, vec2(0, 1.8), vec2(0, 0.4)) - 0.27, 0.25);
    b = smin(b, sdSegment(v, vec2(-0.2, 1.75), vec2(-0.75, 1.5 + 0.12 * sin(uTime * 0.6))) - 0.045, 0.12);
    col *= 1.0 - 0.85 * smoothstep(0.3, 0.9, uTension) * smoothstep(0.12, -0.08, b);
  }
  return col;
}
`;
