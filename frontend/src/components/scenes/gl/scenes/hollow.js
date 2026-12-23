// The Echo-Eater: a tall, faceless figure breathing in red, lit fog.
export default `
float figure(vec3 p, out float mouth) {
  float breath = sin(uTime * 1.1) * 0.03;
  p.x += 0.06 * sin(uTime * 0.35 + p.y * 0.8);
  vec3 q = vec3(abs(p.x), p.y, p.z);
  // Head hangs forward and tilts as if listening.
  vec3 h = p - vec3(0.0, 2.62, 0.16);
  h.xy *= rot(0.22 * sin(uTime * 0.4) + 0.12);
  float head = length(h * vec3(1.45, 1.0, 1.25)) - 0.34;
  float jaw = 0.75 + 0.35 * uTension + 0.15 * sin(uTime * 0.8);
  mouth = length((h - vec3(0.0, -0.13, 0.26)) * vec3(1.5, 1.0 / jaw, 0.8)) - 0.105;
  head = max(head, -mouth) * 0.7;
  float neck = sdCapsule(p, vec3(0, 2.4, 0.08), vec3(0, 2.0, 0), 0.075);
  float chest = length((p - vec3(0, 1.6, 0)) * vec3(1.0, 0.62, 1.5)) - 0.36 - breath;
  chest += 0.018 * sin(p.y * 38.0) * smoothstep(0.5, 0.0, abs(p.y - 1.6));
  float hips = sdCapsule(p, vec3(0, 1.25, 0), vec3(0, 0.7, 0), 0.15);
  float upper = sdCapsule(q, vec3(0.36, 1.95, 0), vec3(0.62, 1.05, 0.08), 0.065);
  float lower = sdCapsule(q, vec3(0.62, 1.05, 0.08), vec3(0.5, 0.05, 0.3), 0.048);
  float legs = sdCapsule(q, vec3(0.12, 0.75, 0), vec3(0.2, -1.2, 0), 0.085);
  float d = smin(head, neck, 0.1);
  d = smin(d, chest, 0.16);
  d = smin(d, hips, 0.25);
  d = smin(d, smin(upper, lower, 0.07), 0.12);
  d = smin(d, legs, 0.12);
  // Fingers, far too long.
  for (int i = 0; i < 4; i++) {
    float a = float(i) * 0.07 - 0.1;
    float curl = 0.05 * sin(uTime * 1.7 + float(i));
    d = smin(d, sdCapsule(q, vec3(0.5, 0.05, 0.3), vec3(0.47 + a, -0.42 + curl, 0.4), 0.014), 0.04);
  }
  return d + 0.012 * noise(p * 14.0);
}
float map(vec3 p, out float mouth) {
  float ground = p.y + 1.15 + 0.12 * noise(p.xz * 1.8);
  return min(figure(p, mouth), ground);
}
float trunks(vec2 uv, float depth) {
  float x = uv.x * depth + depth * 3.7;
  float id = floor(x), f = fract(x) - 0.5;
  f += 0.12 * sin(uv.y * 5.0 + id) + 0.06 * (noise(vec2(uv.y * 14.0, id)) - 0.5);
  float w = 0.06 + 0.1 * hash11(id + depth);
  return smoothstep(w, w - 0.03, abs(f)) * step(0.35, hash11(id * 3.1 + depth));
}
vec3 scene(vec2 uv) {
  float dolly = 4.6 - 1.0 * uTension + 0.25 * sin(uTime * 0.13);
  vec3 ro = vec3(0.35 * sin(uTime * 0.11) + 0.35 * uPointer.x, 1.15 + 0.12 * uPointer.y, dolly);
  vec3 rd = cameraRay(uv, ro, vec3(0, 1.75, 0), 1.35);
  vec3 lightPos = vec3(0.5 * sin(uTime * 0.2), 2.3, -2.6);
  float pulse = 0.8 + 0.2 * sin(uTime * 1.9) * uTension + 0.1 * noise(vec2(uTime * 2.0, 3.0));

  float t = 1.0, mouth = 1.0; bool hit = false;
  for (int i = 0; i < 72; i++) {
    float m; float d = map(ro + rd * t, m);
    if (d < 0.003 * t) { hit = true; mouth = m; break; }
    t += d * 0.8;
    if (t > 11.0) break;
  }
  float end = hit ? t : 11.0;

  // Red backlight, filtered through a dead forest.
  vec2 su = uv - vec2(0.0, 0.12);
  vec3 col = vec3(0.55, 0.055, 0.035) * exp(-4.6 * length(su)) * 0.75 * pulse + vec3(0.006, 0.003, 0.007);
  col *= 1.0 - 0.55 * trunks(uv + uPointer * 0.006, 6.0);
  col *= 1.0 - 0.85 * trunks(uv + uPointer * 0.016, 3.2);

  if (hit) {
    vec3 p = ro + rd * t; float m; vec2 e = vec2(0.004, 0);
    float d0 = map(p, m);
    vec3 n = normalize(vec3(map(p + e.xyy, m), map(p + e.yxy, m), map(p + e.yyx, m)) - d0);
    vec3 l = normalize(lightPos - p);
    float rim = pow(1.0 - sat(dot(n, -rd)), 2.6);
    float back = sat(dot(n, l));
    float front = sat(dot(n, normalize(vec3(-0.5, 0.8, 1.3))));
    float skin = 0.6 + 0.6 * noise(p * vec3(9.0, 5.0, 9.0));
    skin *= 0.55 + 0.9 * fbm(p * 5.0);
    col = vec3(0.02, 0.017, 0.017) * front * skin;
    col += vec3(0.9, 0.12, 0.07) * (rim * 0.42 + back * 0.3) * skin * pulse;
    col += vec3(0.022, 0.018, 0.018) * skin * pow(sat(dot(reflect(rd, n), normalize(vec3(-0.5, 0.8, 1.3)))), 26.0);
    if (mouth < 0.02) {
      col = vec3(0.02, 0.001, 0.001);
      // Uneven needles, longer in the middle, growing from both lips.
      float slot = p.x * 34.0, id = floor(slot), f = abs(fract(slot) - 0.5);
      float side = sign(p.y - 2.49);
      float len = 0.05 + 0.05 * hash11(id + side * 9.0);
      float depth = (abs(p.y - 2.49) - 0.12 + len) / len;
      float teeth = smoothstep(0.0, 0.12, depth * 0.5 - f + 0.02) * step(0.0, depth);
      col += vec3(0.13, 0.095, 0.06) * teeth * (0.4 + 0.6 * depth);
    }
  }

  // Volumetric fog, lit from behind the figure so its shadow falls toward us.
  float dt = end / 26.0;
  float s = dt * hash21(gl_FragCoord.xy + fract(uTime) * 91.0);
  vec3 fog = vec3(0.0); float through = 1.0;
  for (int i = 0; i < 26; i++) {
    vec3 p = ro + rd * s;
    float dens = 0.11 * smoothstep(3.6, -1.2, p.y) * (0.02 + 2.0 * pow(noise(p * 1.1 + vec3(uTime * 0.12, -uTime * 0.05, uTime * 0.18)), 2.0));
    vec3 toL = lightPos - p;
    float m; float shade = smoothstep(-0.05, 0.3, figure(p + normalize(toL) * 0.45, m));
    vec3 lit = vec3(1.0, 0.13, 0.07) * shade * pulse * 1.15 / (1.0 + dot(toL, toL) * 0.55) + vec3(0.012, 0.01, 0.018);
    fog += through * lit * dens * dt * 2.0;
    through *= exp(-dens * dt);
    s += dt;
    if (s > end) break;
  }
  col = col * through + fog;

  // Eyes opening between the trees.
  for (int i = 0; i < 9; i++) {
    float k = float(i);
    vec2 c = vec2((hash11(k + 3.0) - 0.5) * 1.7, 0.02 + 0.36 * hash11(k + 11.0));
    c.x += sign(c.x) * 0.2;
    c += uPointer * 0.01;
    float open = smoothstep(0.0, 0.25, sin(uTime * 0.45 + k * 2.4) + uTension - 0.5) * step(0.06, abs(sin(uTime * 0.8 + k * 1.7)));
    vec2 q = uv - c; q.x = abs(q.x) - 0.013;
    float g = length(q * vec2(1.0, 1.7));
    col += open * vec3(1.0, 0.62, 0.3) * (smoothstep(0.0042, 0.002, g) * 0.8 + 0.00002 / (g * g + 0.00012));
  }
  // Embers drift past the lens.
  for (int i = 0; i < 14; i++) {
    float k = float(i);
    float life = fract(uTime * (0.03 + 0.03 * hash11(k)) + hash11(k + 20.0));
    vec2 c = vec2((hash11(k + 40.0) - 0.5) * 1.9 + 0.06 * sin(uTime * 0.7 + k), life * 1.2 - 0.6);
    float g = length(uv - c);
    col += vec3(1.0, 0.25, 0.08) * 0.000012 / (g * g + 0.000006) * sin(life * PI);
  }
  return col;
}
`;
