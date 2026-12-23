// A forest at night: moonbeams through fog, and unsent letters falling like leaves.
export default `
// Interleaved gradient noise hides the fog's sampling steps.
float dither() { return fract(fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588 * floor(mod(uTime * 60.0, 64.0)), vec2(0.06711056, 0.00583715)))) + 0.4 * hash21(gl_FragCoord.xy + fract(uTime) * 61.0)); }
const vec3 MOON_DIR = vec3(-0.36, 0.52, -0.775);
const vec3 WINDOW = vec3(1.75, 1.25, -15.0);

float forestGround(vec2 p) { return 0.34 * noise(p * 0.45) + 0.07 * noise(p * 2.7) - 0.2; }
float pathX(float z) { return 0.9 * sin(z * 0.16 + 0.4) + 0.2; }

// Direction of the primary ray, so empty cells can be crossed in one step.
vec3 treeRay = vec3(0);
float trees(vec3 p) {
  vec2 id = floor(p.xz / 2.3);
  vec2 q = p.xz - (id + 0.5) * 2.3;
  vec2 leave = (1.15 - q * sign(treeRay.xz)) / max(abs(treeRay.xz), 1e-4);
  vec2 h = hash22(id + 4.7);
  vec2 c = (h - 0.5) * 1.05;
  float wx = (id.x + 0.5) * 2.3 + c.x, wz = (id.y + 0.5) * 2.3 + c.y;
  float keep = step(1.25, abs(wx - pathX(wz))) * step(0.75, abs(wx - 0.05 + wz * 0.115)) * step(-20.0, wz) * step(wz, 1.6);
  float cap = max(min(leave.x, leave.y), 0.0) + 0.07;
  if (keep < 0.5) return cap;
  float y = p.y;
  q -= c + 0.09 * vec2(sin(y * 0.7 + h.x * 20.0), cos(y * 0.6 + h.y * 20.0));
  float r = mix(0.13, 0.33, h.x * h.x) * (1.0 - 0.05 * y);
  if (length(q) - r > 0.95) return min(length(q) - r - 0.65, cap);
  float a = atan(q.y, q.x);
  r += 0.17 * exp(-y * 2.8) * (0.7 + 0.45 * sin(a * 5.0 + h.y * 30.0));
  float d = length(q) - r;
  // Broken lower branches.
  float by = 2.2 + 1.7 * h.y, ba = h.x * TAU;
  vec3 b0 = vec3(0, by, 0), b1 = vec3(0.62 * cos(ba), by + 0.55, 0.62 * sin(ba));
  d = smin(d, sdCapsule(vec3(q.x, y, q.y), b0, b1, 0.03), 0.09);
  d = smin(d, sdCapsule(vec3(q.x, y, q.y), b0 + vec3(0, 0.9, 0), vec3(-b1.x, by + 1.35, -b1.z), 0.022), 0.07);
  return min(d, cap);
}
float cabin(vec3 p) {
  p -= vec3(WINDOW.x, 0.0, WINDOW.z - 0.9);
  float walls = sdBox(p - vec3(0, 0.95, 0), vec3(1.15, 1.0, 0.88));
  vec3 r = p - vec3(0, 2.05, 0);
  float roof = max(dot(vec2(abs(r.x), r.y), normalize(vec2(0.72, 1.0))) - 0.42, max(-r.y - 0.12, abs(r.z) - 1.05));
  float chimney = sdBox(p - vec3(0.6, 2.6, -0.2), vec3(0.13, 0.6, 0.13));
  return min(min(walls, roof), chimney);
}
float forestMap(vec3 p) {
  float g = (p.y - forestGround(p.xz)) * 0.8;
  return min(min(g, trees(p)), cabin(p));
}
// Light that finds a hole in the canopy travels down in long shafts.
float shafts(vec3 p) {
  vec2 c = p.xz - MOON_DIR.xz * (p.y / MOON_DIR.y);
  return smoothstep(0.46, 0.80, noise(c * 1.45 + vec2(uTime * 0.035, 0.0)));
}
vec3 forestNormal(vec3 p, float t) {
  vec2 e = vec2(0.003 + 0.0012 * t, 0);
  float d = forestMap(p);
  return normalize(vec3(forestMap(p + e.xyy), forestMap(p + e.yxy), forestMap(p + e.yyx)) - d);
}
vec3 scene(vec2 uv) {
  vec3 ro = vec3(0.12 * sin(uTime * 0.17) + 0.3 * uPointer.x, 1.42 + 0.03 * sin(uTime * 0.6) + 0.1 * uPointer.y, 1.7 - 0.7 * sin(uTime * 0.05));
  vec3 rd = cameraRay(uv, ro, vec3(0.45, 1.75, -9.0), 1.0);
  vec3 moon = vec3(0.42, 0.6, 0.95);

  treeRay = rd;
  float t = 0.25; bool hit = false;
  for (int i = 0; i < 64; i++) {
    float d = forestMap(ro + rd * t);
    if (d < 0.0016 * t) { hit = true; break; }
    t += d * 0.92;
    if (t > 24.0) break;
  }
  t = min(t, 24.0);
  treeRay = vec3(0);

  float toMoon = sat(dot(rd, MOON_DIR));
  vec3 sky = vec3(0.012, 0.022, 0.045) + moon * (0.12 * pow(toMoon, 5.0) + 0.5 * pow(toMoon, 40.0));
  float leaves = hit ? 0.0 : fbm(rd.xy / max(-rd.z, 0.2) * 7.0 + vec2(0.05 * sin(uTime * 0.4), 0.0));
  sky *= 1.0 - 0.9 * smoothstep(0.36, 0.56, leaves + rd.y * 0.3 - 0.05);
  vec3 col = sky;

  if (hit) {
    vec3 p = ro + rd * t, n = forestNormal(p, t);
    bool ground = p.y < forestGround(p.xz) + 0.05;
    bool house = cabin(p) < 0.03;
    float tex;
    vec3 alb;
    if (ground) {
      tex = fbm(p.xz * 9.0);
      alb = mix(vec3(0.03, 0.026, 0.02), vec3(0.085, 0.075, 0.055), tex);
      // Letters that have already landed.
      for (int k = 0; k < 2; k++) {
        vec2 g = p.xz * (1.5 + float(k) * 0.8) + float(k) * 5.3, id = floor(g);
        vec2 h = hash22(id + 31.0);
        vec2 q = rot(h.x * TAU) * (fract(g) - 0.5 - (h - 0.5) * 0.3);
        float s = sdBox(q, vec2(0.17, 0.11));
        float paper = smoothstep(0.012, 0.0, s) * step(0.45, h.y);
        float ink = step(0.55, noise(vec2(q.x * 70.0, floor(q.y * 45.0)))) * step(0.5, fract(q.y * 45.0));
        alb = mix(alb, vec3(0.55, 0.52, 0.44) * (1.0 - 0.45 * ink), paper);
      }
      n = normalize(n + 0.35 * vec3(noise(p.xz * 22.0) - 0.5, 0.0, noise(p.zx * 22.0 + 5.0) - 0.5));
    } else {
      float a = atan(n.z, n.x);
      tex = noise(vec2(a * 9.0 + noise(p.y * vec2(1.5, 0.0)) * 3.0, p.y * 2.2)) * 0.6 + 0.4 * noise(vec2(a * 26.0, p.y * 7.0));
      alb = mix(vec3(0.018, 0.016, 0.016), vec3(0.11, 0.095, 0.085), tex * tex);
      n = normalize(n + (tex - 0.5) * 0.5 * vec3(-n.z, 0.15, n.x));
      if (house) alb = vec3(0.045, 0.035, 0.03) * (0.6 + 0.6 * step(0.12, fract(p.y * 5.0)));
    }
    float ao = sat(0.25 + forestMap(p + n * 0.22) / 0.22 * 0.75);
    float beam = shafts(p);
    float dif = sat(dot(n, MOON_DIR));
    float rim = pow(1.0 - sat(dot(n, -rd)), 3.0) * sat(0.4 + dot(rd, MOON_DIR));
    col = alb * moon * (dif * (0.35 + 4.5 * beam) + rim * 2.4 + 0.10 * (0.5 + 0.5 * n.y) + 0.22 * sat(dot(n, normalize(vec3(0.5, 0.3, 0.9))))) * ao;
    vec3 tw = WINDOW + vec3(0, 0, 0.6) - p;
    col += alb * vec3(1.0, 0.45, 0.13) * 3.2 * sat(dot(n, normalize(tw))) / (0.6 + dot(tw, tw)) * flicker(2.0);
    if (house && p.z > WINDOW.z - 0.1) {
      vec2 w = p.xy - WINDOW.xy;
      float pane = smoothstep(0.02, 0.0, sdBox(w, vec2(0.36, 0.42)));
      pane *= 0.12 + 0.88 * smoothstep(0.015, 0.035, min(abs(w.x), abs(w.y - 0.05)));
      // Someone stands inside, not quite still.
      float who = min(length(w - vec2(0.09 + 0.05 * sin(uTime * 0.21), 0.05)) - 0.075, sdBox(w - vec2(0.09 + 0.05 * sin(uTime * 0.21), -0.24), vec2(0.11, 0.2)));
      pane *= 1.0 - 0.9 * smoothstep(0.03, 0.0, who);
      col += vec3(1.0, 0.43, 0.11) * pane * 2.6 * flicker(2.0);
    }
  }

  // Letters in the air.
  for (int i = 0; i < 18; i++) {
    float k = float(i), h1 = hash11(k + 1.7), h2 = hash11(k + 9.1), h3 = hash11(k + 23.0);
    float fall = fract(h1 + uTime * (0.022 + 0.018 * h2));
    float z = -0.4 - 8.0 * h3 * h3;
    float sway = uTime * (0.7 + h2) + k;
    vec3 c = vec3((h2 - 0.5) * (3.0 - z * 0.9) + 0.35 * sin(sway) + 0.2, 4.6 - fall * 4.8, z + 0.2 * cos(sway * 0.8));
    vec3 n = normalize(vec3(sin(sway * 1.1) * 0.8, 0.55 + 0.4 * sin(sway * 0.7 + k), cos(sway * 0.9)));
    float lt = dot(c - ro, n) / dot(rd, n);
    if (lt < 0.3 || lt > t) continue;
    vec3 lp = ro + rd * lt - c;
    if (dot(lp, lp) > 0.05) continue;
    vec3 a = normalize(cross(n, vec3(0.3, 0.2, 1.0))), b = cross(n, a);
    vec2 q = vec2(dot(lp, a), dot(lp, b));
    float s = sdBox(q, vec2(0.125, 0.085));
    if (s > 0.0) continue;
    float ink = step(0.52, noise(vec2(q.x * 95.0, floor(q.y * 70.0) + k))) * step(0.55, fract(q.y * 70.0)) * step(s, -0.016);
    float fold = 0.8 + 0.2 * smoothstep(-0.01, 0.01, q.x);
    float lit = 0.10 + 0.55 * abs(dot(n, MOON_DIR)) * (0.35 + 1.6 * shafts(c));
    vec3 paper = vec3(0.88, 0.82, 0.68) * fold * (1.0 - 0.6 * ink) * (0.85 + 0.3 * noise(q * 60.0));
    col = paper * (moon * lit * 1.15 + vec3(1.0, 0.45, 0.15) * 0.05);
    t = lt;
  }

  // Fog, brighter where the shafts pass through it.
  float dt = t / 17.0, s = dt * dither();
  float phase = 0.25 + 1.3 * pow(sat(dot(rd, MOON_DIR) * 0.5 + 0.5), 5.0);
  vec3 fog = vec3(0.0); float through = 1.0;
  for (int i = 0; i < 17; i++) {
    vec3 p = ro + rd * s;
    float dens = 0.022 + 0.13 * exp(-max(p.y, 0.0) * 0.75) * noise(p * vec3(0.55, 0.9, 0.55) + vec3(uTime * 0.07, 0.0, uTime * 0.05));
    vec3 tw = WINDOW + vec3(0, 0, 0.8) - p;
    vec3 lit = moon * (0.03 + 1.25 * shafts(p) * smoothstep(5.5, 1.0, p.y)) * phase;
    lit += vec3(1.0, 0.42, 0.12) * 1.1 / (0.7 + dot(tw, tw)) * flicker(2.0);
    fog += through * lit * dens * dt;
    through *= exp(-dens * dt * 1.1);
    s += dt;
  }
  col = col * through + fog * (1.0 - 0.35 * uTension);
  // Fear drains the moonlight and lets the edges of the wood close in.
  col *= mix(1.0, 1.0 - 0.55 * smoothstep(0.25, 0.85, length(uv * vec2(0.8, 1.0))), uTension);
  return col * 1.25;
}
`;
