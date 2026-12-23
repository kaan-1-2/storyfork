// A huge old book by candlelight: pages lift, the ink will not lie still, shelves recede.
export default `
const vec3 CANDLE = vec3(-1.95, 0.0, -0.75);
vec3 flame;
float turn;
vec2 pg[8];

vec2 pick(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
float pageTop(vec3 p) {
  float x = abs(p.x);
  return 0.17 + 0.17 * (1.0 - exp(-x * 9.0)) - 0.055 * x * x * 0.55 - 0.1 * exp(-x * 5.0);
}
// The page that is turning: a bent sheet, stored as four joined segments.
void setPage() {
  float cyc = fract(uTime * 0.055 + 0.9);
  turn = mix(0.2, PI - 0.2, smoothstep(0.08, 0.85, cyc)) + 0.05 * sin(uTime * 1.3);
  float bend = 0.62 * sin(turn) * cos(turn * 0.7 + 0.4) + 0.12 * sin(uTime * 0.9);
  pg[0] = vec2(0.0, 0.22);
  float a = turn;
  for (int i = 1; i < 8; i++) {
    pg[i] = pg[i - 1] + 0.205 * vec2(cos(a), sin(a));
    a -= bend * 0.34;
  }
}
float turning(vec3 p) {
  // Far from the sheet its bounding circle is close enough.
  if (length(p.xy - pg[3]) > 1.5) return length(p.xy - pg[3]) - 1.1;
  float d = 1e3;
  for (int i = 0; i < 7; i++) d = min(d, sdSegment(p.xy, pg[i], pg[i + 1]));
  vec2 w = vec2(d - 0.004, abs(p.z) - 1.0);
  return length(max(w, 0.0)) + min(max(w.x, w.y), 0.0);
}
// Materials: 1 table, 2 paper, 3 cover, 4 wax, 5 brass, 6 book spines, 7 shelf wood, 8 turning page.
vec2 map(vec3 p) {
  vec2 r = vec2(p.y + 0.02, 1.0);
  float top = pageTop(p);
  float block = max((p.y - top) * 0.8, max(sdBox(p.xz, vec2(1.42, 1.0)), -p.y));
  r = pick(r, vec2(block, 2.0));
  r = pick(r, vec2(sdBox(p - vec3(0, 0.015, 0), vec3(1.52, 0.02, 1.08)) - 0.012, 3.0));
  if (abs(p.z) < 1.4 && length(p.xy) < 1.8) r = pick(r, vec2(turning(p) * 0.85, 8.0));
  // Candle with frozen drips in a brass dish.
  vec3 c = p - CANDLE; float a = atan(c.z, c.x), rad = length(c.xz);
  if (rad < 0.8) {
    float drip = 0.022 * noise(vec2(a * 2.6 + 3.0, c.y * 2.2)) + 0.014 * sin(a * 5.0) * smoothstep(0.1, 0.8, c.y);
    float wax = max(rad - 0.125 - drip - 0.03 * smoothstep(0.3, 0.05, c.y), abs(c.y - 0.42) - 0.4 - 0.03 * sin(a * 2.0 + 1.0));
    r = pick(r, vec2(wax * 0.75, 4.0));
    r = pick(r, vec2(sdCapsule(c, vec3(0, 0.8, 0), vec3(0.012, 0.9, 0), 0.008), 3.0));
    float dish = max(abs(c.y - 0.03 - 0.16 * smoothstep(0.24, 0.42, rad) * 0.6) - 0.014, rad - 0.38) * 0.75;
    dish = min(dish, length(vec2(length(c.xy - vec2(-0.45, 0.1)) - 0.09, c.z)) - 0.018);
    r = pick(r, vec2(dish, 5.0));
  }
  // Shelves: every spine has its own width, height and depth.
  if (p.z < -2.6) {
    float row = floor((p.y + 0.35) / 0.92), y = p.y + 0.35 - row * 0.92;
    float g = p.x * 6.5 + row * 3.7, id = floor(g);
    float h = hash21(vec2(id, row));
    float tall = 0.5 + 0.3 * h; float gone = step(0.9, hash21(vec2(id, row + 40.0)));
    float front = -4.2 - 0.2 * hash21(vec2(id, row + 9.0)) - gone * 0.5;
    vec2 f = vec2(abs(fract(g) - 0.5) / 6.5 - 0.071, y - tall);
    float back = p.z + 4.9;
    float spine = max(p.z - front - 0.03 * cos((fract(g) - 0.5) * 2.6), max(f.x, f.y));
    r = pick(r, vec2(min(back, spine) * 0.6, 6.0));
    float plank = sdBox(vec2(y - (y > 0.46 ? 0.92 : 0.0), p.z + 4.5), vec2(0.035, 0.45));
    float ux = mod(p.x + 1.3, 3.2) - 1.6;
    plank = min(plank, sdBox(vec2(ux, p.z + 4.5), vec2(0.06, 0.48)));
    r = pick(r, vec2(plank, 7.0));
  }
  return r;
}
float shadow(vec3 p, vec3 l) {
  vec3 d = l - p; float len = length(d); d /= len;
  float t = 0.02 + 0.05 * hash21(gl_FragCoord.xy), s = 1.0;
  for (int i = 0; i < 24; i++) {
    float h = map(p + d * t).x;
    s = min(s, 7.0 * h / t + 0.02);
    t += clamp(h, 0.03, 0.35);
    if (s < 0.03 || t > len - 0.12) break;
  }
  return sat(s);
}
// Handwriting that crawls: lines of joined strokes, broken into words.
float ink(vec2 p, float seed) {
  float crawl = 0.012 + 0.03 * uTension;
  p += crawl * vec2(noise(p * 3.0 + uTime * 0.23), noise(p * 3.0 - uTime * 0.2 + 7.0));
  float margin = smoothstep(0.17, 0.19, p.x) * smoothstep(1.27, 1.25, p.x) * smoothstep(0.87, 0.85, abs(p.y));
  float g = p.y * 13.0, row = floor(g), y = fract(g) - 0.5;
  float x = p.x * 44.0 + hash11(row + seed) * 40.0 + uTime * 0.06 * (hash11(row * 3.0 + seed) - 0.5);
  float word = smoothstep(0.32, 0.36, noise(vec2(x * 0.27, row + seed)));
  float amp = 0.09 + 0.36 * pow(noise(vec2(x * 0.7, row * 7.0)), 3.0);
  float curve = amp * sin(x * 2.7 + 1.8 * sin(x * 0.9)) + 0.05 * sin(x * 5.1) + 0.16 * (noise(vec2(x * 1.3, row * 3.0 + 50.0)) - 0.5);
  float slope = 1.0 + 1.9 * abs(cos(x * 2.7 + 1.8 * sin(x * 0.9)));
  float line = smoothstep(0.085, 0.02, abs(y - curve) / slope);
  float last = step(hash11(row * 1.7 + seed), 0.9) + step(p.x, 0.7);
  return line * word * margin * sat(last);
}
vec3 paper(vec2 p, float seed) {
  vec3 c = vec3(0.6, 0.45, 0.27) * (0.72 + 0.4 * fbm(p * 5.0 + seed));
  c *= 0.9 + 0.12 * noise(p * vec2(70.0, 70.0));
  float edge = min(1.42 - p.x, 1.0 - abs(p.y));
  c *= mix(0.4, 1.0, smoothstep(0.0, 0.16, edge + 0.08 * (noise(p * 6.0) - 0.5)));
  float stain = smoothstep(0.02, 0.0, abs(length(p - vec2(0.85, 0.35)) - 0.24) - 0.004);
  c *= 1.0 - 0.18 * stain;
  c = mix(c, vec3(0.028, 0.014, 0.012), 0.93 * ink(p, seed));
  // One name on the first line has been scratched out, hard.
  vec2 q = p - vec2(0.6, -0.62); q.y += 0.03 * sin(q.x * 50.0 + 2.0 * noise(q * 20.0));
  float gash = smoothstep(0.034, 0.012, abs(q.y)) * smoothstep(0.3, 0.26, abs(q.x)) * step(0.0, seed - 2.0);
  c = mix(c, vec3(0.012, 0.004, 0.004), gash * (0.6 + 0.4 * noise(p * vec2(90, 14))));
  return c;
}
vec3 scene(vec2 uv) {
  setPage();
  float gust = 0.4 + 0.9 * uTension;
  vec3 sway = vec3(noise(vec2(uTime * 1.7, 1.0)) - 0.5, 0, noise(vec2(uTime * 1.5, 8.0)) - 0.5) * 0.09 * gust;
  flame = CANDLE + vec3(0.012, 1.03, 0) + sway * 0.6;
  float power = flicker(4.0) * (1.0 - 0.3 * uTension * step(0.72, noise(vec2(uTime * 3.0, 21.0))));
  float wide = smoothstep(0.5, 1.4, uRes.x / uRes.y);
  vec3 ro = vec3(0.35 * sin(uTime * 0.08) + 0.15 * uPointer.x, 1.75 + 0.08 * uPointer.y + 0.05 * sin(uTime * 0.13), 3.5);
  vec3 rd = cameraRay(uv, ro, vec3(mix(-0.55, -0.12, wide), -0.02 - 0.22 * wide, -0.6), mix(0.72, 1.12, wide));

  float t = 0.6, m = 0.0;
  for (int i = 0; i < 90; i++) {
    vec2 h = map(ro + rd * t);
    if (h.x < 0.0008 * t) { m = h.y; break; }
    t += h.x * 0.9;
    if (t > 11.0) break;
  }
  vec3 col = vec3(0.0), fire = vec3(1.0, 0.5, 0.17);
  if (m > 0.0) {
    vec3 p = ro + rd * t; vec2 e = vec2(0.0025, 0); float d0 = map(p).x;
    vec3 n = normalize(vec3(map(p + e.xyy).x, map(p + e.yxy).x, map(p + e.yyx).x) - d0);
    vec3 alb = vec3(0.1), glow = vec3(0.0); float spec = 0.05, gloss = 20.0;
    if (m == 1.0) {
      float plank = floor(p.z * 1.6); vec2 g = vec2(p.x * 1.2 + hash11(plank) * 9.0, p.z * 14.0);
      float grain = fbm(g + 1.5 * noise(g * 0.4));
      alb = mix(vec3(0.045, 0.02, 0.01), vec3(0.17, 0.082, 0.036), grain) * smoothstep(0.0, 0.03, abs(fract(p.z * 1.6) - 0.5) * -1.0 + 0.5);
      spec = 0.22 * (0.3 + grain); gloss = 36.0;
    } else if (m == 2.0) {
      if (n.y > 0.45 && abs(p.z) < 0.995) alb = paper(vec2(abs(p.x), p.z), p.x > 0.0 ? 3.0 : 1.0);
      else alb = vec3(0.42, 0.3, 0.17) * (0.35 + 0.65 * noise(vec2(p.y * 190.0, p.x * 3.0)));
    } else if (m == 3.0) { alb = vec3(0.1, 0.022, 0.014) * (0.5 + noise(p * 24.0)); spec = 0.15; }
    else if (m == 4.0) {
      alb = vec3(0.7, 0.58, 0.4); spec = 0.35; gloss = 50.0;
      glow = vec3(1.0, 0.36, 0.09) * 1.1 * exp(-(0.86 - p.y) * 5.0) * power;
    } else if (m == 5.0) { alb = vec3(0.24, 0.13, 0.04) * (0.5 + 0.7 * noise(p * 14.0)); spec = 1.3; gloss = 40.0; }
    else if (m == 6.0) {
      float row = floor((p.y + 0.35) / 0.92), y = p.y + 0.35 - row * 0.92;
      float id = floor(p.x * 6.5 + row * 3.7), h = hash21(vec2(id, row + 3.0));
      alb = mix(mix(vec3(0.19, 0.05, 0.03), vec3(0.05, 0.085, 0.06), step(0.4, h)), vec3(0.17, 0.11, 0.05), step(0.7, h));
      alb *= 0.45 + 0.8 * noise(vec3(p.xy * 12.0, id));
      float band = smoothstep(0.012, 0.006, abs(abs(y - 0.28) - 0.12));
      alb = mix(alb, vec3(0.5, 0.32, 0.1), band * 0.6); spec = 0.25 + band; gloss = 14.0;
      if (p.z < -4.85) alb = vec3(0.01);
    } else if (m == 7.0) { alb = vec3(0.12, 0.06, 0.03) * (0.4 + fbm(p.xy * vec2(3, 22))); }
    else {
      // Distance along the sheet, so the writing bends with it.
      float best = 1e3, along = 0.0;
      for (int i = 0; i < 7; i++) {
        vec2 ba = pg[i + 1] - pg[i]; float k = clamp(dot(p.xy - pg[i], ba) / dot(ba, ba), 0.0, 1.0);
        float d = length(p.xy - pg[i] - ba * k); if (d < best) { best = d; along = (float(i) + k) * 0.205; }
      }
      alb = paper(vec2(along, p.z), 6.0);
    }
    vec3 l = flame - p; float d2 = dot(l, l); l /= sqrt(d2);
    float sh = m == 4.0 ? 1.0 : shadow(p + n * 0.012, flame);
    float ao = sat(0.25 + 0.75 * map(p + n * 0.12).x / 0.11) * sat(0.5 + 0.5 * map(p + n * 0.4).x / 0.36);
    vec3 li = fire * 8.5 * power / (0.35 + d2);
    float nl = dot(n, l);
    col = alb * li * sat(nl) * sh * ao + glow;
    // Candlelight glowing through the lifted page.
    if (m == 8.0) col += alb * alb * li * vec3(1.0, 0.7, 0.45) * sat(-nl) * 1.5;
    col += li * spec * 0.22 * pow(sat(dot(reflect(rd, n), l)), gloss) * sh;
    // Moonlight from a high window keeps the shelves just readable.
    vec3 ml = normalize(vec3(0.75, 0.75, 0.5));
    float shaft = smoothstep(0.35, 0.75, noise(vec2(p.x * 1.1 + 0.4 * p.y, 3.0)));
    col += alb * vec3(0.05, 0.085, 0.17) * (sat(dot(n, ml)) * (0.35 + shaft) + 0.12) * ao * (1.3 - 0.8 * uTension);
    // A tall shadow slides along the shelves.
    float sx = p.x - 3.4 * sin(uTime * 0.12); 
    float lean = smoothstep(0.55, 0.2, abs(sx + 0.12 * sin(p.y * 3.0)) + 0.18 * smoothstep(1.3, 1.6, p.y));
    if (p.z < -3.5) col *= 1.0 - 0.9 * lean * (0.3 + 0.7 * uTension) * smoothstep(2.6, 2.3, p.y);
  }
  float end = min(t, 11.0);
  col *= exp(-max(end - 4.0, 0.0) * 0.09);

  // The flame itself, a small teardrop with a blue root.
  vec3 f = flame - ro; float fd = dot(f, rd);
  if (fd < end + 0.15) {
    vec3 q = ro + rd * fd - flame; float y = q.y + 0.09;
    float x = length(q.xz) + 0.0; x = abs(length(q - vec3(0, q.y, 0)) );
    float bodyW = 0.05 * smoothstep(-0.02, 0.05, y) * pow(sat(1.0 - y / (0.27 + 0.05 * power)), 0.75);
    float body = smoothstep(bodyW, bodyW * 0.35, x + 0.012 * noise(vec2(y * 18.0 - uTime * 5.0, 2.0)) * smoothstep(0.05, 0.2, y)) * step(0.001, bodyW);
    col += body * mix(vec3(0.15, 0.3, 1.0), vec3(5.5, 3.0, 0.95), smoothstep(0.0, 0.07, y)) * power;
    float g = length(q);
    col += fire * power * (0.006 / (g * g + 0.02) + 0.028 * exp(-g * 1.6));
  }
  // Dust drifting through the light.
  for (int i = 0; i < 16; i++) {
    float k = float(i); vec3 h = vec3(hash11(k + 1.0), hash11(k + 31.0), hash11(k + 61.0));
    vec3 c = vec3(-2.6 + 4.6 * fract(h.x + uTime * 0.008), 0.4 + 1.6 * fract(h.y + uTime * 0.012 * (0.4 + h.z)), -1.2 + 2.6 * h.z);
    c.xz += 0.15 * sin(uTime * 0.4 + k);
    vec3 v = c - ro; float a = dot(v, rd); if (a > end) continue;
    float g = length(cross(rd, v)); vec3 lc = c - flame;
    col += fire * power * 0.000035 / (g * g + 0.00004) * 0.5 / (0.3 + dot(lc, lc));
  }
  return col;
}
`;
