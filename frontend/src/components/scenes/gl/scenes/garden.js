// The garden that feeds the air of the ship: moss, wet leaves, a strip of false sunlight,
// and in one corner a small laurel in a soup pot.
export default `
const vec3 POT = vec3(0.15, 0.62, 3.05);
float shelf(vec3 p) {
  float side = abs(p.x), d = 1e3;
  for (int i = 0; i < 3; i++) {
    float y = 0.35 + 0.85 * float(i);
    vec3 q = vec3(side - 2.35, p.y - y, 0.0);
    d = min(d, sdBox(q.xy, vec2(0.52, 0.05)) - 0.01);
    d = min(d, sdBox(vec2(side - 1.82, p.y - y - 0.06), vec2(0.015, 0.09)));
  }
  float z = mod(p.z, 1.9) - 0.95;
  return min(d, sdBox(vec2(side - 1.86, z), vec2(0.035)) - 0.005);
}
float moss(vec3 p) {
  float side = abs(p.x); if (side < 1.7) return side < 1.6 ? 1.8 - side : 0.2;
  float row = clamp(floor((p.y - 0.42) / 0.85 + 0.35), 0.0, 2.0), y = 0.42 + 0.85 * row;
  float far = max(max(p.y - y - 0.25, y - 0.05 - p.y), 1.84 - side);
  if (far > 0.12) return far * 0.8;
  float h = 0.16 * noise(vec2(p.z * 2.3 + row * 9.0, p.x * 2.0)) + 0.06 * noise(p * 9.0) + 0.035 * noise(p * 26.0);
  return max(max(p.y - y - h, y - 0.05 - p.y), 1.84 - side) * 0.6;
}
// Long leaves arching out of the shelves.
float fronds(vec3 p) {
  vec3 q = vec3(abs(p.x), p.yz); float cell = floor(q.z / 0.62 - 0.5), d = 1e3;
  for (int j = 0; j <= 1; j++) {
    float k = cell + float(j), s = k + step(0.0, p.x) * 57.0;
    float h = hash11(s + 3.0), row = floor(hash11(s + 8.0) * 3.0);
    vec3 a = vec3(1.98, 0.48 + 0.85 * row, (k + 0.5) * 0.62);
    for (int i = 0; i < 3; i++) {
      float an = (float(i) - 1.0) * 0.85 + h - 0.4, len = 0.45 + 0.3 * hash11(s + float(i));
      vec3 v = q - a; vec2 dir = vec2(-cos(an), sin(an)); float u = clamp(dot(v.xz, dir) / len, 0.0, 1.0);
      float arch = 0.42 * u * (1.5 - 1.25 * u) + 0.015 * sin(uTime * 0.9 + s + u * 3.0) * u;
      vec3 c = vec3(dir.x * u * len, arch, dir.y * u * len);
      float across = dot(v.xz, vec2(-dir.y, dir.x)), w = 0.042 * sin(PI * pow(u, 0.7)) + 0.003;
      d = min(d, max(length(vec2(length(v - c - vec3(-dir.y, 0, dir.x) * across), max(abs(across) - w, 0.0))) - 0.005, 0.0) + 0.0);
    }
  }
  return d * 0.7;
}
float pot(vec3 p) {
  vec3 q = p - POT; float r = length(q.xz);
  float d = max(abs(r - 0.17) - 0.006, abs(q.y - 0.11) - 0.12); d = min(d, max(r - 0.17, abs(q.y - 0.0) - 0.01));
  d = min(d, length(vec2(r - 0.177, q.y - 0.23)) - 0.009);
  vec3 h = vec3(abs(q.x) - 0.2, q.y - 0.17, q.z); d = min(d, length(vec2(length(h.xz) - 0.045, h.y)) - 0.009);
  return min(d, max(r - 0.16, abs(q.y - 0.17) - 0.02 - 0.008 * noise(p.xz * 60.0)));
}
vec3 stemAt(float y) { return vec3(0.03 * sin(y * 5.0), y, 0.025 * sin(y * 6.0 + 1.0)); }
float stem(vec3 p) {
  vec3 q = p - POT - vec3(0, 0.17, 0); float y = clamp(q.y, 0.0, 0.74);
  return length(q - stemAt(y)) - 0.011 + 0.006 * y;
}
float laurel(vec3 p) {
  vec3 q = p - POT - vec3(0, 0.17, 0); float near = sdCapsule(q, vec3(0, 0.16, 0), vec3(0, 0.78, 0), 0.20);
  if (near > 0.05) return near;
  float d = 1e3;
  for (int i = 0; i < 14; i++) {
    float k = float(i), an = k * 2.4 + 0.05 * sin(uTime * 0.7 + k), y = 0.16 + 0.045 * k;
    vec3 v = q - stemAt(y); v.xz *= rot(an); v.xy *= rot(0.55 + 0.03 * sin(uTime * 0.8 + k * 1.7) + 0.25 * step(9.0, k));
    float len = 0.19 - 0.004 * k, u = clamp(v.x / len, 0.0, 1.0), w = 0.036 * pow(sin(PI * clamp(u * 0.94 + 0.04, 0.0, 1.0)), 0.8);
    float bend = v.y + 0.05 * u * u - 0.35 * abs(v.z) + 0.006;
    d = min(d, length(vec3(v.x - u * len, max(abs(bend) - 0.001, 0.0), max(abs(v.z) - w, 0.0))) - 0.0025);
  }
  return d * 0.75;
}
float shell(vec3 p) {
  float r = length(p.xy - vec2(0.0, 0.7)), d = 3.25 - r;
  float z = mod(p.z, 1.9) - 0.95; d = min(d, max(3.02 - r, abs(z) - 0.06));
  d = min(d, p.y - 0.012 * noise(p.xz * 12.0));
  d = min(d, sdBox(vec2(p.x, p.y - 3.42), vec2(0.16, 0.05)) - 0.02);
  // The crate the pot stands on, and the wall of the hull behind it.
  d = min(d, sdBox(p - vec3(POT.x, 0.30, POT.z), vec3(0.34, 0.30, 0.28)) - 0.01);
  return min(d, 7.6 - p.z);
}
float map(vec3 p) {
  float d = min(shell(p), min(shelf(p), moss(p)));
  d = min(d, min(pot(p), min(stem(p), laurel(p))));
  if (abs(p.x) > 1.1) d = min(d, fronds(p)); else d = min(d, 1.35 - abs(p.x));
  return d;
}
vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.002, 0); float d = map(p);
  return normalize(vec3(map(p + e.xyy), map(p + e.yxy), map(p + e.yyx)) - d);
}
float shadow(vec3 p, vec3 l, float far) {
  float s = 1.0, t = 0.03;
  for (int i = 0; i < 13; i++) { float d = map(p + l * t); s = min(s, 10.0 * d / t); t += clamp(d, 0.045, 0.45); if (s < 0.02 || t > far) break; }
  return sat(s);
}
vec3 scene(vec2 uv) {
  vec3 ro = vec3(-0.30 + 0.26 * sin(uTime * 0.08) + 0.12 * uPointer.x, 1.32 + 0.03 * sin(uTime * 0.31) + 0.07 * uPointer.y, 0.75 + 0.15 * sin(uTime * 0.06));
  vec3 ta = vec3(0.12, 1.06, 3.4), rd = cameraRay(uv, ro, ta, 0.95);
  float t = 0.08, far = 9.0;
  for (int i = 0; i < 80; i++) { float d = map(ro + rd * t); if (d < 0.001 * t + 0.0004) break; t += d * 0.88; if (t > far) break; }
  vec3 p = ro + rd * t, n = normalAt(p), col, alb; float gloss = 0.08, thin = 0.0;
  float power = mix(1.0, 0.4 + 0.6 * step(0.4, noise(vec2(uTime * 5.0, 3.0))), uTension * 0.6);
  vec3 sun = vec3(1.0, 0.86, 0.62) * power;
  float dl = laurel(p), dp = pot(p), ds = stem(p), dm = moss(p), df = abs(p.x) > 1.1 ? fronds(p) : 1.0, m = 0.003 + 0.0016 * t;
  float fine = noise(p * 40.0), wide = fbm(p * 2.2);
  if (dl < m) { alb = vec3(0.075, 0.17, 0.035) * (0.7 + 0.5 * fine); gloss = 0.5; thin = 0.7; }
  else if (ds < m) alb = vec3(0.16, 0.10, 0.05);
  else if (dp < m) { alb = length((p - POT).xz) < 0.158 && p.y > POT.y + 0.1 ? vec3(0.045, 0.028, 0.018) * (0.5 + fine) : mix(vec3(0.42, 0.44, 0.45), vec3(0.22, 0.12, 0.07), smoothstep(0.55, 0.75, wide)); gloss = 0.7; }
  else if (df < m) { alb = mix(vec3(0.05, 0.13, 0.03), vec3(0.13, 0.20, 0.05), hash11(floor(p.z / 0.62))) * (0.7 + 0.5 * fine); gloss = 0.35; thin = 0.8; }
  else if (dm < m) { alb = mix(vec3(0.045, 0.085, 0.02), vec3(0.13, 0.17, 0.04), noise(p * 7.0)) * (0.4 + 1.0 * fine); thin = 0.2; }
  else { alb = vec3(0.17, 0.18, 0.18) * (0.4 + 0.9 * wide); gloss = 0.25; if (p.y < 0.05) { alb *= 0.45; gloss = 0.8; } if (sdBox(p - vec3(POT.x, 0.30, POT.z), vec3(0.34, 0.30, 0.28)) < 0.02) { alb = vec3(0.24, 0.14, 0.07) * (0.5 + 0.7 * noise(vec2(p.x * 3.0 + p.z * 3.0, p.y * 45.0))); gloss = 0.05; } }
  vec3 lp = vec3(clamp(p.x, -0.14, 0.14), 3.3, clamp(p.z, 0.4, 7.2)), l = lp - p; float r2 = dot(l, l); l /= sqrt(r2);
  float sh = shadow(p + n * 0.01, l, sqrt(r2) - 0.25), ao = sat(0.3 + map(p + n * 0.06) / 0.07) * sat(0.4 + map(p + n * 0.3) / 0.35);
  float nl = dot(n, l);
  col = alb * sun * (sat(nl) + thin * sat(-nl) * vec3(0.9, 1.0, 0.35)) * sh * 6.0 / (0.6 + r2);
  col += gloss * sun * pow(sat(dot(reflect(rd, n), l)), 45.0) * sh * 1.6 / (0.6 + r2);
  col += alb * (vec3(0.075, 0.11, 0.085) + vec3(0.05, 0.06, 0.03) * sat(n.y)) * ao;
  if (p.y > 3.3 && abs(p.x) < 0.17) col = sun * 5.0;
  // Mist from the sprinklers, with the light falling through it in sheets.
  float fog = 0.0, s = 0.25;
  for (int i = 0; i < 12; i++) { if (s > t) break; vec3 q = ro + rd * s; fog += (0.35 + noise(vec3(q * 1.6 + vec3(uTime * 0.07, -uTime * 0.05, 0)))) * exp(-abs(q.x) * 1.1) * smoothstep(0.5, 0.9, noise(vec2(q.z * 2.4, 4.0)) + 0.35); s += 0.5; }
  col += sun * fog * 0.0095 * vec3(0.85, 1.0, 0.75);
  for (int i = 0; i < 20; i++) {
    float k = float(i); vec2 c = vec2(hash11(k) * 1.8 - 0.9, fract(hash11(k + 8.0) + uTime * 0.008 * (0.5 + hash11(k + 2.0))) - 0.5); c.x += 0.03 * sin(uTime * 0.25 + k);
    col += sun * 0.22 * smoothstep(0.0028, 0.0, length(uv - c));
  }
  return col * 1.35;
}
`;
