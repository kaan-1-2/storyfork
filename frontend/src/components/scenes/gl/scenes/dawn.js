// Sunrise after the longest night: light pours through the pines, over valley mist and a
// village that has just begun to wake.
export default `
const vec3 SUN = normalize(vec3(0.2, 0.115, -1.0));
const vec3 WARM = vec3(1.0, 0.52, 0.2);

const vec3 HOME = vec3(-1.6, -1.35, -15.5);

// Rolling hills around an open valley that holds the village.
float ground(vec2 p) {
  float side = smoothstep(4.0, 17.0, abs(p.x + 1.0) + 0.55 * max(-p.y - 20.0, 0.0));
  float h = -1.45 + 0.4 * noise(p * 0.35);
  if (side > 0.0) {
    vec2 q = p * 0.06 + vec2(3.1, 1.7);
    float hills = 4.4 * noise(q) + 2.0 * noise(q * 2.3 + 4.0) - 2.4;
    h = mix(h, hills, side);
  }
  // The near meadow you are standing on.
  return mix(h, 0.05 + 0.05 * p.x + 0.25 * noise(p * 0.5), smoothstep(-6.5, 0.5, p.y));
}
// Direction of the ray being marched, and how far it may travel before leaving a grid cell.
// Cells limit the step only; map() returns the true distance to a surface.
vec3 heading = vec3(0.0, 0.0, -1.0);
float leap = 9.0;
void limitLeap(vec2 f, float side, float scale) {
  vec2 d = heading.xz;
  d += (step(0.0, d) * 2.0 - 1.0) * 1e-4;
  vec2 e = (side * sign(d) - f) / d;
  leap = min(leap, (max(min(e.x, e.y), 0.0) + 0.02) * scale);
}
// Conifers: drooping tiers with ragged edges. They stand clear of the view to the village.
float pines(vec3 p, float g) {
  const float C = 1.7;
  vec2 c = floor(p.xz / C), f = p.xz - (c + 0.5) * C;
  limitLeap(f, 0.5 * C, 1.0);
  vec2 mid = (c + 0.5) * C;
  float open = abs(mid.x + 1.0) - mix(4.6, 9.0, smoothstep(-2.0, -14.0, mid.y)) + 2.0 * hash21(c + 4.0);
  open = max(open, -mid.y - 22.0);
  if (open < 0.0 || mid.y > -2.5 || hash21(c + 5.0) < 0.28) return 9.0;
  vec2 h = hash22(c);
  f -= (h - 0.5) * 0.6;
  float tall = 1.9 + 1.9 * h.x, y = (p.y - g + 0.1) / tall;
  if (y > 1.05) return (y - 1.0) * tall + 0.03;
  // Far from the branches a plain cone is close enough.
  float cone = length(f) - 0.55 * (1.0 - y) - 0.02;
  if (cone > 0.2) return cone * 0.8;
  float a = atan(f.y, f.x);
  float tier = fract(y * 8.0 + 0.12 * sin(a * 5.0 + h.y * 9.0));
  float r = (0.52 * (1.0 - y) + 0.015) * (1.0 - 0.42 * tier) * (0.86 + 0.16 * sin(a * 9.0 + floor(y * 8.0) * 2.0));
  r = y < 0.09 ? 0.05 : r;
  return (length(f) - r) * 0.55;
}
vec2 homes(vec3 p) {
  vec3 o = (p - HOME) / 1.35;
  float bound = sdBox(o - vec3(0, 1.5, 0), vec3(4.0, 2.9, 4.0));
  if (bound > 0.6) return vec2(bound * 1.35 + 0.1, 2.0);
  vec2 id = clamp(floor(o.xz / 1.55 + 0.5), vec2(-2.0), vec2(2.0));
  vec3 q = vec3(o.x - id.x * 1.55, o.y, o.z - id.y * 1.55);
  q.xz -= (hash22(id + 3.0) - 0.5) * 0.35;
  q.xz *= rot(hash21(id) * 3.0);
  float h = 0.42 + 0.28 * hash21(id + 7.0);
  float walls = sdBox(q - vec3(0, h * 0.5 - 0.2, 0), vec3(0.4, h * 0.5 + 0.2, 0.52));
  float roof = max(dot(vec2(abs(q.x), q.y - h - 0.48), normalize(vec2(0.48, 0.52))), max(abs(q.z) - 0.6, h - 0.06 - q.y));
  float stack = sdBox(q - vec3(0.18, h + 0.38, 0.25), vec3(0.06, 0.26, 0.06));
  if (id == vec2(1.0, 0.0)) {
    // The bell tower, silent at last.
    vec3 t = o - vec3(1.55, 0, 0);
    walls = sdBox(t - vec3(0, 1.3, 0), vec3(0.42, 1.6, 0.42));
    walls = max(walls, -sdBox(t - vec3(0, 2.45, 0), vec3(0.24, 0.28, 0.9)));
    walls = max(walls, -sdBox(t - vec3(0, 2.45, 0), vec3(0.9, 0.28, 0.24)));
    walls = min(walls, length((t - vec3(0, 2.5, 0)) * vec3(1.0, 0.8, 1.0)) - 0.14);
    roof = max(dot(vec2(max(abs(t.x), abs(t.z)), t.y - 4.3), normalize(vec2(1.45, 0.56))), 2.85 - t.y);
    stack = 9.0;
  } else if (hash21(id + 1.0) > 0.86) walls = roof = stack = 0.6;
  vec2 r = vec2(min(walls, stack), 2.0);
  if (roof < r.x) r = vec2(roof, 3.0);
  vec2 f = o.xz - id * 1.55;
  r.x *= 1.15;
  if (max(abs(f.x), abs(f.y)) < 0.775) limitLeap(f, 0.775, 1.35);
  return r;
}
vec2 map(vec3 p) {
  leap = 9.0;
  float g = ground(p.xz);
  vec2 r = vec2((p.y - g) * 0.72, 0.0);
  if (p.y - g < 4.4) { float t = pines(p, g); if (t < r.x) r = vec2(t, 1.0); }
  vec2 h = homes(p); if (h.x < r.x) r = h;
  return r;
}
vec3 normalAt(vec3 p, float e0) {
  vec2 e = vec2(e0, -e0);
  return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x);
}
float sunlight(vec3 p, float reach) {
  heading = SUN;
  float s = 1.0, t = 0.15;
  for (int i = 0; i < 7; i++) {
    float d = map(p + SUN * t).x;
    s = min(s, 7.0 * d / t);
    t += clamp(min(d * 1.3, leap), 0.12, 2.5);
    if (s < 0.02 || t > reach) break;
  }
  return sat(s);
}
vec3 sky(vec3 rd) {
  float h = max(rd.y, 0.0), md = acos(clamp(dot(rd, SUN), -1.0, 1.0));
  vec3 c = mix(vec3(0.42, 0.17, 0.11), vec3(0.085, 0.11, 0.22), smoothstep(0.0, 0.26, h));
  c = mix(c, vec3(0.028, 0.05, 0.12), smoothstep(0.18, 0.65, h));
  c += WARM * (0.62 * exp(-md * 6.0) + 0.24 * exp(-md * 2.2));
  float glare = exp(-md * 2.2);
  vec2 cp = rd.xz / (h + 0.12);
  float cl = fbm(cp * vec2(0.42, 0.85) + vec2(uTime * 0.018, 2.0));
  float wisps = 0.65 * noise(cp * vec2(1.1, 3.2) + vec2(uTime * 0.03, 7.0)) + 0.3 * noise(cp * vec2(2.9, 7.4));
  float dens = smoothstep(0.42, 0.72, cl * 0.75 + wisps * 0.32) * smoothstep(0.02, 0.12, h);
  vec3 lit = mix(vec3(0.17, 0.12, 0.17), vec3(1.0, 0.42, 0.2), exp(-md * 1.9)) * (0.4 + 0.9 * (1.0 - dens));
  c = mix(c, lit, dens * 0.8);
  c += vec3(4.5, 2.6, 1.2) * smoothstep(0.034, 0.028, md);
  // Ranges of wooded hills, each one paler and closer to the colour of the light.
  float az = rd.x / max(-rd.z, 0.2);
  float toward = exp(-1.5 * abs(az - 0.2));
  for (int i = 0; i < 4; i++) {
    float k = float(i);
    float base = 0.085 - 0.043 * k + (0.1 - 0.012 * k) * (noise(vec2(az * (1.6 + 0.5 * k) + k * 7.3, k)) - 0.4);
    base += 0.006 * noise(vec2(az * 17.0, k));
    float line = base;
    // Two overlapping rows of firs give an irregular, natural tree line.
    for (int j = 0; j < 2; j++) {
      float m = float(j), x = az * (112.0 - 19.0 * k) * (1.0 + 0.37 * m) + m * 3.7;
      vec2 r = hash22(vec2(floor(x), k * 9.0 + m));
      float d = abs(fract(x) - 0.3 - 0.4 * r.x) / (0.2 + 0.2 * r.y);
      line = max(line, base + (0.004 + 0.0036 * k) * (0.25 + 1.3 * r.y * r.y) * (1.0 - d * d * 0.4 - d * 0.6));
    }
    vec3 hill = mix(vec3(0.15, 0.125, 0.18), vec3(0.05, 0.05, 0.08), k / 3.0);
    hill += WARM * (glare * 0.3 + toward * 0.12) * (1.0 - 0.2 * k);
    // Mist collects at the foot of every range.
    float foot = smoothstep(base + 0.004, base - 0.075, rd.y);
    float bank = 0.45 + 0.8 * noise(vec2(az * 2.6 + uTime * 0.025 + k * 3.0, rd.y * 14.0 + k));
    hill += (vec3(0.055, 0.06, 0.095) + WARM * toward * 0.3) * foot * bank;
    c = mix(c, hill, smoothstep(line + 0.0009, line - 0.0009, rd.y));
  }
  return c;
}
// Mist fills the valley and drifts between the hills.
float mist(vec3 p) {
  float top = -0.75 + 1.1 * noise(p.xz * 0.16 + vec2(uTime * 0.05, 0.0));
  float body = smoothstep(top + 1.0, top - 1.4, p.y);
  float detail = noise(p * vec3(0.45, 0.9, 0.45) + vec3(uTime * 0.09, -uTime * 0.02, uTime * 0.05));
  return 0.1 * body * (0.25 + 1.2 * detail) * smoothstep(2.0, 10.0, -p.z) + 0.006;
}
vec3 scene(vec2 uv) {
  vec3 ro = vec3(-0.6 + 0.45 * sin(uTime * 0.07) + 0.4 * uPointer.x, 2.75 + 0.1 * sin(uTime * 0.11) + 0.14 * uPointer.y, 3.5 - 0.6 * sin(uTime * 0.045));
  vec3 ta = vec3(0.3, 0.75, -15.0);
  vec3 rd = cameraRay(uv, ro, ta, 1.2);
  heading = rd;
  float t = 0.3, mat = -1.0;
  for (int i = 0; i < 58; i++) {
    vec3 p = ro + rd * t;
    if (p.y > 6.0 && rd.y > 0.0) break;
    vec2 d = map(p);
    if (d.x < 0.0018 * t) { mat = d.y; break; }
    t += min(d.x, leap);
    if (t > 27.0) { mat = -1.0; break; }
  }
  vec3 col = sky(rd);
  if (mat > -0.5) {
    vec3 p = ro + rd * t;
    vec3 n = normalAt(p, 0.004 + 0.0012 * t);
    float sh = sunlight(p + n * 0.05, 18.0);
    // Trees behind the camera's left and right shoulder rake the meadow with shade.
    if (mat < 0.5) sh *= mix(1.0, smoothstep(0.35, 0.62, noise(vec2((p.x - 0.2 * p.z) * 0.75, p.z * 0.12 + 3.0))), 0.8 * smoothstep(-11.0, -4.0, p.z));
    vec3 base;
    if (mat < 0.5) {
      float grass = noise(p.xz * vec2(26.0, 9.0)) * 0.6 + 0.4 * noise(p.xz * 60.0);
      base = mix(vec3(0.045, 0.05, 0.018), vec3(0.095, 0.075, 0.03), noise(p.xz * 0.8)) * (0.35 + 1.1 * grass) * mix(1.0, 0.5, smoothstep(-8.0, 0.0, p.z));
      n = normalize(n + vec3(grass - 0.5, 0, noise(p.xz * 31.0) - 0.5) * 0.7 * exp(-0.05 * t));
    } else if (mat < 1.5) base = vec3(0.018, 0.03, 0.017) * (0.5 + noise(p * 7.0));
    else if (mat < 2.5) base = vec3(0.2, 0.16, 0.12) * (0.6 + 0.6 * noise(p * 8.0));
    else base = vec3(0.075, 0.045, 0.035) * (0.5 + 0.8 * noise(p * vec3(12.0, 20.0, 12.0)));
    float ao = sat(0.35 + 0.65 * map(p + n * 0.5).x / 0.3);
    float dif = sat(dot(n, SUN) * 0.8 + 0.2);
    // Leaves and grass glow when the light comes through them.
    float through = pow(sat(dot(rd, SUN)), 5.0) * (mat < 1.5 ? 0.5 : 0.1);
    col = base * (vec3(3.4, 1.7, 0.7) * (dif + through) * sh + vec3(0.13, 0.16, 0.25) * ao * (0.55 + 0.45 * n.y));
    col += WARM * 0.4 * pow(1.0 - sat(dot(n, -rd)), 4.0) * sh * sat(dot(rd, SUN));
    if (mat > 1.5 && mat < 2.5 && abs(n.y) < 0.3 && p.y < HOME.y + 1.5) {
      vec2 w = fract(vec2(p.x + p.z, p.y) * vec2(2.6, 2.4)) - 0.5;
      float on = step(0.55, hash21(floor(vec2(p.x + p.z, p.y) * vec2(2.6, 2.4)) + 3.0));
      col += vec3(1.0, 0.45, 0.13) * on * smoothstep(0.2, 0.14, max(abs(w.x), abs(w.y)));
    }
    vec3 far = mix(vec3(0.12, 0.115, 0.18), vec3(0.95, 0.42, 0.18), pow(sat(dot(rd, SUN)), 7.0));
    col = mix(col, far, 1.0 - exp(-pow(max(t - 11.0, 0.0) * 0.082, 2.0)));
  }
  // God rays: every step asks whether a hill or a pine stands between it and the sun.
  float end = min(mat > -0.5 ? t : 28.0, 28.0), trans = 1.0;
  float dt = end / 8.0, s = dt * hash21(gl_FragCoord.xy + fract(uTime) * 53.0);
  float phase = 0.16 + 1.5 * pow(sat(dot(rd, SUN)), 9.0);
  vec3 sunSide = normalize(cross(SUN, vec3(0, 1, 0))), sunUp = cross(sunSide, SUN);
  vec3 air = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    vec3 p = ro + rd * s;
    float d = mist(p);
    // Shafts: the canopy pattern seen from the sun, sharpened, plus the hills themselves.
    vec2 gate = vec2(dot(p, sunSide), dot(p, sunUp));
    float lit = smoothstep(0.38, 0.62, noise(gate * vec2(0.75, 0.5) + vec2(uTime * 0.05, 0.0)) * 0.7 + noise(gate * vec2(2.3, 1.1)) * 0.3);
    vec3 l = p + SUN * 9.0;
    lit *= smoothstep(-0.8, 1.2, l.y - ground(l.xz));
    vec3 c = WARM * 2.1 * phase * lit + vec3(0.05, 0.068, 0.125);
    air += trans * c * d * dt; trans *= exp(-d * dt);
    s += dt;
  }
  col = col * trans + air * mix(0.95, 1.15, uTension);
  // Smoke of the first breakfast fires.
  vec3 sp = ro + rd * ((-14.0 - ro.z) / rd.z);
  if (mat < -0.5 || t > length(sp - ro)) {
    for (int i = 0; i < 3; i++) {
      float k = float(i);
      vec2 q = sp.xy - vec2(-4.6 + 2.5 * k + 0.5 * hash11(k), -0.1);
      float x = q.x - 0.07 * q.y * q.y - 0.1 * sin(q.y * 1.8 - uTime * 0.6 + k * 2.0);
      float a = smoothstep(0.1 + 0.13 * q.y, 0.0, abs(x)) * smoothstep(0.0, 0.3, q.y) * smoothstep(3.6, 0.4, q.y);
      a *= 0.4 + 0.8 * noise(vec2(x * 5.0, q.y * 2.0 - uTime * 0.8) + k * 9.0);
      col = mix(col, vec3(0.62, 0.36, 0.24), a * 0.5);
    }
  }
  // Birds leaving the hills.
  for (int i = 0; i < 9; i++) {
    float k = float(i);
    vec2 c = vec2(fract(uTime * 0.011 + 0.1 * hash11(k) + 0.25) * 2.2 - 1.1, 0.27 + 0.03 * sin(uTime * 0.3));
    c += vec2(-abs(k - 4.0) * 0.022, (k - 4.0) * 0.011) + 0.008 * hash22(vec2(k, 2.0));
    vec2 q = (uv - c) * 95.0; float flap = 0.55 * sin(uTime * 7.0 + k * 1.7);
    float w = abs(q.y - abs(q.x) * flap + 0.25 * q.x * q.x);
    col = mix(col, vec3(0.03, 0.025, 0.04), smoothstep(0.17, 0.05, w) * smoothstep(1.0, 0.8, abs(q.x)));
  }
  // Pollen and dust floating in the sunlight.
  for (int i = 0; i < 12; i++) {
    float k = float(i);
    vec2 c = vec2(fract(hash11(k) + uTime * 0.006 * (1.0 + hash11(k + 5.0))) * 2.0 - 1.0, 0.7 * hash11(k + 9.0) - 0.4 + 0.03 * sin(uTime * 0.5 + k));
    float g = length(uv - c);
    col += WARM * 0.000007 / (g * g + 0.000008) * (0.5 + 0.5 * sin(uTime + k * 3.0));
  }
  return col * mix(vec3(0.95), vec3(0.55, 0.42, 0.42), uTension);
}
`;
