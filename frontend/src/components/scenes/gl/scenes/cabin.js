// Beside the captain's bed: a table, a window full of stars, and a cup that is still warm.
// Variant 1 looks up to the lamp through which the ship speaks.
export default `
const vec3 CUP = vec3(0.10, 0.0, 0.35);
const vec3 LAMP = vec3(0.52, 1.02, 1.36);
float cup(vec3 p) {
  vec3 q = p - CUP; float r = length(q.xz);
  float d = max(r - 0.135 - 0.05 * q.y, abs(q.y - 0.14) - 0.14) - 0.008;
  d = max(d, -max(r - 0.118 - 0.05 * q.y, 0.03 - q.y));
  vec3 h = q - vec3(-0.17, 0.15, 0.0);
  return smin(d, max(length(vec2(length(h.xy) - 0.075, h.z)) - 0.018, -0.0), 0.02);
}
float room(vec3 p) {
  float d = max(p.y, p.z - 0.95) ;                            // table
  d = max(d, -(p.z + 1.6));
  float wall = 1.5 - p.z - 0.04 * smoothstep(0.02, 0.05, abs(mod(p.x + 0.1, 1.1) - 0.55));
  float r = length(p.xy - vec2(-0.28, 0.86));
  wall = max(wall, 0.44 - r);
  d = min(d, wall);
  d = min(d, length(vec2(r - 0.47, p.z - 1.46)) - 0.055);     // window frame
  float a = mod(atan(p.y - 0.86, p.x + 0.28) + 0.196, 0.3927) - 0.196;
  d = min(d, length(vec3(r * cos(a) - 0.47, r * sin(a), p.z - 1.395)) - 0.016);
  vec3 l = p - LAMP; d = min(d, max(length(l.xy) - 0.15, abs(l.z) - 0.05) - 0.02);
  return d;
}
float map(vec3 p) { return min(room(p), cup(p)); }
vec3 normalAt(vec3 p) { vec2 e = vec2(0.0015, 0); float d = map(p); return normalize(vec3(map(p + e.xyy), map(p + e.yxy), map(p + e.yyx)) - d); }
float shadow(vec3 p, vec3 l, float far) { float s = 1.0, t = 0.03; for (int i = 0; i < 24; i++) { float d = map(p + l * t); s = min(s, 11.0 * d / t); t += clamp(d, 0.02, 0.2); if (s < 0.01 || t > far) break; } return sat(s); }
float speech() { return 0.35 + 0.65 * smoothstep(0.35, 0.7, noise(vec2(uTime * 5.0, 3.0))) * smoothstep(0.3, 0.5, noise(vec2(uTime * 0.6, 8.0))); }
vec3 scene(vec2 uv) {
  uv.x = -uv.x; uv *= fit(0.30);
  float nine = step(0.5, uVariant);
  vec3 ro = vec3(0.25 + 0.10 * sin(uTime * 0.11) + 0.06 * uPointer.x, 0.62 + 0.05 * uPointer.y + 0.1 * nine, -1.55 + 0.35 * uStory);
  vec3 ta = mix(vec3(-0.02, 0.21, 0.6), vec3(0.10, 0.66, 0.9), nine);
  vec3 rd = cameraRay(uv, ro, ta, 1.18);
  float t = 0.1; for (int i = 0; i < 100; i++) { float d = map(ro + rd * t); if (d < 0.0006) break; t += d * 0.8; if (t > 5.0) break; }
  vec3 col = vec3(0.0);
  float say = speech();
  vec3 ice = vec3(0.30, 0.55, 0.85), amber = mix(vec3(0.35, 0.7, 1.0), vec3(1.0, 0.60, 0.22), nine);
  if (t > 4.9) {
    vec2 s = rd.xy / rd.z + vec2(uTime * 0.003, 0.0);
    col = vec3(0.002, 0.004, 0.009) + vec3(0.8, 0.9, 1.0) * (stars(s, 20.0) + 0.6 * stars(s + 3.0, 44.0));
    float band = s.y - 0.35 - 0.6 * s.x; col += vec3(0.05, 0.07, 0.14) * exp(-band * band * 16.0) * fbm(s * 7.0);
  } else {
    vec3 p = ro + rd * t, n = normalAt(p); float inCup = step(cup(p), 0.004);
    vec3 alb = vec3(0.12, 0.13, 0.145) * (0.6 + 0.6 * fbm(p.xy * 5.0)); float gloss = 0.25;
    if (p.y < 0.01 && n.y > 0.7) { float grain = noise(vec2(p.x * 2.0 + 0.4 * noise(p.xz * 3.0), p.z * 38.0)); alb = mix(vec3(0.13, 0.075, 0.04), vec3(0.24, 0.14, 0.075), grain); gloss = 0.5; }
    if (inCup > 0.5) { alb = vec3(0.66, 0.62, 0.54); gloss = 0.8; vec3 q = p - CUP; alb = mix(alb, vec3(0.10, 0.22, 0.42), smoothstep(0.006, 0.0, abs(q.y - 0.21) - 0.012)); }
    vec3 l = normalize(vec3(-0.45, 0.75, 0.55)); // starlight through the window
    float sh = shadow(p + n * 0.004, l, 1.6);
    col = alb * ice * 0.10 * (0.5 + 0.5 * n.y) + alb * ice * 0.35 * sat(dot(n, l)) * sh;
    vec3 lamp = LAMP + vec3(0, 0, -0.35), v = lamp - p; float r2 = dot(v, v); v /= sqrt(r2);
    float ls = shadow(p + n * 0.004, v, sqrt(r2));
    col += alb * amber * (0.32 + 0.45 * say) * sat(dot(n, v)) * ls / (0.18 + r2);
    v = vec3(-1.1, 1.0, -0.6) - p; r2 = dot(v, v); v /= sqrt(r2); // the open bed glows behind the reader
    col += alb * vec3(1.0, 0.72, 0.42) * 0.55 * sat(dot(n, v)) * shadow(p + n * 0.004, v, 1.2) / (0.3 + r2);
    col += gloss * amber * 0.5 * pow(sat(dot(reflect(rd, n), normalize(lamp - p))), 50.0) * ls;
    vec2 k = p.xy - LAMP.xy; float ring = length(k);
    if (p.z > 1.2 && ring < 0.15) col += amber * (0.25 + 1.9 * say) * (smoothstep(0.012, 0.0, abs(ring - 0.115) - 0.012) + 0.6 * step(ring, 0.095) * smoothstep(0.35, 0.1, length(fract(k * 36.0) - 0.5)));
    // Frost sits in the corners of the window and on the frame.
    float r = length(p.xy - vec2(-0.28, 0.86)), fr = smoothstep(0.62, 0.42, r + 0.25 * fbm(p.xy * 9.0)) * step(1.3, p.z);
    col = mix(col, vec3(0.16, 0.24, 0.32), fr * 0.35);
    // The coffee, black and shining.
    vec3 c = ro + rd * ((0.235 - ro.y) / rd.y) - CUP;
    if (rd.y < 0.0 && length(c.xz) < 0.128) col = vec3(0.022, 0.010, 0.005) + amber * 0.12 * pow(noise(c.xz * 22.0 + uTime * 0.3), 5.0) + ice * 0.05 * smoothstep(0.10, 0.128, length(c.xz));
  }
  // Steam: it is warm. It rises more plainly the longer the reader looks.
  vec3 f = normalize(ta - ro), rr = normalize(cross(f, vec3(0, 1, 0))), up = cross(rr, f), c = CUP + vec3(0, 0.27, 0) - ro;
  vec2 q = uv - vec2(dot(c, rr), dot(c, up)) / dot(c, f) * 1.18;
  float h = q.y / 0.42;
  if (h > -0.05 && h < 1.0) {
    float sway = 0.05 * h * sin(h * 7.0 - uTime * 0.9) + 0.07 * (fbm(vec2(h * 3.0 - uTime * 0.35, 2.0)) - 0.5);
    float body = exp(-pow((q.x - sway) / (0.030 + 0.065 * h), 2.0)), curls = fbm(vec2(q.x * 17.0, q.y * 9.0 - uTime * 0.55) + fbm(q * 13.0 - uTime * 0.2));
    col += mix(vec3(0.55, 0.62, 0.70), amber, 0.3) * body * smoothstep(0.38, 0.75, curls) * smoothstep(-0.05, 0.1, h) * (1.0 - h) * (0.16 + 0.24 * uStory) * (1.0 - 0.55 * nine);
  }
  vec3 lv = LAMP - ro; float al = dot(lv, rd), m = length(lv - rd * al); col += amber * (0.3 + say) * 0.0035 / (m * m + 0.02);
  // Ice on the eyelashes, melting while the captain wakes.
  float rim = length(uv * vec2(0.75, 1.25)) * 1.5 + 0.35 * fbm(uv * 8.0) + 0.22 * rime(uv * 6.0);
  float lash = smoothstep(0.62, 1.05, rim - 0.5 * uStory) * (1.0 - nine);
  col = mix(col, vec3(0.13, 0.19, 0.25) * (0.35 + 1.6 * rime(uv * 9.0)), lash * 0.75);
  return col * 1.5;
}
`;
