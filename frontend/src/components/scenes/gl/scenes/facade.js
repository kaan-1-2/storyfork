// The house with forty windows, seen from the courtyard under the vine. One of them is not empty.
import { KIT } from '../kit.js';

export default `${KIT}
const vec2 CELL = vec2(0.112, 0.142);
vec3 scene(vec2 uv) {
  uv *= fit(0.26); vec2 p = uv + drift(0.008); float day = is(3.0) ? 0.25 + 0.5 * uStory : is(2.0) ? 0.9 * (1.0 - told(0.55, 0.78)) : is(4.0) ? 0.10 : 0.0; vec3 warm = vec3(1.0, 0.62, 0.26), amb = mix(vec3(0.55, 0.65, 0.95) * 0.16, vec3(1.0, 0.86, 0.74) * 0.75, day); if (is(4.0)) p = p * 0.80 + vec2(0.03, 0.035);
  p.y *= 1.0 - 0.18 * p.y; p.x *= 1.0 + 0.16 * p.y; vec2 g = (p - vec2(0.0, 0.040)) / CELL, id = floor(g), f = (fract(g) - 0.5) * CELL; bool nine = id == vec2(1.0, 1.0); bool in_ = abs(id.x + 0.5) < 6.0 && id.y > -3.5 && id.y < 2.5;
  float old = fbm(p * 6.0); vec3 alb = mix(vec3(0.36, 0.30, 0.25), vec3(0.22, 0.19, 0.17), old) * (0.8 + 0.3 * noise(p * 60.0)); alb = mix(alb, vec3(0.20, 0.10, 0.07) * (0.7 + 0.6 * hash21(floor(vec2(p.x * 30.0 + 0.5 * mod(floor(p.y * 70.0), 2.0), p.y * 70.0)))), smoothstep(0.56, 0.62, fbm(p * 4.0 + 9.0))); alb *= 1.0 - 0.35 * smoothstep(0.006, 0.0, abs(fract((p.y - 0.040) / CELL.y) - 0.02) * CELL.y);
  vec3 c = alb * amb * (0.6 + 0.6 * smoothstep(-0.5, 0.5, p.y)); float beat = threeTimes(mod(uTime, 7.0) - 1.0, 0.6);
  if (in_) {
    float d = box(f, vec2(0.029, 0.047), 0.003), lamp = 0.0; put(c, alb * amb * 1.7, d - 0.007); vec3 glass = vec3(0.012, 0.015, 0.024) + amb * 0.10 * smoothstep(0.02, 0.0, abs(f.x + f.y * 0.4 - 0.01));
    if (is(2.0)) lamp = told(0.72, 0.80) * threeTimes(mod(uTime, 7.0) - 1.0 - 0.12 * hash21(id), 0.6);
    if (nine) lamp = is(1.0) ? mix(beat * (1.0 - told(0.28, 0.32)), 1.0, told(0.62, 0.66)) * (1.0 - told(0.95, 0.97)) : is(2.0) ? max(lamp, 0.4) : is(4.0) ? 0.8 : 0.9;
    glass += warm * lamp * (0.7 + 0.5 * smoothstep(0.04, -0.04, f.y)); put(glass, alb * amb, min(abs(f.x), abs(f.y - 0.012)) - 0.0018);
    if (nine && !is(2.0)) { // a shutter, nailed; the light comes through it as a thread
      float k = is(0.0) ? 0.05 : is(1.0) ? 0.10 + 0.8 * told(0.62, 0.68) : 0.22; float slat = abs(fract(f.y * 105.0) - 0.5); vec3 sh = vec3(0.12, 0.17, 0.14) * amb * (1.2 + slat); float line_ = smoothstep(k, k - 0.05, slat) * (is(0.0) ? step(abs(f.y - 0.004), 0.006) * smoothstep(0.004, 0.012, abs(f.x - 0.034 * sin(uTime * 0.55))) : 1.0); vec2 h = f - vec2(0.004, -0.060); if (is(1.0)) line_ *= 1.0 - 0.95 * told(0.62, 0.70) * smoothstep(0.001, -0.001, person(h / 0.095, 0.0) * 0.095); glass = mix(sh, warm * lamp * 1.6, line_); }
    c = mix(c, glass, smoothstep(0.0015, -0.001, d)); }
  vec2 n9 = (vec2(1.5, 1.5)) * CELL + vec2(0.0, 0.040); c += warm * alb * 0.30 * glow(p - n9, 0.045) * (is(1.0) ? told(0.62, 0.68) * (1.0 - told(0.95, 0.97)) + 0.4 * beat * (1.0 - told(0.3, 0.32)) : 0.5);
  // Washing line, vine and the stones of the yard.
  for (int i = 0; i < 9; i++) { float k = float(i); vec2 b = vec2(-0.44 + 0.11 * k, -0.50), e = b + vec2(0.10 * sin(k * 2.3), 0.34 + 0.20 * hash11(k)); float t = sat((p.y - b.y) / (e.y - b.y)); float x = mix(b.x, e.x, t) + 0.02 * sin(p.y * 22.0 + k); put(c, vec3(0.05, 0.035, 0.03) * (0.4 + amb * 3.0), (abs(p.x - x) - 0.0035 * (1.2 - t)) + step(e.y, p.y)); }
  vec2 lf = p * vec2(26.0, 24.0) + vec2(0.0, 0.10 * sin(uTime * 0.9 + p.x * 20.0)), li = floor(lf); float leafy = smoothstep(0.02, -0.20, p.y + 0.10 + 0.12 * fbm(vec2(p.x * 7.0, 2.0))); if (hash21(li + 4.0) < leafy * 1.1) { vec2 q = rot(hash21(li) * 3.0) * (fract(lf) - 0.5); put(c, mix(vec3(0.05, 0.13, 0.05), vec3(0.16, 0.12, 0.04), hash21(li + 8.0)) * (amb * 1.7 + 0.01), (length(q * vec2(1.0, 1.5)) - 0.42) * 0.04); }
  if (is(0.0) || is(1.0)) c += vec3(0.5, 0.6, 0.8) * rainfall(uv) * 0.055;
  if (is(1.0)) { // the torch: once, twice, three times
    vec2 a = vec2(-0.10, -0.52), t = n9 - a; vec2 v = p - a; float al = dot(v, normalize(t)), w = abs(dot(v, vec2(t.y, -t.x) / length(t))), on = told(0.34, 0.37) * (1.0 - told(0.60, 0.63)) * beat; c += vec3(0.95, 0.95, 0.85) * on * (0.10 * smoothstep(0.02 + 0.07 * al, 0.0, w) * step(0.0, al) + alb * 1.6 * smoothstep(0.062, 0.045, length(p - n9))); }
  if (is(3.0)) { // the arm of the first machine
    float up = mix(-0.75, 0.0, told(0.35, 1.0)); vec2 a = vec2(0.30, -0.62 + up * 0.3), b = vec2(0.24, 0.02 + up), e = vec2(0.02, 0.17 + up * 0.8); vec3 yel = vec3(0.95, 0.58, 0.05) * (amb + 0.06); float arm = min(seg(p, a, b, 0.026), seg(p, b, e, 0.020)); c *= 1.0 - 0.5 * smoothstep(0.05, 0.0, min(seg(p + vec2(0.03, 0.02), a, b, 0.026), seg(p + vec2(0.03, 0.02), b, e, 0.02))); put(c, yel * (0.7 + 14.0 * sat(-arm)), arm); put(c, vec3(0.16) * (amb + 0.05), seg(p, mix(a, b, 0.45) + vec2(-0.03, 0.0), mix(b, e, 0.35), 0.0075)); put(c, vec3(0.05), min(length(p - b) - 0.013, length(p - e) - 0.011)); vec2 bk = rot(0.35 + 0.12 * sin(uTime * 0.8)) * (p - e); float bucket = max(box(bk + vec2(0.030, 0.030), vec2(0.040, 0.034), 0.008), -bk.x - bk.y * 0.8 - 0.075); put(c, yel * 0.62, bucket); for (int i = 0; i < 3; i++) put(c, vec3(0.3) * amb, seg(bk, vec2(-0.055 + 0.022 * float(i), -0.062), vec2(-0.060 + 0.022 * float(i), -0.080), 0.004)); c = mix(c, vec3(0.42, 0.36, 0.31) * (amb + 0.05), 0.75 * smoothstep(0.15, -0.55, p.y) * smoothstep(0.30, 0.75, fbm(p * 4.0 + vec2(uTime * 0.12, -uTime * 0.07)))); }
  if (is(4.0)) { // one foot, then the other
    float y = 0.040 + CELL.y - 0.002, x = mix(-0.30, 1.05 * CELL.x, told(0.05, 0.95)) + 0.004 * sin(uTime * 1.7); put(c, alb * amb * 2.4, box(p - vec2(-0.05, y - 0.006), vec2(0.60, 0.0055), 0.001)); c *= 1.0 - 0.5 * smoothstep(0.022, 0.0, y - 0.012 - p.y) * step(p.y, y - 0.012); vec2 h = p - vec2(x, y); h = rot(0.05 * sin(uTime * 1.3)) * h; put(c, vec3(0.010, 0.012, 0.018), min(person(h / 0.112, 0.0) * 0.112, seg(vec2(abs(h.x), h.y), vec2(0.014, 0.082), vec2(0.040, 0.066 + 0.004 * sin(uTime * 2.0)), 0.0038))); for (int i = 0; i < 7; i++) { float k = float(i), t = fract(uTime * 0.6 + hash11(k)); put(c, alb * 0.4, length(p - vec2(x + 0.05 * (hash11(k + 3.0) - 0.5), y - 0.012 - 0.55 * t * t)) - 0.0024); } float torch = told(0.78, 0.86); vec2 a = vec2(x * 0.4, -0.52), v = p - a; c += vec3(1.0, 0.95, 0.8) * torch * 0.13 * smoothstep(0.03 + 0.12 * v.y, 0.0, abs(v.x - (x - a.x) * v.y / 0.68)); }
  return c * 1.9;
}
`;
