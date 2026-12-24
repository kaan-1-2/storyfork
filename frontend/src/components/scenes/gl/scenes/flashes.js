// Two windows with a courtyard between them, and a lamp in each. Every variant is another
// evening of the same conversation: three times on, three times off.
import { KIT } from '../kit.js';

export default `${KIT}
const vec2 NINE = vec2(0.085, 0.135);
void lamps(out float hers, out float his) {
  float beat = threeTimes(mod(uTime, 8.0) - 1.0, 0.62); hers = 0.0; his = 0.0;
  if (is(0.0)) { hers = 1.0 - told(0.42, 0.50); his = told(0.55, 0.62) * beat; }
  if (is(1.0)) { hers = 0.85; his = 0.0; }
  if (is(2.0)) { his = mix(beat * (1.0 - told(0.30, 0.34)), 1.0, told(0.62, 0.66)) * (1.0 - told(0.95, 0.97)); hers = told(0.34, 0.36) * (1.0 - told(0.60, 0.64)) * beat; }
  if (is(3.0)) { hers = mix(1.0, beat, told(0.45, 0.60)); his = 0.12; }
  if (is(4.0)) { his = mix(beat * told(0.40, 0.44), 1.0, told(0.70, 0.74)); hers = told(0.74, 0.78) * beat; }
  if (is(5.0)) { his = told(0.55, 0.60) * beat; hers = 0.25; }
}
vec3 scene(vec2 uv) {
  uv *= frame(0.27, 0.84); vec2 p = uv + drift(0.007); if (is(1.0)) p.x -= mix(0.02, 0.10, told(0.2, 0.7)); float hers, his; lamps(hers, his); vec3 warm = vec3(1.0, 0.62, 0.26);
  float dawn = is(4.0) ? 0.55 + 0.45 * uStory : is(3.0) ? 0.35 + 0.3 * uStory : 0.0; vec2 q = p * 0.94 - vec2(0.0, 0.01) + 0.02 * uPointer;
  // The wall across the courtyard, and the strip of sky over it.
  vec2 br = vec2(q.x * 22.0 + 0.5 * mod(floor(q.y * 46.0), 2.0), q.y * 46.0); vec3 wall = mix(vec3(0.030, 0.032, 0.044), vec3(0.052, 0.046, 0.050), hash21(floor(br))) * (0.55 + 0.7 * fbm(q * 5.0)); vec2 m = abs(fract(br) - 0.5); wall *= 1.0 - 0.45 * smoothstep(0.42, 0.5, max(m.x, m.y)); wall *= mix(vec3(1.0), vec3(2.6, 2.5, 2.7), dawn); if (is(5.0)) wall *= vec3(1.25, 0.95, 0.85);
  vec3 c = wall; for (int i = 0; i < 6; i++) { float k = float(i); vec2 w = q - NINE - vec2((mod(k, 3.0) - 1.0) * 0.215, k < 2.5 ? 0.0 : -0.255); float d = box(w, vec2(0.056, 0.082), 0.004); if (k == 1.0) continue; put(c, wall * 1.9, d - 0.010); put(c, vec3(0.006, 0.007, 0.011) + dawn * vec3(0.03, 0.035, 0.05), d); put(c, wall * 1.5, max(d, min(abs(w.x), abs(w.y - 0.02)) - 0.003)); }
  vec2 n = q - NINE; float d = box(n, vec2(0.056, 0.082), 0.004); c += warm * his * 0.045 * glow(n, 0.13); put(c, wall * 1.9, d - 0.010);
  if (d < 0.002) {
    float slat = smoothstep(0.35, 0.5, abs(fract(n.y * 62.0) - 0.5)); vec3 room = warm * his * (0.95 + 0.6 * glow(n - vec2(0.018, -0.035), 0.03)); room += vec3(0.003);
    // His shape behind the glass.
    if (is(2.0)) { vec2 h = n - vec2(mix(-0.05, 0.004, told(0.62, 0.72)) + 0.05 * told(0.84, 0.92), -0.105); h = rot(-0.5 * told(0.90, 0.95)) * h; put(room, vec3(0.006), person(h / 0.150, 0.0) * 0.150); slat *= 1.0 - told(0.64, 0.72); }
    if (is(4.0)) { slat = 0.0; room += vec3(0.05, 0.055, 0.07) * dawn; vec2 h = n - vec2(-0.012, -0.06); float a = min(box(h, vec2(0.034, 0.048), 0.014), length(h - vec2(0.004, 0.062 - 0.006 * told(0.8, 1.0))) - 0.016); put(room, vec3(0.012, 0.010, 0.010), a); }
    if (is(0.0) || is(5.0)) room *= 1.0; if (is(5.0) || is(3.0)) slat = 0.0; if (is(1.0)) { float cur = n.x + 0.020 + 0.010 * sin(n.y * 34.0 + uTime * 1.2) * told(0.7, 0.9); room = mix(room, vec3(0.030, 0.030, 0.036), smoothstep(0.002, -0.002, cur)); slat = 0.0; }
    room *= 1.0 - 0.96 * slat; put(room, wall * 0.8, min(abs(n.x), abs(n.y - 0.02)) - 0.0024); c = mix(c, room, smoothstep(0.002, -0.001, d)); }
  c += vec3(0.30, 0.36, 0.46) * rainfall(q * 1.1) * 0.10 * (is(0.0) || is(2.0) ? 1.0 : 0.0) * (1.0 + 2.0 * his * glow(n, 0.10));
  // The frame of our own window, the sill, a curtain.
  vec3 lit = vec3(0.020, 0.022, 0.032) * (1.0 + 4.0 * dawn) + warm * hers * 0.16; float in_ = box(p - vec2(0.02, 0.07), vec2(0.265, 0.285), 0.006); vec3 wood = vec3(0.42, 0.37, 0.31) * (0.7 + 0.4 * noise(p * vec2(9.0, 90.0)));
  put(c, wood * lit * 2.4, min(abs(p.x - 0.02) - 0.0055, abs(p.y - 0.255) - 0.0055)); vec2 lp = vec2(-0.150, -0.120); float near = 0.35 + 2.2 * glow(p - lp, 0.16);
  if (in_ > 0.0) { vec3 paper = mix(vec3(0.30, 0.24, 0.20), vec3(0.24, 0.19, 0.17), step(0.5, fract(p.x * 17.0))) * (0.75 + 0.4 * fbm(p * 8.0)); c = paper * lit * near * 1.5; put(c, wood * lit * near * 2.0, in_ - 0.030); c *= 1.0 - 0.5 * smoothstep(0.012, 0.0, abs(in_ - 0.030));
    if (is(1.0)) { // pencil strokes in bundles of five, thousands of them
      vec2 g = vec2((-p.x - 0.300) * 34.0 + 0.3 * sin(floor((0.30 - p.y) * 19.0) * 2.0), (0.30 - p.y) * 19.0), id = floor(g), f = fract(g); float s = 9.0; if (id.x >= 0.0 && id.y >= 0.0 && id.y < 10.0 && id.x < 7.0) { for (int i = 0; i < 4; i++) s = min(s, abs(f.x - 0.2 - 0.17 * float(i) + 0.05 * (hash21(id + float(i)) - 0.5) + 0.06 * (f.y - 0.5)) + max(abs(f.y - 0.5) - 0.32, 0.0)); s = min(s, abs((f.y - 0.5) - (f.x - 0.45) * 0.8) * 0.8 + max(abs(f.x - 0.45) - 0.42, 0.0)); float order = (id.y + 0.13 * id.x) / 10.0; c = mix(c, c * 0.18, smoothstep(0.055, 0.020, s) * smoothstep(order, order + 0.05, 0.15 + uStory * 1.1)); } } }
  float cur = p.x - 0.215 - 0.020 * sin(p.y * 8.0 + 1.0) - 0.008 * sin(uTime * 0.7 + p.y * 5.0); if (p.x > 0.1 && in_ < 0.03) c = mix(c, vec3(0.42, 0.40, 0.38) * (0.45 + 0.55 * noise(vec2(p.x * 70.0 + sin(p.y * 6.0), 1.0))) * lit * 1.9, smoothstep(-0.002, 0.004, cur) * 0.93);
  float sill = p.y + 0.215; if (sill < 0.03) { c = wood * lit * near * mix(1.0, 2.2, smoothstep(0.0, 0.03, sill)); c *= 1.0 - 0.5 * smoothstep(0.004, 0.0, abs(sill)); if (sill < 0.0) c *= 0.55; }
  // Her lamp, with its shade turned outward.
  vec2 l = p - lp; float shade = max(abs(l.y - 0.055) - 0.034, abs(l.x) - 0.052 + 0.42 * (l.y - 0.02)), stem = min(seg(l, vec2(0.0, 0.02), vec2(0.0, -0.055), 0.0055), box(l + vec2(0.0, 0.062), vec2(0.034, 0.0065), 0.004)); put(c, vec3(0.62, 0.44, 0.20) * (lit * 2.0 + 0.10 * smoothstep(0.004, 0.0, abs(l.x + 0.002))), stem); put(c, mix(vec3(0.075, 0.052, 0.036), warm * 1.35, hers) * (0.7 + 0.5 * smoothstep(0.05, 0.0, abs(l.x))), shade); c += warm * hers * (0.10 * glow(l - vec2(0.0, 0.03), 0.09));
  float key = length(l - vec2(0.012, -0.040)) - 0.0048; put(c, vec3(0.8, 0.8, 0.78) * (0.25 + hers), key);
  if (is(0.0)) for (int i = 0; i < 2; i++) { vec2 s = rot(0.2 * float(i) - 0.1) * (p - vec2(0.045 + 0.045 * float(i), -0.300)); put(c, vec3(0.30, 0.09, 0.08) * lit * 3.0, length(s * vec2(2.1, 1.0)) - 0.034); put(c, vec3(0.02), length((s + vec2(0.0, 0.010)) * vec2(2.6, 1.3)) - 0.020); }
  return c * 1.75;
}
`;
