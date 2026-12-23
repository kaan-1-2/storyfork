// What the story itself does to the picture: things that hang in the air of a chapter, and
// single moments that happen together with a sentence (see features/reader/director.js).
import { PRELUDE } from './post.js';

export const AIR_KINDS = [
  'none',
  'dust',
  'snow',
  'paper',
  'embers',
  'rain',
  'spray',
  'wisps',
  'fog',
];
export const MOMENT_KINDS = [
  'none',
  'flash',
  'knock',
  'thunder',
  'crash',
  'run',
  'bell',
  'eyes',
  'dark',
  'fire',
  'water',
  'shadow',
  'heart',
  'frost',
  'breath',
  'whisper',
  'light',
  'hush',
];
// How the light of a chapter falls, as a multiplier of linear light.
export const LIGHTS = {
  plain: [1, 1, 1],
  moon: [0.8, 0.94, 1.26],
  gold: [1.22, 1.0, 0.72],
  sea: [0.74, 1.05, 1.12],
  blood: [1.32, 0.78, 0.74],
  ice: [0.84, 1.02, 1.3],
};
// Seconds that each moment lasts; the scene is itself again afterwards.
export const MOMENT_SECONDS = 6.5;

export const DIRECT = `${PRELUDE}
uniform sampler2D uSource;
uniform float uAspect, uTime, uAge, uSeed, uAirLevel;
uniform int uAir, uMoment;
uniform vec3 uLight;
#define PI 3.14159265
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.03; a *= 0.5; } return v; }
float hit(float at, float hold) { float t = uAge - at; return t < 0.0 ? 0.0 : exp(-t * hold); }
float box(vec2 p, vec2 b) { vec2 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
float knocks() { return hit(0.15, 9.0) + hit(1.05, 9.0) + hit(1.95, 11.0) + hit(2.28, 11.0) + hit(2.61, 11.0); }
float pulses() { float s = 0.0; for (int i = 0; i < 3; i++) { float k = 0.35 + 1.05 * float(i); s += smoothstep(k, k + 0.06, uAge) * smoothstep(k + 0.6, k + 0.5, uAge); } return s; }
float swell() { return smoothstep(0.0, 1.4, uAge) * smoothstep(6.5, 4.0, uAge); }

// One depth layer of things floating by. Returns distance to the centre and its random id.
vec3 cell(vec2 p, float size, vec2 drift, float k) {
  p = p * size + drift + k * 17.3; vec2 id = floor(p);
  vec2 h = vec2(hash(id + k), hash(id + k + 40.0));
  vec2 c = fract(p) - 0.5 - 0.42 * (h - 0.5) - 0.12 * vec2(sin(uTime * (0.5 + h.x) + h.y * 40.0), cos(uTime * 0.6 + h.x * 40.0));
  return vec3(c, hash(id + k + 80.0));
}
vec3 air(vec3 col, vec2 p, float dim) {
  float glow = dot(col, vec3(0.33));
  for (int i = 0; i < 4; i++) {
    float k = float(i), near = 1.0 - k / 4.0;
    if (uAir == 2) { // snow, larger and softer the closer it falls
      vec3 c = cell(p, 3.5 + 4.5 * k, vec2(-uTime * 0.10 - 0.3 * sin(uTime * 0.2 + k), uTime * (0.55 - 0.07 * k)), k);
      col += vec3(0.55, 0.62, 0.72) * step(0.55, c.z) * smoothstep(0.11 + 0.05 * near, 0.0, length(c.xy)) * (0.12 + 0.17 * k) * (0.4 + c.z) * uAirLevel;
    } else if (uAir == 3) { // sheets of paper turning in the draught
      vec3 c = cell(p, 1.9 + 1.8 * k, vec2(uTime * 0.13, uTime * (0.20 - 0.03 * k)), k); if (c.z < 0.68) continue;
      float turn = uTime * (0.7 + c.z) + c.z * 60.0; vec2 q = rot(turn * 0.35 + c.z * 9.0) * c.xy; q.x /= max(abs(cos(turn)), 0.08);
      float d = box(q, vec2(0.105, 0.075) * (0.7 + 0.6 * near)), ink = step(0.55, fract(q.y * 42.0)) * step(abs(q.x), 0.075) * step(0.25, noise(q * vec2(90.0, 42.0) + c.z * 50.0));
      vec3 sheet = vec3(0.50, 0.43, 0.32) * (0.12 + 0.55 * abs(cos(turn)) + 0.8 * glow) * (1.0 - 0.6 * ink);
      col = mix(col, sheet, smoothstep(0.012 + 0.03 * near, 0.0, d) * (0.45 + 0.13 * k) * uAirLevel);
    } else if (uAir == 4) { // embers on hot air
      vec3 c = cell(p + 0.06 * vec2(noise(p * 3.0 + uTime * 0.4), 0.0), 3.6 + 3.0 * k, vec2(0.25 * sin(uTime * 0.3 + k), -uTime * (0.42 - 0.05 * k)), k);
      float life = 0.5 + 0.5 * sin(uTime * (3.0 + 5.0 * c.z) + c.z * 50.0);
      col += vec3(1.0, 0.36, 0.08) * step(0.62, c.z) * smoothstep(0.045, 0.0, length(c.xy * vec2(1.0, 0.75))) * (0.4 + 2.2 * life) * uAirLevel;
    } else if (uAir == 5) { // rain close to the lens
      float s = 9.0 + 7.0 * k; vec2 q = rot(0.09) * p * vec2(s, s * 0.09) + vec2(k * 5.0, uTime * (2.6 - 0.3 * k)); q.x += hash(vec2(floor(q.y), k)); vec2 id = floor(q), f = fract(q) - 0.5; float h = hash(id + k * 31.0);
      col += (vec3(0.10, 0.12, 0.16) + glow * 0.4) * step(0.55, h) * smoothstep(0.05, 0.0, abs(f.x + 0.4 * (h - 0.5))) * smoothstep(0.5, 0.05, abs(f.y)) * uAirLevel;
    } else if (uAir == 6) { // salt spray in long gusts
      float gust = smoothstep(0.35, 0.75, noise(vec2(p.x * 0.7 - uTime * 0.5, uTime * 0.23)));
      vec3 c = cell(p, 6.0 + 4.0 * k, vec2(-uTime * (1.5 - 0.2 * k), uTime * 0.25), k);
      col += vec3(0.30, 0.40, 0.45) * gust * step(0.5, c.z) * smoothstep(0.06, 0.0, length(c.xy * vec2(0.4, 1.0))) * uAirLevel;
    } else if (uAir == 7) { // wisps that remember being somebody
      vec3 c = cell(p, 1.5 + 0.9 * k, vec2(uTime * 0.05 * (k - 1.5), -uTime * 0.06), k); if (c.z < 0.8) continue;
      vec2 q = c.xy; q.x += 0.09 * sin(q.y * 9.0 + uTime * 1.3 + c.z * 30.0) * smoothstep(0.1, -0.3, q.y); float tail = smoothstep(-0.34, 0.02, q.y) * smoothstep(0.05, 0.0, q.y);
      float body = exp(-q.x * q.x * 900.0) * tail * 0.35 + 0.0022 / (dot(q, q) + 0.0016) * smoothstep(0.2, 0.0, length(q));
      col += vec3(0.30, 0.62, 0.95) * body * (0.30 + 0.25 * sin(uTime * 0.8 + c.z * 40.0)) * uAirLevel;
    } else if (uAir == 1) {
      vec3 c = cell(p, 5.0 + 4.0 * k, vec2(uTime * 0.05, uTime * 0.03 * (k - 1.0)), k);
      col += (vec3(0.05, 0.045, 0.035) + col * 0.9) * step(0.6, c.z) * smoothstep(0.03, 0.0, length(c.xy)) * uAirLevel;
    }
  }
  if (uAir == 8 || uAir == 6) {
    float f = fbm(p * vec2(1.6, 3.2) + vec2(uTime * 0.09, 0.3 * fbm(p * 2.0 - uTime * 0.05))) * smoothstep(0.35, -0.5, p.y);
    col = mix(col, vec3(0.055, 0.065, 0.08) + col * 0.35 + glow * 0.12, sat(f * 1.25) * (uAir == 8 ? 0.8 : 0.35) * uAirLevel);
  }
  return col;
}
// A pair of eyes that opens where the picture is dark.
vec3 eyes(vec3 col, vec2 p) {
  float dark = smoothstep(0.10, 0.005, dot(col, vec3(0.33)));
  for (int i = 0; i < 5; i++) {
    float k = float(i) + uSeed * 9.0, at = 0.3 + 0.42 * float(i);
    vec2 c = vec2((hash(vec2(k, 1.0)) - 0.5) * uAspect * 0.92, (hash(vec2(k, 2.0)) - 0.32) * 0.75); float size = 0.007 + 0.009 * hash(vec2(k, 3.0));
    float open_ = smoothstep(at, at + 0.35, uAge) * smoothstep(6.3, 5.4, uAge) * (1.0 - smoothstep(0.05, 0.0, abs(fract(uAge * 0.31 + hash(vec2(k, 4.0))) - 0.5)));
    vec2 q = p - c; q.x = abs(q.x) - size * 1.9; float lidded = length(vec2(q.x, q.y / max(open_, 0.02) + 0.3 * q.x)) - size;
    float pupil = length(q * vec2(3.2, 1.0) - vec2(0.004, 0.0)) - size * 0.75;
    float e = smoothstep(0.002, -0.004, lidded) * smoothstep(-0.002, 0.003, pupil);
    col += dark * open_ * (vec3(1.0, 0.72, 0.28) * e * 1.7 + vec3(1.0, 0.5, 0.15) * 0.00006 / (dot(q, q) + 0.0004));
  }
  return col;
}
void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0), uv = vUv; float r = length(p);
  // First the ways in which the world itself moves.
  if (uMoment == 2) { float k = knocks(); uv += k * 0.007 * vec2(sin(uAge * 70.0), cos(uAge * 83.0)); uv = (uv - 0.5) * (1.0 - 0.018 * k) + 0.5; }
  if (uMoment == 4) { float k = hit(0.2, 1.1); uv += k * 0.030 * (vec2(noise(vec2(uAge * 19.0, 1.0)), noise(vec2(uAge * 23.0, 7.0))) - 0.5); uv = (uv - 0.5) * (1.0 - 0.05 * k) + 0.5; }
  if (uMoment == 3) { float k = hit(0.9, 1.6); uv += k * 0.012 * (vec2(noise(vec2(uAge * 17.0, 3.0)), noise(vec2(uAge * 21.0, 5.0))) - 0.5); }
  if (uMoment == 5) { float k = swell(); uv += k * vec2(0.010 * sin(uAge * 7.6), 0.014 * abs(sin(uAge * 7.6))); uv = (uv - 0.5) * (1.0 - 0.10 * k * (0.7 + 0.3 * sin(uAge * 15.2))) + 0.5; }
  if (uMoment == 6) for (int i = 0; i < 3; i++) { float ring = r - (uAge - 0.15 - 0.55 * float(i)) * 0.55; uv += p / max(r, 0.05) * 0.016 * sin(ring * 46.0) * exp(-ring * ring * 70.0) * exp(-uAge * 0.5); }
  float level = -0.62 + 0.52 * swell();
  float surface = level + 0.018 * sin(p.x * 7.0 + uTime * 1.9) + 0.010 * sin(p.x * 17.0 - uTime * 2.7);
  if (uMoment == 10 && p.y < surface) uv += 0.011 * vec2(sin(p.y * 46.0 + uTime * 3.1), cos(p.x * 31.0 + uTime * 2.3));
  if (uMoment == 12) { float b = pow(sat(sin(uAge * 6.8)), 8.0) * swell(); uv = (uv - 0.5) * (1.0 - 0.022 * b) + 0.5; }
  if (uMoment == 15) uv.x += 0.004 * swell() * sin(uv.y * 34.0 + uTime * 5.0) * noise(vec2(uv.y * 6.0, uTime));

  vec3 e = texture(uSource, uv).rgb;
  if (uMoment == 5) { vec3 s = e; float k = swell(); for (int i = 1; i < 9; i++) s += texture(uSource, mix(uv, vec2(0.5), 0.030 * k * float(i) * smoothstep(0.05, 0.7, r))).rgb; e = s / 9.0; }
  if (uMoment == 15) { float o = 0.006 * swell(); e = vec3(texture(uSource, uv + vec2(o, 0)).r, e.g, texture(uSource, uv - vec2(o, 0)).b); }
  vec3 col = decode(e) * uLight; float lum = dot(col, vec3(0.33));

  if (uMoment == 8) { // the lights fail, stutter and come back
    float off = smoothstep(0.1, 0.25, uAge) * (1.0 - smoothstep(3.0, 4.6, uAge)); off *= 1.0 - 0.7 * step(0.72, noise(vec2(uAge * 13.0, 2.0))) * step(uAge, 1.2);
    col *= 1.0 - 0.93 * off;
  }
  col = air(col, p, lum);

  if (uMoment == 1) { float s = pulses(), on = smoothstep(0.0, 0.3, uAge) * smoothstep(4.6, 3.6, uAge); col *= mix(1.0, 0.42 + 2.1 * s, on); col += vec3(1.0, 0.62, 0.30) * s * 0.05 * exp(-r * r * 3.0); }
  else if (uMoment == 2) col *= 1.0 - 0.28 * sat(knocks());
  else if (uMoment == 3) { float s = 0.6 * hit(0.1, 10.0) + hit(0.5, 5.0); col = col * (1.0 + 5.0 * s) + vec3(0.20, 0.27, 0.42) * s * 0.30 * smoothstep(-0.5, 0.5, p.y); }
  else if (uMoment == 4) { float f = fbm(p * 3.0 + vec2(uAge * 0.3, -uAge * 0.2)); col = mix(col, vec3(0.11, 0.095, 0.08) * (0.4 + f), sat(f * 1.4 - 0.2) * hit(0.3, 0.45) * 0.75); }
  else if (uMoment == 7) { col *= 1.0 - 0.45 * swell(); col = eyes(col, p); }
  else if (uMoment == 9) { // flames lick up from below the frame
    vec2 q = p + vec2(0.0, 0.5); float f = fbm(vec2(q.x * 3.4, q.y * 2.3 - uTime * 1.6) + 0.5 * fbm(q * 5.0 - uTime)); float h = sat(f * 1.55 - q.y * (2.9 / (0.25 + 0.75 * swell()))) * swell();
    col += vec3(1.0, 0.25, 0.03) * h * h * 0.75 + vec3(1.0, 0.55, 0.14) * pow(h, 5.0) * 0.9 + vec3(1.0, 0.36, 0.08) * 0.05 * swell() * exp(-q.y * 2.5) * (0.8 + 0.4 * noise(vec2(uTime * 6.0, 1.0)));
  }
  else if (uMoment == 10 && p.y < surface + 0.01) {
    float deep = surface - p.y, caustic = pow(1.0 - abs(2.0 * noise(vec2(p.x * 7.0 + uTime * 0.6, deep * 14.0 - uTime * 0.4)) - 1.0), 6.0);
    col = mix(col * vec3(0.42, 0.72, 0.80), vec3(0.006, 0.030, 0.040), sat(deep * 1.5)) + vec3(0.10, 0.20, 0.22) * caustic * 0.35 * exp(-deep * 5.0) + vec3(0.40, 0.50, 0.52) * exp(-abs(deep) * 190.0) * 0.5;
  }
  else if (uMoment == 11) { // somebody passes between the reader and the light
    float dir = uSeed > 0.5 ? 1.0 : -1.0, x = dir * (mix(-0.75, 0.75, sat((uAge - 0.4) / 3.4)) * uAspect); vec2 q = p - vec2(x, -0.12 + 0.016 * abs(sin(uAge * 5.2)));
    float d = min(length((q - vec2(0.012 * dir, 0.36)) * vec2(1.12, 0.92)) - 0.105, box(q - vec2(0.0, -0.18), vec2(0.115 + 0.07 * smoothstep(0.25, -0.2, q.y), 0.36)) - 0.09);
    d = min(d, box(q - vec2(0.0, 0.22), vec2(0.045, 0.08)) - 0.02); col *= 1.0 - 0.96 * smoothstep(0.045, -0.045, d);
  }
  else if (uMoment == 12) { float b = pow(sat(sin(uAge * 6.8)), 6.0) + 0.6 * pow(sat(sin(uAge * 6.8 - 1.1)), 8.0); col = mix(col, vec3(0.11, 0.004, 0.008), sat((r - 0.28) * 1.7) * swell() * (0.30 + 0.6 * b)); }
  else if (uMoment == 13) { // ice grows inward from the rim of the lens
    vec2 q = p * 5.0; float n = 0.0; for (int i = 0; i < 4; i++) { q = rot(1.05) * q * 1.55; n += abs(noise(q + 3.0 * float(i)) - 0.5) / (1.0 + float(i) * 0.5); }
    float edge = sat((max(abs(vUv.x - 0.5), abs(vUv.y - 0.5)) * 2.0 - 1.18 + 0.55 * swell()) * 2.4 + (0.55 - n) * 0.6) * swell();
    col = mix(col, vec3(0.20, 0.28, 0.34) * (0.35 + 1.4 * pow(sat(1.0 - n), 3.0)) + lum * 0.4, edge * 0.8);
  }
  else if (uMoment == 14) { // a breath clouds the glass and clears again
    float b = smoothstep(0.0, 1.1, uAge) * smoothstep(3.6, 1.4, uAge) + 0.7 * smoothstep(3.4, 4.3, uAge) * smoothstep(6.4, 4.6, uAge); vec2 q = p + vec2(0.0, 0.26);
    float f = sat(exp(-dot(q * vec2(1.4, 2.3), q * vec2(1.4, 2.3)) * 3.2) * (0.6 + 0.8 * fbm(p * 6.0 + vec2(0.0, -uAge * 0.2)))) * b; col = mix(col, vec3(0.10, 0.12, 0.14) + lum * 0.7, f * 0.62);
  }
  else if (uMoment == 16) { // warm light finds its way in
    vec2 q = p - vec2((uSeed - 0.5) * uAspect, 0.62); float a = atan(q.x, -q.y), rays = 0.55 + 0.45 * noise(vec2(a * 9.0, uTime * 0.18)) ; col += vec3(1.0, 0.66, 0.30) * swell() * rays * 0.11 * exp(-length(q) * 1.5); col *= 1.0 + 0.25 * swell();
  }
  else if (uMoment == 17) col *= 1.0 - swell() * 0.55 * smoothstep(0.12, 0.75, r);
  outColor = vec4(encode(max(col, 0.0)), 1.0);
}`;
