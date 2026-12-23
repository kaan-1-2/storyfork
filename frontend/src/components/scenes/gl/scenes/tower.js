// Inside the clock tower: moonlight pours through the great translucent dial, past turning
// brass wheels, and throws the shadow of the clock across the dusty air.
export default `
const vec3 DIAL = vec3(0.0, 2.75, 0.0);
const float DR = 2.35;
const vec3 LDIR = vec3(0.13, 0.36, -0.92); // toward the moon

float handShape(vec2 p, float a, float len, float w) {
  p *= rot(a);
  float d = sdBox(p - vec2(0, len * 0.42), vec2(w * mix(1.0, 0.35, sat(p.y / len)), len * 0.58));
  d = min(d, abs(length(p - vec2(0, len * 0.72)) - w * 2.6) - w * 0.7);
  return min(d, length(p) - w * 2.4);
}
// 1 where the dial lets light through, 0 where iron blocks it.
float dial(vec2 p, float blur) {
  float r = length(p), a = atan(p.x, p.y);
  if (r > DR) return 0.0;
  float d = DR - r - 0.03;
  // The haze only needs the bold shapes; numerals and ticks are for the glass itself.
  bool fine = blur < 0.04;
  d = min(d, abs(r - 2.12) - 0.018);
  d = min(d, abs(r - 1.50) - 0.022);
  d = min(d, abs(r - 0.55) - 0.02);
  // Roman numerals: an optional V or X followed (or, for nine, preceded) by strokes.
  if (fine && abs(r - 1.81) < 0.3) {
  float ha = a * 12.0 / TAU, hid = mod(floor(ha + 0.5), 12.0);
  float la = (fract(ha + 0.5) - 0.5) * TAU / 12.0;
  vec2 q = vec2(sin(la) * r, cos(la) * r - 1.81);
  float hour = hid < 0.5 ? 12.0 : hid, num = 1.0;
  float ones = hour < 4.5 ? hour : hour < 8.5 ? hour - 5.0 : hour == 9.0 ? 1.0 : hour - 10.0;
  float big = hour < 4.5 ? 0.0 : 0.23, wide = big + ones * 0.085;
  float side = hour == 9.0 ? -1.0 : 1.0;
  float bx = q.x * side + wide * 0.5 - big * 0.5;
  if (hour > 8.5) num = min(sdSegment(vec2(bx, q.y), vec2(-0.08, -0.2), vec2(0.08, 0.2)), sdSegment(vec2(bx, q.y), vec2(0.08, -0.2), vec2(-0.08, 0.2))) - 0.02;
  else if (hour > 4.5) num = min(sdSegment(vec2(bx, q.y), vec2(0.0, -0.2), vec2(-0.08, 0.2)), sdSegment(vec2(bx, q.y), vec2(0.0, -0.2), vec2(0.08, 0.2))) - 0.02;
  if (ones > 0.5) {
    float x = q.x * side + wide * 0.5 - big - 0.0425, i = clamp(floor(x / 0.085 + 0.5), 0.0, ones - 1.0);
    num = min(num, sdBox(vec2(x - i * 0.085, q.y), vec2(0.019, 0.2)));
  }
  num = min(num, sdBox(vec2(q.x, abs(q.y) - 0.205), vec2(wide * 0.5 + 0.02, 0.011)));
  d = min(d, num);
  }
  if (fine && r > 2.1) {
  float ma = a * 60.0 / TAU; float mx = (fract(ma + 0.5) - 0.5) * TAU / 60.0 * r;
  d = min(d, sdBox(vec2(mx, r - 2.2), vec2(0.013, 0.05)));
  }
  // Glazing bars of the inner window.
  if (r < 1.5) {
    float ba = (fract(a * 6.0 / TAU) - 0.5) * TAU / 6.0;
    d = min(d, max(abs(r * sin(ba)) - 0.014, 0.55 - r));
  }
  // The minute hand lurches once a second, like a mechanism under strain.
  float s = uTime * 0.5, tk = floor(s) + smoothstep(0.0, 0.12, fract(s)) + 0.12 * exp(-fract(s) * 9.0) * sin(fract(s) * 60.0);
  float m = tk * TAU / 60.0 + 5.4;
  d = min(d, handShape(p, m, 1.95, 0.035));
  d = min(d, handShape(p, 5.75 + tk * TAU / 720.0, 1.25, 0.055));
  return smoothstep(-blur, blur, d);
}
// Every pane of old glass has its own grime, so the light falls in separate shafts.
float pane(vec2 g) {
  float r = length(g), a = atan(g.x, g.y);
  vec2 id = vec2(mod(floor(a * 6.0 / TAU + 0.5), 6.0), r > 1.5 ? 3.0 : r > 0.55 ? 2.0 : 1.0);
  return r > 1.5 ? 0.35 : 0.22 + 1.15 * pow(hash21(id + 4.0), 1.6);
}
float moonlight(vec3 p, float blur) {
  if (p.z < 0.0) return 0.0;
  vec3 h = p - LDIR * (p.z / LDIR.z);
  if (length(h.xy - DIAL.xy) > DR) return 0.0;
  return dial(h.xy - DIAL.xy, blur) * pane(h.xy - DIAL.xy) * (0.75 + 0.35 * noise(h.xy * 0.8 + uTime * 0.05));
}

float gear(vec3 p, float r, float teeth, float a, float th) {
  float L = length(p.xy);
  if (max(L - r, abs(p.z) - th) > 0.35) return max(L - r, abs(p.z) - th) - 0.12;
  p.xy *= rot(a);
  float an = atan(p.y, p.x);
  float tooth = clamp(sin(an * teeth) * 1.8, -1.0, 1.0) * 0.055;
  float d = max(L - r - tooth, -(L - r * 0.76));
  float k = 5.0, sa = (fract(an * k / TAU) - 0.5) * TAU / k;
  float spoke = max(abs(L * sin(sa)) - 0.05 * (0.6 + r * 0.5), L - r * 0.8);
  d = min(d, min(spoke, L - r * 0.2));
  d = max(d, abs(p.z) - th);
  d = max(d, -(L - r * 0.07));
  return (length(vec2(max(d + 0.015, 0.0), 0.0)) - 0.015 + min(d + 0.015, 0.0)) * 0.75;
}
float gears(vec3 p) {
  float slab = max(abs(p.z - 1.8) - 0.45, 1.05 - abs(p.x));
  if (slab > 0.12) return slab;
  float t = uTime * 0.32;
  float d = gear(p - vec3(-2.75, 1.15, 1.7), 1.25, 30.0, t, 0.11);
  d = min(d, gear(p - vec3(-1.73, 0.0, 1.7), 0.31, 8.0, -t * 3.75 + 0.2, 0.13));
  d = min(d, gear(p - vec3(-3.15, 3.45, 2.1), 1.0, 24.0, -t * 1.25, 0.09));
  d = min(d, gear(p - vec3(2.95, 1.55, 1.5), 1.45, 36.0, -t * 0.83, 0.12));
  d = min(d, gear(p - vec3(2.75, 3.75, 2.0), 0.78, 20.0, t * 1.5, 0.09));
  d = min(d, gear(p - vec3(1.62, 0.18, 1.5), 0.42, 11.0, t * 2.75, 0.13));
  return d;
}
float frameWork(vec3 p) {
  float d = sdBox(p - vec3(0, 5.55, 1.2), vec3(6.0, 0.16, 0.18));
  d = min(d, length(vec2(p.y - 1.15, p.x + 2.75)) - 0.07);
  d = min(d, length(vec2(p.y - 1.55, p.x - 2.95)) - 0.08);
  vec3 q = p; q.x = abs(q.x) - 4.1; q.xy *= rot(0.12);
  d = min(d, sdBox(q - vec3(0, 2.0, 1.0), vec3(0.2, 5.0, 0.2)));
  // Pendulum swinging low in front of the dial.
  vec3 s = p - vec3(0, 7.2, 0.85); s.xy *= rot(0.11 * sin(uTime * PI * 0.5));
  d = min(d, max(length(s.xz) - 0.028, abs(s.y + 3.6) - 3.6));
  d = min(d, max(length(s.xy + vec2(0, 6.35)) - 0.33, abs(s.z) - 0.05));
  return d;
}
float wall(vec3 p) {
  vec2 b = vec2(p.x / 0.62, p.y / 0.3); b.x += 0.5 * mod(floor(b.y), 2.0);
  vec2 f = abs(fract(b) - 0.5);
  if (p.z > 0.4) return p.z;
  float relief = 0.05 * smoothstep(0.5, 0.42, max(f.x, f.y)) + 0.05 * noise(p * 5.0);
  return max(p.z + 0.12 - relief, -(length(p.xy - DIAL.xy) - DR - 0.06));
}
float map(vec3 p) {
  float d = min(gears(p), frameWork(p));
  d = min(d, wall(p));
  float ring = length(vec2(length(p.xy - DIAL.xy) - DR - 0.08, p.z - 0.02)) - 0.12;
  d = min(d, ring);
  float board = 0.012 * smoothstep(0.44, 0.5, abs(fract(p.x * 2.2) - 0.5));
  return min(d, p.y + 1.15 + board);
}
vec3 scene(vec2 uv) {
  float tall = smoothstep(1.2, 0.5, uRes.x / uRes.y); // portrait screens get their own framing
  float drift = uTime * 0.12;
  vec3 ro = vec3(0.45 * sin(drift) + 0.4 * uPointer.x, 1.5 + 0.12 * sin(drift * 1.7) + 0.15 * uPointer.y, 7.0 - 0.7 * uTension);
  vec3 rd = cameraRay(uv, ro, vec3(0.0, 1.95 - 0.3 * tall, 0.0), 1.12 - 0.42 * tall);
  rd.xy *= rot(0.04 * uTension * sin(uTime * 0.3));
  float power = 1.0 - 0.3 * uTension;
  vec3 moon = mix(vec3(0.78, 0.86, 1.0), vec3(0.62, 0.76, 0.95), uTension) * power;

  float t = 1.5; bool hit = false;
  for (int i = 0; i < 64; i++) {
    float d = map(ro + rd * t);
    if (d < 0.0012 * t) { hit = true; break; }
    t += d * 0.9;
    if (t > 16.0) break;
  }
  float tg = -ro.z / rd.z;
  vec3 col = vec3(0.0); float end = min(t, 16.0);
  if (tg > 0.0 && tg < end) {
    vec2 g = (ro + rd * tg).xy - DIAL.xy;
    if (length(g) < DR) {
      end = tg;
      float lit = dial(g, 0.006);
      // Old milk glass, brightest where the moon hangs behind it, with clouds sliding past.
      vec2 mp = g - vec2(0.5 + 0.1 * sin(uTime * 0.07), 0.75);
      float cloud = fbm(g * 0.8 + vec2(uTime * 0.05, 0.0));
      float bright = 0.10 + 0.9 * exp(-dot(mp, mp) * 0.75) + 0.9 * smoothstep(0.62, 0.52, length(mp));
      bright *= 0.45 + 0.95 * cloud;
      float stain = 0.68 + 0.5 * fbm(g * 3.1 + 5.0) - 0.28 * smoothstep(1.5, 2.3, length(g));
      col = moon * bright * stain * (0.45 + 0.75 * pane(g)) * lit + vec3(0.008, 0.007, 0.007);
      // The face that sleeps behind the glass turns up as the fear does.
      vec2 f = g - vec2(-0.1 + 0.05 * sin(uTime * 0.2), 0.1);
      float face = smoothstep(1.25, 0.75, length(f * vec2(1.25, 0.9)));
      float ex = abs(f.x) - 0.38;
      float eyes = smoothstep(0.22, 0.06, length(vec2(ex, (f.y - 0.22) * 1.7)));
      float mouth = smoothstep(0.16, 0.03, length(vec2(f.x * 0.45, f.y + 0.55)));
      float show = smoothstep(0.35, 0.9, uTension) * (0.75 + 0.25 * sin(uTime * 0.4));
      col *= 1.0 - show * (0.32 * face + 0.5 * max(eyes, mouth) * face);
    }
  }
  if (hit && end == t) {
    vec3 p = ro + rd * t; vec2 e = vec2(0.003, 0); float d = map(p);
    vec3 n = normalize(vec3(map(p + e.xyy), map(p + e.yxy), map(p + e.yyx)) - d);
    float ao = sat(0.25 + 0.75 * map(p + n * 0.15) / 0.13) * sat(0.4 + 0.6 * map(p + n * 0.5) / 0.4);
    bool brass = gears(p) < 0.01, floorHit = p.y < -1.08;
    float wear = fbm(p.xy * 3.0 + p.z);
    vec3 alb = brass ? mix(vec3(0.40, 0.30, 0.12), vec3(0.10, 0.12, 0.08), smoothstep(0.5, 0.75, wear)) * (0.25 + wear) : vec3(0.11, 0.095, 0.08) * (0.4 + wear);
    if (floorHit) alb = vec3(0.13, 0.08, 0.05) * (0.35 + 0.9 * noise(vec2(p.x * 26.0, p.z * 1.3)) * (0.5 + wear)) * (0.5 + 0.5 * hash11(floor(p.x * 2.2 + 0.0)));
    vec3 l = normalize(LDIR);
    // Lathe marks catch the lamp as a soft double fan that stays put while the wheel turns.
    float brushed = 0.0;
    if (brass && abs(n.z) > 0.8) {
      vec2 hub = p.x < 0.0 ? (p.y > 2.42 ? vec2(-3.15, 3.45) : p.x > -2.0 && p.y < 0.35 ? vec2(-1.73, 0.0) : vec2(-2.75, 1.15)) : (p.y > 3.0 ? vec2(2.75, 3.75) : p.x < 2.05 && p.y < 0.65 ? vec2(1.62, 0.18) : vec2(2.95, 1.55));
      vec2 w = p.xy - hub; float an = atan(w.y, w.x) - 0.6;
      brushed = pow(abs(cos(an)), 9.0) * (0.85 + 0.15 * noise(vec2(length(w) * 120.0, 3.0))) * 1.6;
    }
    float lt = moonlight(p + n * 0.02, 0.05);
    float blocked = 1.0;
    if (floorHit) { float s = 0.1; for (int i = 0; i < 10; i++) { float m = min(gears(p + l * s), frameWork(p + l * s)); blocked = min(blocked, 7.0 * m / s); s += clamp(m, 0.12, 0.8); } blocked = sat(blocked); }
    vec3 toDial = normalize(DIAL + vec3(0, 0, 0.1) - p); float dd = length(DIAL - p);
    vec3 r = reflect(rd, n);
    col = alb * moon * (lt * blocked * sat(dot(n, l)) * 3.2 + sat(dot(n, toDial) * 0.7 + 0.3) * 0.55 / (1.0 + dd * dd * 0.3));
    float gl = pow(sat(dot(r, toDial)), brass ? 9.0 : 16.0);
    col += moon * (brass ? vec3(1.0, 0.62, 0.25) : vec3(0.5)) * gl * (brass ? 0.55 : 0.06);
    // A lamp left burning behind the reader keeps the brass alive.
    vec3 lp = vec3(-0.6, -0.5, 4.3), k = lp - p; float r2 = dot(k, k); k = normalize(k);
    float fl = flicker(2.0) * (1.0 - 0.5 * uTension);
    col += vec3(1.0, 0.66, 0.34) * fl * (alb * sat(dot(n, k)) * (brass ? 0.55 : 1.0) + (brass ? 1.0 : 0.04) * alb * (6.0 * pow(sat(dot(r, k)), 16.0) + 2.6 * brushed)) / (0.6 + r2 * 0.2);
    col *= ao;
  }
  // God rays: every sample asks the dial whether moonlight reaches it.
  float dt = end / 14.0, s = dt * hash21(gl_FragCoord.xy + fract(uTime) * 71.0);
  float rays = 0.0;
  for (int i = 0; i < 14; i++) {
    vec3 p = ro + rd * s;
    rays += moonlight(p, 0.11) * (0.35 + 1.1 * noise(p * 0.9 + vec3(uTime * 0.07, -uTime * 0.04, 0))) * dt;
    s += dt;
  }
  col = col * exp(-end * 0.035) + moon * rays * (0.012 + 0.012 * rays);
  // Dust turning over in the light.
  for (int i = 0; i < 22; i++) {
    float k = float(i);
    vec3 q = vec3((hash11(k) - 0.5) * 4.5 + 0.35 * sin(uTime * 0.12 + k), 0.2 + 3.2 * fract(hash11(k + 7.0) - uTime * 0.012), 1.5 + 4.0 * hash11(k + 19.0));
    vec3 to = q - ro; float al = dot(to, rd), g2 = dot(to, to) - al * al;
    if (al < end) col += moon * 0.000028 / (g2 + 0.00004) * (0.1 + moonlight(q, 0.05)) * 0.5;
  }
  // Lift the light off the haze so the corners stay truly dark.
  return max(col - vec3(0.010, 0.011, 0.013), 0.0) * 1.35;
}
`;
