// Things that nobody has come for, by the light of one lantern. 0: forty oil barrels that ring
// hollow. 1: forty-one suitcases, and the river still running out of them.
import { KIT } from '../kit.js';

export default `${KIT}
vec2 cellOf(vec3 p) { return vec2(floor(p.x / 0.62 + 0.5), clamp(floor(p.z / 0.72 + 0.5), 1.0, 9.0)); }
float thing(vec3 p) {
  vec2 id = cellOf(p); vec3 q = p - vec3(id.x * 0.62, 0.0, id.y * 0.72); float h = hash21(id + 3.0); if (abs(id.x) < 0.5) return 0.28;
  if (is(0.0)) { float lv = floor(clamp(p.y / 0.70, 0.0, 1.0)); q.y -= 0.34 + 0.70 * lv; if (lv > 0.5 && h < 0.35) return 0.10; float r = length(q.xz); float d = max(r - 0.245 - 0.012 * smoothstep(0.022, 0.012, abs(abs(q.y) - 0.115)), abs(q.y) - 0.33); return max(d, -max(r - 0.215, 0.315 - q.y)); }
  q.xz = rot((h - 0.5) * 0.5) * q.xz; float s = 0.24 + 0.12 * hash21(id + 9.0); float d = sdBox(q - vec3(0.0, s, 0.0), vec3(0.23, s, 0.11) - 0.02) - 0.02; float t = sdBox(q - vec3(0.02 * h, 2.0 * s + 0.10, 0.0), vec3(0.20, 0.10, 0.13) - 0.015) - 0.015; if (h > 0.45) d = min(d, t); vec3 k = q - vec3(0.0, 2.0 * s + (h > 0.45 ? 0.20 : 0.0), 0.0); return min(d, max(abs(length(k.xy * vec2(1.0, 1.3)) - 0.055) - 0.011, max(abs(k.z) - 0.012, -k.y)));
}
float map(vec3 p) { return min(min(thing(p), p.y), min(2.35 - p.y, 7.1 - p.z)); }
vec3 normalAt(vec3 p) { vec2 e = vec2(0.002, 0); float d = map(p); return normalize(vec3(map(p + e.xyy), map(p + e.yxy), map(p + e.yyx)) - d); }
vec3 scene(vec2 uv) {
  uv.x = -uv.x; float go = 1.5 * uStory; vec3 ro = vec3(0.05 * sin(uTime * 0.4) + 0.08 * uPointer.x, 1.12 + 0.012 * sin(uTime * 1.5), -0.75 + go), ta = vec3(0.10 * sin(uTime * 0.13), 0.72, ro.z + 2.2); vec3 rd = cameraRay(uv, ro, ta, 0.95 * clamp(1.4 * uRes.x / uRes.y, 0.62, 1.0)); vec3 lamp = vec3(0.05 * sin(uTime * 1.3), 1.02 + 0.02 * sin(uTime * 1.1), ro.z + 1.25);
  float t = 0.1; for (int i = 0; i < 80; i++) { float d = map(ro + rd * t); if (d < 0.0014 * t) break; t += min(d * 0.85, 0.24); if (t > 9.0) break; } vec3 p = ro + rd * t, n = normalAt(p); vec2 id = cellOf(p); float th = thing(p); bool obj = th < 0.006 && p.y > 0.012 && p.y < 2.2 && p.z < 7.0; vec3 q = p - vec3(id.x * 0.62, 0.0, id.y * 0.72); float h = hash21(id + 3.0), dust = smoothstep(0.55, 0.95, n.y); vec3 alb = vec3(0.13, 0.12, 0.115) * (0.5 + 0.8 * fbm(p.xz * 3.0 + p.y)); float gloss = 0.1;
  if (obj) { if (is(0.0)) { float ru = fbm(vec2(atan(q.z, q.x) * 3.0 + h * 9.0, p.y * 6.0)); alb = mix(vec3(0.15, 0.17, 0.16), vec3(0.25, 0.10, 0.04), smoothstep(0.42, 0.62, ru)); gloss = 0.5; alb = mix(alb, vec3(0.34, 0.31, 0.27), dust * 0.8); } else { alb = mix(mix(vec3(0.24, 0.12, 0.05), vec3(0.10, 0.13, 0.10), step(0.5, h)), vec3(0.22, 0.20, 0.17), step(0.8, hash21(id + 5.0))) * (0.55 + 0.7 * fbm(p.xy * 7.0)); alb = mix(alb, vec3(0.42, 0.30, 0.12), step(abs(abs(q.x) - 0.13), 0.014)); gloss = 0.7; alb *= 0.65 + 0.35 * smoothstep(0.0, 0.5, p.y); } } else if (p.y < 0.02) { gloss = is(1.0) ? 1.0 : 0.1; if (is(1.0)) alb *= 0.45; }
  if (is(1.0) && p.y < 0.02) { vec2 k = p.xz * 7.0 + vec2(0.0, uTime * 0.2); n = normalize(n + 0.10 * vec3(noise(k) - 0.5, 0.0, noise(k + 9.0) - 0.5)); }
  vec3 l = lamp - p; float r2 = dot(l, l); l /= sqrt(r2); float sh = 1.0, s = 0.05; for (int i = 0; i < 18; i++) { float d = map(p + n * 0.01 + l * s); sh = min(sh, 9.0 * d / s); s += clamp(d, 0.03, 0.16); if (sh < 0.02 || s > sqrt(r2)) break; } sh = sat(sh); vec3 warm = vec3(1.0, 0.62, 0.28) * flicker(2.0); float ring = is(0.0) ? rap() * exp(-dot(p.xz - vec2(0.62, ro.z + 1.7), p.xz - vec2(0.62, ro.z + 1.7)) * 1.2) : 0.0; vec3 c = alb * vec3(0.020, 0.028, 0.042) * (0.5 + 0.5 * n.y); c += warm * 0.62 / (0.16 + r2) * (alb * sat(dot(n, l)) + gloss * 0.10 * pow(sat(dot(reflect(rd, n), l)), 26.0)) * sh; c += alb * warm * ring * 0.5; c *= exp(-0.16 * max(t - 1.5, 0.0));
  if (is(1.0) && obj && n.y < 0.5) { float wx = floor(p.x * 26.0 + p.z * 9.0); float run = smoothstep(0.75, 0.95, noise(vec2(wx, p.y * 4.0 + uTime * 1.7))) * step(0.72, hash11(wx)); c += vec3(0.4, 0.55, 0.6) * run * 0.16 / (0.3 + r2); }
  vec3 lv = lamp - ro; float al = dot(lv, rd), m = length(lv - rd * al); if (al < t + 0.1) { c += warm * (0.0045 / (m * m + 0.0022)); c = mix(c, vec3(0.02), 0.85 * smoothstep(0.006, 0.0, abs(length((lv - rd * al) * vec3(1.0, 0.75, 1.0)) - 0.055) - 0.003)); }
  for (int i = 0; i < 14; i++) { float k = float(i); vec2 a = vec2((hash11(k) - 0.5) * 1.3 + 0.03 * sin(uTime * 0.3 + k), fract(hash11(k + 4.0) - uTime * 0.013) - 0.5); c += warm * 0.10 * smoothstep(0.003, 0.0, length(uv - a)); } return c * 1.9;
}
`;
