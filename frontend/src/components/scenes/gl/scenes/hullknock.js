// The inner wall of the ship at ten past nine. Something outside knocks, and the steel
// carries every knock through the room.
export default `
const vec2 HIT = vec2(0.06, -0.10);
float waves(vec2 p) {
  float t = uKnockAge >= 0.0 ? uKnockAge : mod(uTime, 9.0) - 1.0, r = length(p - HIT), w = 0.0;
  for (int i = 0; i < 5; i++) {
    float at = i < 2 ? 0.15 + 0.9 * float(i) : 1.95 + 0.33 * float(i - 2), age = t - at; if (age < 0.0) continue;
    float ring = r - age * 0.62; w += sin(ring * 95.0) * exp(-ring * ring * 420.0) * exp(-age * 1.7) / (0.35 + 2.0 * r);
  }
  return w;
}
float plates(vec2 p) {
  vec2 g = vec2(mod(p.x + 0.21, 0.42) - 0.21, mod(p.y + 0.30, 0.44) - 0.22);
  float h = -1.3 * smoothstep(0.0055, 0.002, min(0.21 - abs(g.x), 0.22 - abs(g.y)));
  vec2 r = vec2(abs(g.x) - 0.192, mod(g.y + 0.028, 0.056) - 0.028); float s = dot(r, r) / 0.00006; h += 1.1 * sqrt(max(0.0, 1.0 - s));
  float rib = abs(abs(p.x - 0.06) - 0.42); h += 5.0 * smoothstep(0.050, 0.035, rib);
  return h + 0.20 * fbm(p * 22.0) + 0.06 * noise(p * vec2(300.0, 12.0));
}
float height(vec2 p) { return plates(p) + 0.85 * waves(p); }
vec3 scene(vec2 uv) {
  float k = rap(); uv *= fit(0.27); vec2 p = uv + 0.0035 * k * vec2(sin(uTime * 71.0), cos(uTime * 83.0)) + 0.010 * vec2(sin(uTime * 0.14), cos(uTime * 0.11)) + 0.012 * uPointer;
  vec2 e = vec2(0.0014, 0.0); float h = height(p);
  vec3 n = normalize(vec3(-(height(p + e.xy) - h) * 0.85, -(height(p + e.yx) - h) * 0.85, 1.0));
  float grime = fbm(p * 4.0 + 7.0);
  vec3 alb = mix(vec3(0.10, 0.125, 0.14), vec3(0.055, 0.065, 0.075), grime);
  float frost = smoothstep(0.52, 0.78, fbm(p * 6.0) + 0.55 * exp(-dot(p - HIT, p - HIT) * 9.0) + 0.12 * uStory);
  alb = mix(alb, vec3(0.34, 0.42, 0.48) * (0.25 + 1.3 * rime(p * 5.0)), frost * 0.75);
  // A lamp hangs over the clock and swings when it knocks.
  vec3 lamp = vec3(0.06 + 0.05 * sin(uTime * 2.1) * (0.25 + k), 0.47, 0.20), l = lamp - vec3(p, 0.0); float r2 = dot(l, l); l /= sqrt(r2);
  vec3 cold = vec3(0.62, 0.84, 1.0); float buzz = 1.0 - 0.5 * step(0.8, noise(vec2(uTime * 11.0, 2.0))) * (0.3 + k);
  vec3 col = alb * vec3(0.03, 0.045, 0.065) + cold * buzz * 0.17 / (0.05 + r2) * (alb * sat(dot(n, l)) + 0.10 * pow(sat(dot(n, normalize(l + vec3(0, 0, 1)))), 34.0));
  col += vec3(1.0, 0.18, 0.08) * sat(k) * 0.09 * exp(-dot(p - HIT, p - HIT) * 22.0) * (0.4 + 2.0 * alb.g + 0.8 * sat(-n.y));
  // The clock: nine minutes past, and then ten.
  vec2 c = p - vec2(0.06, 0.215); float r = length(c), R = 0.118;
  col *= 1.0 - 0.6 * smoothstep(0.05, 0.0, length(c + vec2(0.0, 0.022)) - R) * step(R + 0.012, r);
  if (r < R + 0.014) {
    vec3 face = vec3(0.60, 0.58, 0.50) * (0.8 + 0.25 * fbm(c * 20.0)); float a = atan(c.x, c.y), m = mod(a + PI / 12.0, PI / 6.0) - PI / 12.0;
    face = mix(face, vec3(0.03), smoothstep(0.0035, 0.0015, abs(sin(m)) * r) * step(0.088, r) * step(r, 0.108));
    float past = 9.0 + smoothstep(0.1, 0.35, uStory), tick = floor(uTime) + smoothstep(0.0, 0.12, fract(uTime));
    float ha = TAU * (9.0 + past / 60.0) / 12.0, ma = TAU * past / 60.0, sa = TAU * tick / 60.0;
    vec2 hd = vec2(sin(ha), cos(ha)), md = vec2(sin(ma), cos(ma)), sd = vec2(sin(sa), cos(sa));
    face = mix(face, vec3(0.02), smoothstep(0.0065, 0.004, sdSegment(c, -hd * 0.012, hd * 0.058)));
    face = mix(face, vec3(0.02), smoothstep(0.0048, 0.0028, sdSegment(c, -md * 0.012, md * 0.092)));
    face = mix(face, vec3(0.55, 0.05, 0.03), smoothstep(0.0028, 0.0010, sdSegment(c, -sd * 0.022, sd * 0.098)));
    vec3 lit = face * cold * buzz * 0.42 * (1.2 + 2.0 * c.y);
    lit += cold * 0.10 * smoothstep(0.02, 0.0, abs(length(c - vec2(-0.03, 0.03)) - 0.075)) * step(0.0, c.y);
    if (r > R) lit = vec3(0.20, 0.19, 0.17) * (0.25 + 1.5 * sat(c.y / r)) * buzz;
    col = lit;
  }
  // Frost is shaken loose and falls.
  for (int i = 0; i < 22; i++) { float j = float(i), life = fract(uTime * 0.16 * (0.7 + hash11(j)) + hash11(j + 3.0)); vec2 q = vec2(HIT.x + (hash11(j + 9.0) - 0.5) * 0.9, 0.30 - life * 0.85); q.x += 0.012 * sin(uTime + j); col += vec3(0.55, 0.7, 0.85) * (0.10 + 0.5 * sat(k)) * smoothstep(0.0038, 0.0, length(p - q)); }
  return col * 1.6;
}
`;
