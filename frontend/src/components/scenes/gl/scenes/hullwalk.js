// Over the back of the ship on magnetic boots. The reader walks as the text goes on, past the
// strips of tape where others turned back, until a thin yellow line begins.
export default `
const float R = 7.0;
float plates(vec2 g) { vec2 f = abs(fract(g) - 0.5), id = floor(g); float h = 0.5 * hash21(id) - 1.0 * smoothstep(0.485, 0.497, max(f.x, f.y)); vec2 g2 = g * vec2(3.0, 4.0), f2 = abs(fract(g2) - 0.5); float h2 = hash21(floor(g2) + 31.0); h += step(0.84, h2) * 0.8 * smoothstep(0.42, 0.38, max(f2.x, f2.y)); vec2 b = vec2(0.45 - f.x, mod(g.y, 0.125) - 0.0625) * vec2(1.0, 1.0); return h + 0.6 * smoothstep(0.018, 0.010, length(b)) + 0.10 * noise(g * 26.0); }
vec3 scene(vec2 uv) {
  float walk = 5.2 * uStory + uTime * 0.025, foot = walk * 5.0; vec3 ro = vec3(0.10 * sin(foot * 0.5) + 0.05 * uPointer.x, 1.02 + 0.030 * abs(sin(foot * 0.5)) + 0.02 * sin(uTime * 0.8), walk), ta = ro + vec3(0.10 * sin(uTime * 0.13), -0.40, 1.65); vec3 rd = cameraRay(vec2(-uv.x, uv.y), ro, ta, 0.92);
  vec2 s = vec2(atan(rd.x, rd.z), asin(rd.y)); vec3 col = vec3(0.0015, 0.002, 0.004) + vec3(0.9, 0.95, 1.0) * (0.9 * stars(s, 26.0) + 0.7 * stars(s + 5.0, 52.0)) + vec3(0.8, 0.88, 1.0) * 0.5 * stars(s + 9.0, 96.0); float band = s.y - 0.42 + 0.5 * s.x, milk = exp(-band * band * 11.0); col += milk * vec3(0.05, 0.06, 0.10) * 2.4 * fbm(s * 5.0) * fbm(s * 17.0);
  // The hull is a cylinder that falls away on both sides.
  vec2 o = vec2(ro.x, ro.y + R), d = rd.xy; float a = dot(d, d), b = dot(o, d), c = dot(o, o) - R * R, disc = b * b - a * c; float t = disc > 0.0 ? (-b - sqrt(disc)) / a : -1.0; vec2 lampAt = vec2(0.10 * sin(uTime * 0.5) + 0.16 * uPointer.x, walk + 1.95 + 0.10 * sin(uTime * 0.37));
  if (t > 0.0 && t < 40.0) {
    vec3 p = ro + rd * t; vec2 q = vec2(atan(p.x, p.y + R) * R, p.z), g = q * vec2(0.95, 0.72); float e = 0.004 + 0.0025 * t, h = plates(g); vec3 up = normalize(vec3(p.x, p.y + R, 0.0)); float soft = exp(-t * 0.16); vec3 n = normalize(up - soft * vec3((plates(g + vec2(e, 0.0)) - h) * 0.016 / e, 0.0, (plates(g + vec2(0.0, e)) - h) * 0.016 / e));
    vec3 alb = vec3(0.15, 0.16, 0.175) * (0.55 + 0.6 * hash21(floor(g))) * (0.6 + 0.7 * fbm(q * 2.6)); alb = mix(alb, vec3(0.36, 0.42, 0.48), 0.6 * smoothstep(0.52, 0.72, fbm(q * 3.4 + 5.0)));
    // Boot prints of the others, in silver dust.
    float step_ = floor(q.y * 2.0), side = mod(step_, 2.0) * 2.0 - 1.0; vec2 bp = vec2(q.x - side * 0.10 - 0.05 * (hash11(step_) - 0.5), (fract(q.y * 2.0) - 0.5) * 0.5); float print_ = sdBox(bp, vec2(0.030, 0.085)) - 0.022; alb *= 1.0 - 0.40 * smoothstep(0.012, -0.004, print_) * step(0.35, fract(bp.y * 42.0)) * step(q.y, 6.6);
    // Tape with a few words in pencil on it.
    for (int i = 0; i < 2; i++) { vec2 at = i == 0 ? vec2(-0.27, 3.45) : vec2(0.30, 5.35); vec2 k = rot(i == 0 ? 0.16 : -0.22) * (q - at); float strip = sdBox(k, vec2(0.215, 0.052)) + 0.006 * noise(k * vec2(8.0, 120.0)); if (strip < 0.0) { alb = vec3(0.62, 0.60, 0.53) * (0.85 + 0.2 * noise(k * vec2(20.0, 300.0))); float ink = handwriting(vec2((k.x + 0.19) / 0.80, 0.5 - k.y / 0.082), 3.0 + float(i), 0.1); alb = mix(alb, vec3(0.05), ink * 0.85); n = up; } }
    float ropeX = 0.55 - 0.9 * smoothstep(0.0, 3.2, q.y - 6.55) + 0.035 * sin(q.y * 5.0 + uTime * 0.6), line = abs(q.x - ropeX) - 0.018 * (0.8 + 0.4 * noise(q * vec2(200.0, 30.0))); if (q.y > 6.45 && line < 0.0) { alb = vec3(0.95, 0.62, 0.05) * (0.5 + 0.7 * step(0.5, fract(q.y * 17.0 + q.x * 24.0))); n = up; }
    vec2 m = (q - lampAt) * vec2(1.0, 0.62); float r = length(m), pool = smoothstep(0.62, 0.40, r) * (0.75 + 0.25 * smoothstep(0.10, 0.42, r)) + 0.10 * exp(-r * r * 1.3); vec3 l = normalize(ro + vec3(0.12, 0.10, 0.0) - p);
    vec3 far = normalize(vec3(-0.8, 0.28, 0.45)); col = alb * (vec3(0.030, 0.042, 0.062) * (0.5 + 0.5 * n.y) + vec3(0.42, 0.52, 0.68) * 0.24 * sat(dot(n, far))); col += vec3(1.0, 0.93, 0.80) * 1.25 * pool * (alb * sat(dot(n, l) * 1.5) + 0.05 * pow(sat(dot(reflect(rd, n), l)), 24.0)); col += vec3(0.10, 0.15, 0.24) * pow(1.0 - sat(dot(-rd, up)), 6.0) * 0.5;
  }
  // Masts stand against the stars.
  for (int i = 0; i < 4; i++) { float j = float(i), z = mod(j * 4.3 + 6.0 - walk, 17.0) + 2.5; vec3 base = vec3((mod(j, 2.0) * 2.0 - 1.0) * (1.5 + hash11(j)), -0.22, walk + z) - ro; vec3 f = normalize(ta - ro), rr = normalize(cross(f, vec3(0, 1, 0))), uu = cross(rr, f); float dz = dot(base, f); vec2 ft = vec2(-dot(base, rr), dot(base, uu)) / dz * 0.92; float hgt = 1.1 / dz; vec2 k = uv - ft; float mast = max(abs(k.x) - 0.020 / dz, max(-k.y, k.y - hgt)); mast = min(mast, max(abs(k.y - hgt * 0.8) - 0.012 / dz, abs(k.x) - 0.20 / dz)); col = mix(col, vec3(0.020, 0.026, 0.034), smoothstep(0.0015, 0.0, mast)); vec2 tip = k - vec2(0.0, hgt); col += vec3(1.0, 0.12, 0.06) * pow(0.5 + 0.5 * sin(uTime * 1.6 + j * 1.9), 8.0) * 0.00007 / (dot(tip, tip) + 0.00006); }
  // Inside the helmet: breath on the glass, a rim, and one small green light.
  float breath = pow(0.5 + 0.5 * sin(uTime * 1.25), 2.0); vec2 v = uv / vec2(min(uRes.x / uRes.y, 1.9) * 0.56, 0.56); float edge = length(v * vec2(1.0, 0.98)); float fog = smoothstep(0.30, 1.0, length(uv - vec2(0.0, -0.62)) < 0.62 ? 1.0 - length(uv - vec2(0.0, -0.62)) / 0.62 : 0.0) * breath * (0.5 + 0.6 * fbm(uv * 7.0)); col = mix(col, vec3(0.16, 0.20, 0.24), fog * 0.55); col = mix(col, vec3(0.012, 0.014, 0.018), smoothstep(0.98, 1.10, edge)); col += vec3(0.30, 0.42, 0.55) * 0.05 * smoothstep(0.035, 0.0, abs(edge - 0.985)) * (0.5 + 0.5 * v.y);
  return col * 1.75;
}
`;
